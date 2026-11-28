'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import type {
  OfferedClassView,
  StudentKrsItemView,
  StudentKrsSnapshot,
} from '@/lib/krs/krs-transaction';
import {
  formatShortTime,
  isScheduleOverlapping,
  toMinutes,
} from '@/lib/krs/schedule-utils';
import { cn } from '@/lib/utils';

const CALENDAR_DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'] as const;
const BLOCK_PALETTE = ['#147D6F', '#1B5E52', '#2B8A7E', '#0F4C42', '#3F9689', '#8C1515'];

function statusPillClass(status: StudentKrsSnapshot['krs']['status']): string {
  switch (status) {
    case 'disetujui':
      return 'bg-[#147D6F]/15 text-[#147D6F]';
    case 'diajukan':
      return 'bg-amber-100 text-amber-900';
    case 'ditolak':
      return 'bg-[#8C1515]/15 text-[#8C1515]';
    default:
      return 'bg-zinc-100 text-zinc-700';
  }
}

export function KrsWorkspace({ initial }: { initial: StudentKrsSnapshot }) {
  const router = useRouter();
  const [snapshot, setSnapshot] = useState<StudentKrsSnapshot>(initial);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [leftTab, setLeftTab] = useState<'calendar' | 'taken'>('calendar');
  const [detailTab, setDetailTab] = useState<'overview' | 'schedule' | 'lecturer'>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterHari, setFilterHari] = useState('');
  const [filterSks, setFilterSks] = useState('');
  const [filterKuota, setFilterKuota] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(
    initial.offeredClasses[0]?.idKelas ?? initial.activeItems[0]?.idKelas ?? null
  );

  const isLocked =
    snapshot.krs.status === 'diajukan' || snapshot.krs.status === 'disetujui';
  const activeIds = useMemo(
    () => new Set(snapshot.activeItems.map((i) => i.idKelas)),
    [snapshot.activeItems]
  );

  function findConflict(cls: OfferedClassView): StudentKrsItemView | null {
    if (activeIds.has(cls.idKelas)) return null;
    return (
      snapshot.activeItems.find(
        (item) =>
          item.kdMk === cls.kdMk ||
          isScheduleOverlapping(item, cls)
      ) ?? null
    );
  }

  const filteredClasses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return snapshot.offeredClasses.filter((cls) => {
      if (
        q &&
        !cls.kdMk.toLowerCase().includes(q) &&
        !cls.nmMk.toLowerCase().includes(q) &&
        !cls.dosenNama.toLowerCase().includes(q) &&
        !cls.ruang.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (filterHari && cls.hari !== filterHari) return false;
      if (filterSks && String(cls.sks) !== filterSks) return false;
      if (filterKuota === 'tersedia' && cls.sisaKuota <= 0) return false;
      if (filterKuota === 'penuh' && cls.sisaKuota > 0) return false;
      return true;
    });
  }, [snapshot.offeredClasses, searchQuery, filterHari, filterSks, filterKuota]);

  const selectedClass = useMemo(() => {
    return (
      snapshot.offeredClasses.find((c) => c.idKelas === selectedId) ??
      filteredClasses[0] ??
      snapshot.offeredClasses[0] ??
      null
    );
  }, [snapshot.offeredClasses, filteredClasses, selectedId]);

  const saturdayItems = snapshot.activeItems.filter((i) => i.hari === 'Sabtu');
  const maxSks = Math.max(1, snapshot.mahasiswa.maxSks);
  const pctSks = Math.min(100, Math.round((snapshot.krs.totSks / maxSks) * 100));

  async function mutateItem(idKelas: number, action: 'add' | 'cancel') {
    setErrorBanner(null);
    setBusyId(idKelas);
    try {
      const res = await fetch('/api/krs/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idKelas, action, periode: snapshot.periode }),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = json?.error?.message ?? 'Gagal memperbarui KRS.';
        setErrorBanner(msg);
        toast.error(msg);
        return;
      }
      setSnapshot(json);
      toast.success(
        action === 'add' ? 'Kelas ditambahkan ke KRS.' : 'Kelas dibatalkan dari KRS.'
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleSubmitKrs() {
    setErrorBanner(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/krs/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ periode: snapshot.periode }),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = json?.error?.message ?? 'Gagal mengajukan KRS.';
        setErrorBanner(msg);
        toast.error(msg);
        return;
      }
      setSnapshot(json);
      setConfirmOpen(false);
      toast.success('KRS berhasil diajukan ke Dosen Wali.');
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  function resetFilters() {
    setSearchQuery('');
    setFilterHari('');
    setFilterSks('');
    setFilterKuota('');
  }

  const selectedTaken = selectedClass ? activeIds.has(selectedClass.idKelas) : false;
  const selectedFull = selectedClass ? selectedClass.sisaKuota <= 0 : false;
  const selectedConflict = selectedClass ? findConflict(selectedClass) : null;
  const selectedPct = selectedClass
    ? Math.min(100, Math.round((selectedClass.terisi / Math.max(1, selectedClass.kuota)) * 100))
    : 0;

  return (
    <div className="flex flex-col gap-4">
      {errorBanner && (
        <Alert variant="destructive">
          <AlertTitle>Validasi KRS Gagal</AlertTitle>
          <AlertDescription>{errorBanner}</AlertDescription>
        </Alert>
      )}

      {snapshot.krs.status === 'ditolak' && (
        <Alert className="border-[#8C1515]/30 bg-[#8C1515]/5">
          <AlertTitle className="text-[#8C1515]">KRS Ditolak Dosen Wali</AlertTitle>
          <AlertDescription>
            Silakan revisi pilihan kelas di bawah ini lalu ajukan kembali KRS Anda.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 border border-zinc-200 rounded-xl bg-white overflow-hidden">
        {/* LEFT PANE: CALENDAR + SKS PROGRESS + TAKEN COURSES */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-zinc-200 bg-white flex flex-col">
          <div className="grid grid-cols-2 border-b border-zinc-200 text-xs font-medium">
            <button
              type="button"
              onClick={() => setLeftTab('calendar')}
              className={cn(
                'py-3 text-center border-b-2 transition-colors',
                leftTab === 'calendar'
                  ? 'border-[#8C1515] text-zinc-900 font-semibold'
                  : 'border-transparent text-zinc-600 hover:text-zinc-900'
              )}
            >
              Jadwal Semester
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('taken')}
              className={cn(
                'py-3 text-center border-b-2 transition-colors',
                leftTab === 'taken'
                  ? 'border-[#8C1515] text-zinc-900 font-semibold'
                  : 'border-transparent text-zinc-600 hover:text-zinc-900'
              )}
            >
              Kelas Diambil ({snapshot.activeItems.length})
            </button>
          </div>

          <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-100 bg-[#F7F7F7] text-xs">
            <div className="min-w-0">
              <p className="font-semibold text-zinc-900 truncate">{snapshot.mahasiswa.nama}</p>
              <p className="font-mono text-[11px] text-zinc-600">
                {snapshot.mahasiswa.nim} · {snapshot.mahasiswa.prodi} (Smt {snapshot.mahasiswa.smt})
              </p>
            </div>
            <span className="font-mono font-bold text-zinc-800 shrink-0">
              {snapshot.periode}
            </span>
          </div>

          <div className="p-4 flex flex-col gap-4 flex-1">
            {/* Status + SKS Progress */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-800">Beban SKS</span>
                <span
                  className={cn(
                    'rounded-md px-2 py-0.5 text-[11px] font-bold uppercase',
                    statusPillClass(snapshot.krs.status)
                  )}
                >
                  {snapshot.krs.status}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-zinc-200 overflow-hidden">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-300',
                    snapshot.krs.totSks >= maxSks - 3 ? 'bg-amber-600' : 'bg-[#147D6F]'
                  )}
                  style={{ width: `${pctSks}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-600">
                  IPS: <strong className="font-mono text-zinc-900">{snapshot.mahasiswa.ips}</strong>{' '}
                  · Wali: <strong className="text-zinc-900">{snapshot.mahasiswa.dosenWaliNama}</strong>
                </span>
                <span className="font-bold font-mono tabular-nums text-zinc-900 shrink-0">
                  {snapshot.krs.totSks} / {snapshot.mahasiswa.maxSks} SKS
                </span>
              </div>
            </div>

            {/* Mini Weekly Calendar */}
            {leftTab === 'calendar' && (
              <div className="select-none">
                <div className="grid grid-cols-6 text-[11px] text-zinc-600 font-semibold mb-1.5">
                  <div />
                  <div className="text-center">Sen</div>
                  <div className="text-center">Sel</div>
                  <div className="text-center">Rab</div>
                  <div className="text-center">Kam</div>
                  <div className="text-center">Jum</div>
                </div>
                <div
                  className="relative grid grid-cols-6 border-t border-l border-zinc-200"
                  style={{ height: 220 }}
                >
                  <div className="flex flex-col justify-between pr-1.5 text-right text-[11px] text-zinc-500 font-mono border-r border-zinc-200 py-0.5">
                    <span>08</span>
                    <span>10</span>
                    <span>12</span>
                    <span>14</span>
                    <span>16</span>
                    <span>18</span>
                  </div>
                  {CALENDAR_DAYS.map((day) => {
                    const dayItems = snapshot.activeItems.filter((i) => i.hari === day);
                    return (
                      <div
                        key={day}
                        className="relative border-r border-zinc-200 bg-[repeating-linear-gradient(to_bottom,transparent,transparent_21px,#f4f4f5_22px)]"
                      >
                        {dayItems.map((item, idx) => {
                          const startMin = Math.max(480, toMinutes(item.jamMul));
                          const endMin = Math.min(1080, Math.max(startMin + 45, toMinutes(item.jamSel)));
                          const topPct = ((startMin - 480) / 600) * 100;
                          const heightPct = ((endMin - startMin) / 600) * 100;
                          const color = BLOCK_PALETTE[item.idKelas % BLOCK_PALETTE.length];
                          const isSelected = selectedClass?.idKelas === item.idKelas;
                          return (
                            <button
                              key={`${item.idKelas}-${idx}`}
                              type="button"
                              onClick={() => setSelectedId(item.idKelas)}
                              style={{
                                top: `${topPct}%`,
                                height: `${heightPct}%`,
                                backgroundColor: color,
                              }}
                              title={`${item.kdMk} ${item.nmMk} (${formatShortTime(item.jamMul)}–${formatShortTime(item.jamSel)})`}
                              className={cn(
                                'absolute left-0.5 right-0.5 rounded px-1 py-0.5 text-left text-[10px] font-semibold text-white leading-tight overflow-hidden transition-transform hover:scale-[1.02]',
                                isSelected && 'ring-2 ring-[#8C1515]'
                              )}
                            >
                              <div className="truncate font-mono">{item.kdMk}</div>
                              <div className="truncate opacity-90 font-normal">{item.ruang}</div>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
                {saturdayItems.length > 0 && (
                  <p className="mt-2 text-[11px] font-mono text-zinc-600">
                    + {saturdayItems.length} kelas hari Sabtu ({saturdayItems.map((s) => s.kdMk).join(', ')})
                  </p>
                )}
              </div>
            )}

            {/* Taken Classes List + Submit CTA */}
            <div className="pt-3 border-t border-zinc-200 flex-1 flex flex-col justify-between gap-4">
              <div>
                <h2 className="text-xs font-bold text-zinc-900 mb-2">
                  Kelas Diambil ({snapshot.activeItems.length})
                </h2>
                {snapshot.activeItems.length === 0 ? (
                  <p className="py-4 text-xs text-zinc-500 text-center">
                    Belum ada kelas dipilih. Pilih kelas di katalog sebelah kanan.
                  </p>
                ) : (
                  <div className="flex flex-col divide-y divide-zinc-100">
                    {snapshot.activeItems.map((item) => (
                      <div
                        key={item.idKelas}
                        className="flex items-center justify-between py-2 text-xs gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedId(item.idKelas)}
                          className="min-w-0 text-left group"
                        >
                          <p className="truncate">
                            <span className="font-bold font-mono text-zinc-900 group-hover:text-[#8C1515]">
                              {item.kdMk}
                            </span>{' '}
                            <span className="text-zinc-700">{item.nmMk}</span>
                          </p>
                          <p className="text-[11px] text-zinc-500 font-mono">
                            {item.hari} {formatShortTime(item.jamMul)}–{formatShortTime(item.jamSel)} ·{' '}
                            {item.ruang}
                          </p>
                        </button>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono text-xs font-semibold text-zinc-700 tabular-nums">
                            {item.sks} SKS
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Batal ${item.kdMk}`}
                            disabled={isLocked || busyId === item.idKelas}
                            onClick={() => mutateItem(item.idKelas, 'cancel')}
                            className="h-7 px-2 text-zinc-500 hover:bg-red-50 hover:text-[#8C1515]"
                          >
                            {busyId === item.idKelas ? '...' : <X className="h-3.5 w-3.5" />}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {!isLocked && (
                <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                  <AlertDialogTrigger
                    render={
                      <button
                        type="button"
                        disabled={snapshot.activeItems.length === 0 || submitting}
                        className="btn-press h-10 w-full rounded-md bg-[#8C1515] px-4 text-xs font-semibold text-white hover:bg-[#721111] disabled:bg-zinc-200 disabled:text-zinc-500 disabled:cursor-not-allowed"
                      />
                    }
                  >
                    Ajukan KRS ke Dosen Wali
                  </AlertDialogTrigger>
                  <AlertDialogContent className="animate-modal-in">
                    <AlertDialogHeader>
                      <AlertDialogTitle>Ajukan KRS Periode {snapshot.periode}?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Total {snapshot.krs.totSks} SKS ({snapshot.activeItems.length} kelas) akan
                        dikirim ke {snapshot.mahasiswa.dosenWaliNama}. Setelah diajukan, perubahan
                        terkunci sampai divalidasi.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Batal</AlertDialogCancel>
                      <AlertDialogAction onClick={handleSubmitKrs} disabled={submitting}>
                        {submitting ? 'Mengajukan...' : 'Ya, Ajukan'}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          </div>
        </aside>

        {/* RIGHT AREA: FILTERS + MASTER LIST + DETAIL PANE */}
        <div className="lg:col-span-8 flex flex-col bg-white">
          <div className="border-b border-zinc-200 px-4 sm:px-5 py-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="text-base font-bold text-zinc-900">
                Daftar Kelas Ditawarkan{' '}
                <span className="text-zinc-500 font-normal text-xs ml-1 tabular-nums">
                  ({filteredClasses.length} dari {snapshot.offeredClasses.length} kelas)
                </span>
              </h1>
              <span className="text-xs text-zinc-600 font-mono tabular-nums">
                Sisa jatah: <strong>{snapshot.krs.sisaSks} SKS</strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-48">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari kode MK, nama, dosen, ruang..."
                  className="input-field h-8 w-full rounded-md border border-zinc-300 bg-white pl-8 pr-3 text-xs text-zinc-900 placeholder:text-zinc-500"
                />
              </div>
              <select
                aria-label="Filter hari"
                value={filterHari}
                onChange={(e) => setFilterHari(e.target.value)}
                className="input-field h-8 rounded-md border border-zinc-300 bg-white px-2.5 text-xs font-medium text-zinc-800"
              >
                <option value="">Hari: Semua</option>
                <option value="Senin">Senin</option>
                <option value="Selasa">Selasa</option>
                <option value="Rabu">Rabu</option>
                <option value="Kamis">Kamis</option>
                <option value="Jumat">Jumat</option>
                <option value="Sabtu">Sabtu</option>
              </select>
              <select
                aria-label="Filter SKS"
                value={filterSks}
                onChange={(e) => setFilterSks(e.target.value)}
                className="input-field h-8 rounded-md border border-zinc-300 bg-white px-2.5 text-xs font-medium text-zinc-800"
              >
                <option value="">SKS: Semua</option>
                <option value="2">2 SKS</option>
                <option value="3">3 SKS</option>
                <option value="4">4 SKS</option>
              </select>
              <select
                aria-label="Filter kuota"
                value={filterKuota}
                onChange={(e) => setFilterKuota(e.target.value)}
                className="input-field h-8 rounded-md border border-zinc-300 bg-white px-2.5 text-xs font-medium text-zinc-800"
              >
                <option value="">Kuota: Semua</option>
                <option value="tersedia">Tersedia</option>
                <option value="penuh">Penuh</option>
              </select>
              {(searchQuery || filterHari || filterSks || filterKuota) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="h-8 rounded-md px-2.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 hover:text-[#8C1515] transition-colors"
                >
                  Reset Filter
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 flex-1">
            {/* Master List */}
            <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-zinc-200 divide-y divide-zinc-200 md:max-h-[560px] md:overflow-y-auto">
              {filteredClasses.length === 0 ? (
                <div className="p-8 text-center text-xs text-zinc-500">
                  Tidak ada kelas yang cocok dengan filter pencarian.
                </div>
              ) : (
                filteredClasses.map((cls) => {
                  const taken = activeIds.has(cls.idKelas);
                  const full = cls.sisaKuota <= 0;
                  const conflict = findConflict(cls);
                  const isActiveRow = selectedClass?.idKelas === cls.idKelas;

                  return (
                    <button
                      key={cls.idKelas}
                      type="button"
                      onClick={() => setSelectedId(cls.idKelas)}
                      className={cn(
                        'w-full text-left px-4 py-3.5 transition-colors',
                        isActiveRow
                          ? 'bg-[#F5F4F0] border-l-4 border-l-[#8C1515]'
                          : 'bg-white hover:bg-zinc-50'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold font-mono text-zinc-900">
                          {cls.kdMk} · #{cls.idKelas}
                        </span>
                        {taken && (
                          <span className="rounded-md bg-[#147D6F]/15 px-2 py-0.5 text-[11px] font-semibold text-[#147D6F]">
                            Diambil
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm font-semibold text-zinc-900">{cls.nmMk}</p>
                      <p className="mt-1 text-xs text-zinc-600 font-mono">
                        {cls.sks} SKS · Smt {cls.smt} · {cls.hari} {formatShortTime(cls.jamMul)}–
                        {formatShortTime(cls.jamSel)}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <span className="rounded-md bg-zinc-200/80 px-2 py-0.5 text-[11px] font-semibold font-mono text-zinc-800">
                          {cls.ruang}
                        </span>
                        {full ? (
                          <span className="rounded-md bg-[#8C1515]/15 px-2 py-0.5 text-[11px] font-semibold text-[#8C1515]">
                            PENUH ({cls.terisi}/{cls.kuota})
                          </span>
                        ) : (
                          <span className="rounded-md bg-zinc-200/80 px-2 py-0.5 text-[11px] font-semibold text-zinc-800 tabular-nums">
                            Sisa {cls.sisaKuota} ({cls.terisi}/{cls.kuota})
                          </span>
                        )}
                        {conflict && (
                          <span className="rounded-md bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-[#8C1515]">
                            {conflict.kdMk === cls.kdMk
                              ? `MK Sama (${conflict.kdMk})`
                              : `Bentrok ${conflict.kdMk}`}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Detail Pane */}
            <div className="md:col-span-7 p-5">
              {selectedClass ? (
                <div className="flex flex-col gap-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-bold font-mono tracking-tight text-zinc-900">
                        {selectedClass.kdMk}{' '}
                        <span className="text-sm font-normal text-zinc-500">
                          (Kelas #{selectedClass.idKelas})
                        </span>
                      </h2>
                      <p className="mt-0.5 text-base font-semibold text-zinc-800">
                        {selectedClass.nmMk}
                      </p>
                    </div>

                    {isLocked ? (
                      <Button disabled variant="secondary" size="sm">
                        {selectedTaken ? 'Terkunci di KRS' : 'KRS Terkunci'}
                      </Button>
                    ) : selectedTaken ? (
                      <button
                        type="button"
                        disabled={busyId === selectedClass.idKelas}
                        onClick={() => mutateItem(selectedClass.idKelas, 'cancel')}
                        className="btn-press h-9 rounded-md border border-[#8C1515] bg-white px-4 text-xs font-semibold text-[#8C1515] hover:bg-red-50 disabled:opacity-50"
                      >
                        {busyId === selectedClass.idKelas ? 'Memproses...' : 'Batalkan Kelas'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={selectedFull || busyId === selectedClass.idKelas}
                        onClick={() => mutateItem(selectedClass.idKelas, 'add')}
                        className="btn-press h-9 rounded-md bg-[#8C1515] px-4 text-xs font-semibold text-white hover:bg-[#721111] disabled:bg-zinc-200 disabled:text-zinc-600 disabled:cursor-not-allowed"
                      >
                        {busyId === selectedClass.idKelas
                          ? 'Memproses...'
                          : selectedFull
                            ? 'Kuota Penuh'
                            : '+ Ambil Kelas'}
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-6 border-b border-zinc-200 text-xs font-medium">
                    {(
                      [
                        ['overview', 'Ringkasan'],
                        ['schedule', 'Jadwal & Kuota'],
                        ['lecturer', 'Dosen Pengampu'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setDetailTab(key)}
                        className={cn(
                          'pb-2.5 border-b-2 transition-colors',
                          detailTab === key
                            ? 'border-[#8C1515] text-zinc-900 font-semibold'
                            : 'border-transparent text-zinc-600 hover:text-zinc-900'
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {selectedConflict && (
                    <div className="rounded-md border border-[#8C1515]/30 bg-red-50 px-3.5 py-2.5 text-xs text-[#8C1515]">
                      <strong>Peringatan Validasi:</strong>{' '}
                      {selectedConflict.kdMk === selectedClass.kdMk
                        ? `Mata kuliah ${selectedClass.kdMk} sudah Anda ambil di Kelas #${selectedConflict.idKelas}.`
                        : `Jadwal bertabrakan dengan ${selectedConflict.kdMk} ${selectedConflict.nmMk} (${selectedConflict.hari} ${formatShortTime(selectedConflict.jamMul)}–${formatShortTime(selectedConflict.jamSel)}).`}
                    </div>
                  )}

                  {detailTab === 'overview' && (
                    <div className="flex flex-col gap-4">
                      <div className="grid grid-cols-3 gap-4 border-b border-zinc-200/70 pb-4 text-xs">
                        <div>
                          <p className="text-zinc-600">Bobot SKS</p>
                          <p className="mt-1 font-bold font-mono text-zinc-900 tabular-nums">
                            {selectedClass.sks} SKS
                          </p>
                        </div>
                        <div>
                          <p className="text-zinc-600">Semester</p>
                          <p className="mt-1 font-bold font-mono text-zinc-900 tabular-nums">
                            Semester {selectedClass.smt}
                          </p>
                        </div>
                        <div>
                          <p className="text-zinc-600">Sisa Kuota</p>
                          <p
                            className={cn(
                              'mt-1 font-bold font-mono tabular-nums',
                              selectedFull ? 'text-[#8C1515]' : 'text-[#147D6F]'
                            )}
                          >
                            {selectedClass.sisaKuota} / {selectedClass.kuota} kursi
                          </p>
                        </div>
                      </div>
                      <div className="rounded-lg border border-zinc-200 bg-[#F7F7F7] p-4 text-xs flex flex-col gap-2">
                        <div className="flex justify-between gap-2">
                          <span className="text-zinc-600">Jadwal</span>
                          <strong className="font-mono text-zinc-900">
                            {selectedClass.hari}, {formatShortTime(selectedClass.jamMul)}–
                            {formatShortTime(selectedClass.jamSel)}
                          </strong>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-zinc-600">Ruang</span>
                          <strong className="font-mono text-zinc-900">{selectedClass.ruang}</strong>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-zinc-600">Dosen Pengampu</span>
                          <strong className="text-zinc-900">{selectedClass.dosenNama}</strong>
                        </div>
                      </div>
                    </div>
                  )}

                  {detailTab === 'schedule' && (
                    <div className="rounded-lg border border-zinc-200 p-4 flex flex-col gap-3 text-xs">
                      <div className="flex justify-between">
                        <span className="text-zinc-600">Hari &amp; Waktu</span>
                        <span className="font-mono font-bold text-zinc-900">
                          {selectedClass.hari}, {formatShortTime(selectedClass.jamMul)}–
                          {formatShortTime(selectedClass.jamSel)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-600">Ruang Kelas</span>
                        <span className="font-mono font-bold text-zinc-900">
                          {selectedClass.ruang}
                        </span>
                      </div>
                      <div className="pt-3 border-t border-zinc-200">
                        <div className="flex justify-between mb-1.5">
                          <span className="text-zinc-600">Okupansi Kursi</span>
                          <span
                            className={cn(
                              'font-mono font-bold tabular-nums',
                              selectedFull ? 'text-[#8C1515]' : 'text-zinc-900'
                            )}
                          >
                            {selectedClass.terisi} / {selectedClass.kuota} ({selectedPct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-zinc-200 overflow-hidden">
                          <div
                            className={cn(
                              'h-full rounded-full transition-all duration-300',
                              selectedFull ? 'bg-[#8C1515]' : 'bg-[#147D6F]'
                            )}
                            style={{ width: `${selectedPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {detailTab === 'lecturer' && (
                    <div className="rounded-lg border border-zinc-200 p-4 flex items-center gap-3.5">
                      <div className="h-11 w-11 rounded-full bg-[#8C1515]/10 text-[#8C1515] font-bold flex items-center justify-center text-sm shrink-0">
                        {selectedClass.dosenNama.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-zinc-900">{selectedClass.dosenNama}</p>
                        <p className="text-xs text-zinc-600 mt-0.5">
                          Dosen Pengampu · {selectedClass.kdMk} ({selectedClass.nmMk})
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-zinc-500">Pilih kelas untuk melihat rincian.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
