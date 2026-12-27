import { useState } from 'react';
import { Download, FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  exportToExcel,
  exportToPdf,
  extractRawDataForExport,
  extractTableExportData,
  type ExportColumnDefinition,
  type ExportNormalizedData,
} from '@/core/utils/export';

export interface DataTableExportProps<TData extends Record<string, any> = any> {
  /**
   * TanStack Table instance (if used within DataTable)
   */
  table?: any;
  /**
   * Raw array data (if used in standalone table pages)
   */
  data?: TData[];
  /**
   * Column definitions (required if `data` is provided without `table`)
   */
  columns?: ExportColumnDefinition<TData>[];
  /**
   * Document title shown inside the exported file
   * @default 'Dữ liệu xuất'
   */
  title?: string;
  /**
   * Output file name (without extension)
   * @default 'du-lieu-xuat'
   */
  fileName?: string;
  /**
   * Custom cell value formatters
   */
  formatters?: Record<string, (value: any, row: TData) => string | number>;
  /**
   * Extra trigger button class name
   */
  className?: string;
  /**
   * Button size variant
   * @default 'sm'
   */
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

export function DataTableExport<TData extends Record<string, any> = any>({
  table,
  data,
  columns,
  title = 'Dữ liệu xuất',
  fileName = 'du-lieu-xuat',
  formatters,
  className = '',
  size = 'sm',
}: DataTableExportProps<TData>) {
  const [isExporting, setIsExporting] = useState(false);

  const getExportData = (): ExportNormalizedData => {
    if (table) {
      return extractTableExportData(table, { title, fileName, formatters, exportColumns: columns });
    }
    if (data && columns) {
      return extractRawDataForExport(data, columns, { title, fileName, formatters });
    }
    throw new Error('DataTableExport requires either `table` or both `data` and `columns`.');
  };

  const handleExport = async (type: 'excel' | 'pdf') => {
    try {
      setIsExporting(true);
      const normalizedData = getExportData();

      if (normalizedData.rows.length === 0) {
        toast.info('Không có dữ liệu nào thỏa mãn để xuất file.');
        return;
      }

      if (type === 'excel') {
        await exportToExcel(normalizedData);
        toast.success(`Đã xuất file Excel (${normalizedData.rows.length} dòng) thành công!`);
      } else {
        await exportToPdf(normalizedData);
        toast.success(`Đã xuất file PDF (${normalizedData.rows.length} dòng) thành công!`);
      }
    } catch (err) {
      console.error('[Export Error]', err);
      toast.error('Có lỗi xảy ra trong quá trình tạo file xuất.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size={size}
            disabled={isExporting}
            className={`h-8 gap-1.5 border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 cursor-pointer ${className}`}
            title="Xuất file bảng dữ liệu"
          >
            {isExporting ? (
              <Loader2 className="size-3.5 animate-spin text-brand-600" />
            ) : (
              <Download className="size-3.5 text-slate-500" />
            )}
            <span>{isExporting ? 'Đang xuất...' : 'Xuất file'}</span>
          </Button>
        }
      />
      <DropdownMenuContent
        align="end"
        className="w-52 bg-white p-1 shadow-md border border-slate-200 rounded-xl"
      >
        <DropdownMenuLabel className="px-2 py-1.5 text-xs font-semibold text-slate-500">
          Tùy chọn định dạng
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="my-1 border-t border-slate-100" />

        <DropdownMenuItem
          onClick={() => void handleExport('excel')}
          className="flex items-center gap-2.5 text-xs py-2 px-2 rounded-lg cursor-pointer hover:bg-slate-50 font-medium text-slate-700"
        >
          <div className="flex size-6 items-center justify-center rounded-md bg-emerald-50 text-emerald-600 border border-emerald-200/60 shrink-0">
            <FileSpreadsheet className="size-3.5" />
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-slate-800">Xuất file Excel</span>
            <span className="text-[10px] text-slate-400">Định dạng bảng tính .xlsx</span>
          </div>
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => void handleExport('pdf')}
          className="flex items-center gap-2.5 text-xs py-2 px-2 rounded-lg cursor-pointer hover:bg-slate-50 font-medium text-slate-700"
        >
          <div className="flex size-6 items-center justify-center rounded-md bg-rose-50 text-rose-600 border border-rose-200/60 shrink-0">
            <FileText className="size-3.5" />
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-slate-800">Xuất file PDF</span>
            <span className="text-[10px] text-slate-400">Tài liệu in & lưu trữ .pdf</span>
          </div>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
