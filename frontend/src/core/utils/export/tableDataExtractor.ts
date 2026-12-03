export interface ExportColumnDefinition<T> {
  id: string;
  header: string;
  accessor?: (row: T) => any;
  format?: (value: any, row: T) => string | number;
}

export interface ExportExtractOptions<T = any> {
  title?: string;
  fileName?: string;
  excludeColumnIds?: string[];
  exportColumns?: ExportColumnDefinition<T>[];
  formatters?: Record<string, (value: any, row: T) => string | number>;
}

export interface ExportNormalizedData {
  title: string;
  fileName: string;
  headers: { key: string; label: string }[];
  rows: Record<string, string | number>[];
  summary: {
    totalRows: number;
    exportedAt: string;
  };
}

const DEFAULT_EXCLUDE_COLUMNS = ['select', 'actions', 'action', 'menu', 'expander', 'drag'];

const ISO_DATE_REGEX =
  /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;

/**
 * Formats a Date or ISO date string into standard Vietnamese format: DD/MM/YYYY HH:mm or DD/MM/YYYY.
 */
export function formatDateTimeVi(val: string | Date): string {
  try {
    const d = val instanceof Date ? val : new Date(val);
    if (Number.isNaN(d.getTime())) return String(val);

    const pad = (n: number) => String(n).padStart(2, '0');
    const day = pad(d.getDate());
    const month = pad(d.getMonth() + 1);
    const year = d.getFullYear();
    const hours = pad(d.getHours());
    const minutes = pad(d.getMinutes());

    if (
      (typeof val === 'string' && (val.includes('T') || val.includes(':'))) ||
      val instanceof Date
    ) {
      return `${day}/${month}/${year} ${hours}:${minutes}`;
    }
    return `${day}/${month}/${year}`;
  } catch {
    return String(val);
  }
}

/**
 * Normalizes an arbitrary value (date, array, boolean, null, object, ISO string) into a clean string or number.
 */
export function normalizeCellValue(val: any): string | number {
  if (val === null || val === undefined) {
    return '';
  }
  if (typeof val === 'number') {
    return val;
  }
  if (typeof val === 'boolean') {
    return val ? 'Có' : 'Không';
  }
  if (Array.isArray(val)) {
    return val.map((v) => normalizeCellValue(v)).join(', ');
  }
  if (val instanceof Date) {
    return formatDateTimeVi(val);
  }
  if (typeof val === 'string' && ISO_DATE_REGEX.test(val.trim())) {
    return formatDateTimeVi(val.trim());
  }
  return String(val);
}

/**
 * Extracts and normalizes data from raw arrays and column definitions.
 */
export function extractRawDataForExport<T extends Record<string, any>>(
  data: T[],
  columns: ExportColumnDefinition<T>[],
  options?: ExportExtractOptions<T>,
): ExportNormalizedData {
  const title = options?.title || 'Dữ liệu xuất';
  const fileName = options?.fileName || 'du-lieu-xuat';

  const headers = columns.map((col) => ({
    key: col.id,
    label: col.header,
  }));

  const rows = data.map((item) => {
    const rowRecord: Record<string, string | number> = {};

    for (const col of columns) {
      const rawVal = col.accessor ? col.accessor(item) : item[col.id];

      if (col.format) {
        rowRecord[col.id] = col.format(rawVal, item);
      } else if (options?.formatters?.[col.id]) {
        rowRecord[col.id] = options.formatters[col.id](rawVal, item);
      } else {
        rowRecord[col.id] = normalizeCellValue(rawVal);
      }
    }

    return rowRecord;
  });

  return {
    title,
    fileName,
    headers,
    rows,
    summary: {
      totalRows: rows.length,
      exportedAt: formatDateTimeVi(new Date()),
    },
  };
}

/**
 * Extracts and normalizes data directly from a TanStack Table instance,
 * respecting active filters, search criteria, and visible columns (or custom exportColumns).
 */
export function extractTableExportData<TData = any>(
  table: any,
  options?: ExportExtractOptions<TData>,
): ExportNormalizedData {
  const title = options?.title || 'Dữ liệu xuất';
  const fileName = options?.fileName || 'du-lieu-xuat';
  const filteredRows = table.getFilteredRowModel?.()?.rows || [];

  // If custom exportColumns are provided, use them directly with the filtered rows
  if (options?.exportColumns && options.exportColumns.length > 0) {
    const headers = options.exportColumns.map((col) => ({
      key: col.id,
      label: col.header,
    }));

    const rows = filteredRows.map((rowItem: any) => {
      const rowRecord: Record<string, string | number> = {};
      const original = rowItem.original || {};

      for (const col of options.exportColumns!) {
        let rawVal = col.accessor ? col.accessor(original) : undefined;
        if (rawVal === undefined && typeof rowItem.getValue === 'function') {
          rawVal = rowItem.getValue(col.id);
        }
        if (rawVal === undefined && original) {
          rawVal = original[col.id];
        }

        if (col.format) {
          rowRecord[col.id] = col.format(rawVal, original);
        } else if (options?.formatters?.[col.id]) {
          rowRecord[col.id] = options.formatters[col.id](rawVal, original);
        } else {
          rowRecord[col.id] = normalizeCellValue(rawVal);
        }
      }

      return rowRecord;
    });

    return {
      title,
      fileName,
      headers,
      rows,
      summary: {
        totalRows: rows.length,
        exportedAt: formatDateTimeVi(new Date()),
      },
    };
  }

  // Otherwise, automatically derive from visible columns of the table
  const excludeSet = new Set(options?.excludeColumnIds || DEFAULT_EXCLUDE_COLUMNS);
  const allColumns: any[] = table.getAllColumns?.() || [];
  const visibleColumns = allColumns.filter((col) => {
    if (excludeSet.has(col.id)) return false;
    return typeof col.getIsVisible === 'function' ? col.getIsVisible() : true;
  });

  const headers = visibleColumns.map((col) => {
    const metaTitle = col.columnDef?.meta?.title;
    const headerStr = typeof col.columnDef?.header === 'string' ? col.columnDef.header : undefined;
    return {
      key: col.id,
      label: metaTitle || headerStr || col.id,
    };
  });

  const rows = filteredRows.map((rowItem: any) => {
    const rowRecord: Record<string, string | number> = {};
    const original = rowItem.original || {};

    for (const col of visibleColumns) {
      const colId = col.id;
      let rawVal: any;

      if (typeof rowItem.getValue === 'function') {
        rawVal = rowItem.getValue(colId);
      }
      if (rawVal === undefined && original) {
        rawVal = original[colId];
      }

      if (options?.formatters?.[colId]) {
        rowRecord[colId] = options.formatters[colId](rawVal, original);
      } else {
        rowRecord[colId] = normalizeCellValue(rawVal);
      }
    }

    return rowRecord;
  });

  return {
    title,
    fileName,
    headers,
    rows,
    summary: {
      totalRows: rows.length,
      exportedAt: formatDateTimeVi(new Date()),
    },
  };
}
