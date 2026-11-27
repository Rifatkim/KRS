'use client';

import { Button } from '@/components/ui/button';

export function PrintKrsButton() {
  return (
    <Button type="button" onClick={() => window.print()} className="print:hidden">
      Cetak / Simpan PDF Kartu KRS
    </Button>
  );
}
