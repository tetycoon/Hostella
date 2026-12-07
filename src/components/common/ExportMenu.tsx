import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { exportCsv, exportExcel, type ExportColumn } from '@/utils/export';

export function ExportMenu<T>({ rows, columns, filename, disabled }: { rows: T[]; columns: ExportColumn<T>[]; filename: string; disabled?: boolean }) {
  const run = (kind: 'csv' | 'xls') => {
    if (!rows.length) return toast.info('Nothing to export for the current filters.');
    (kind === 'csv' ? exportCsv : exportExcel)(rows, columns, `${filename}-${new Date().toISOString().slice(0, 10)}`);
    toast.success(`Exported ${rows.length} rows`);
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" disabled={disabled}><Download /> Export</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel>Export current view</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => run('csv')}><FileText /> CSV (.csv)</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => run('xls')}><FileSpreadsheet /> Excel (.xls)</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
