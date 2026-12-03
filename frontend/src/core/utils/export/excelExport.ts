import type { ExportNormalizedData } from './tableDataExtractor';

/**
 * Triggers browser download for a Blob.
 */
function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Exports normalized table data to an Excel (.xlsx) file with enterprise styling.
 */
export async function exportToExcel(data: ExportNormalizedData): Promise<void> {
  const excelModule = await import('exceljs');
  const ExcelJS = excelModule.default ?? excelModule;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'SoftSkill AI';
  workbook.lastModifiedBy = 'SoftSkill AI';
  workbook.created = new Date();
  workbook.modified = new Date();

  // Excel sheet name max 31 characters and no invalid chars like: \ / ? * [ ]
  const safeSheetName =
    (data.title || 'Báo cáo')
      .replace(/[\\/?*[\]]/g, '')
      .slice(0, 31)
      .trim() || 'Sheet1';

  const worksheet = workbook.addWorksheet(safeSheetName, {
    views: [{ state: 'frozen', ySplit: 4, xSplit: 0 }],
  });

  const columnCount = Math.max(data.headers.length, 1);

  // 1. Header Title Row (Row 1)
  worksheet.mergeCells(1, 1, 1, columnCount);
  const titleCell = worksheet.getCell(1, 1);
  titleCell.value = data.title.toUpperCase();
  titleCell.font = {
    name: 'Segoe UI',
    size: 14,
    bold: true,
    color: { argb: 'FF19345D' }, // SoftSkill AI Primary Navy
  };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  worksheet.getRow(1).height = 32;

  // 2. Info Row (Row 2)
  worksheet.mergeCells(2, 1, 2, columnCount);
  const infoCell = worksheet.getCell(2, 1);
  infoCell.value = `Thời gian xuất: ${data.summary.exportedAt}  |  Tổng số: ${data.summary.totalRows} dòng dữ liệu  |  SoftSkill AI Learning System`;
  infoCell.font = {
    name: 'Segoe UI',
    size: 9,
    italic: true,
    color: { argb: 'FF64748B' }, // Slate 500
  };
  infoCell.alignment = { horizontal: 'center', vertical: 'middle' };
  worksheet.getRow(2).height = 20;

  // 3. Row 3: Blank separator
  worksheet.getRow(3).height = 10;

  // 4. Table Column Headers (Row 4)
  const headerRow = worksheet.getRow(4);
  headerRow.height = 26;

  data.headers.forEach((header, index) => {
    const cell = headerRow.getCell(index + 1);
    cell.value = header.label;
    cell.font = {
      name: 'Segoe UI',
      size: 10,
      bold: true,
      color: { argb: 'FFFFFFFF' },
    };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E293B' }, // Dark Slate 800
    };
    cell.alignment = {
      horizontal: 'center',
      vertical: 'middle',
      wrapText: true,
    };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
  });

  // Calculate maximum column text length for auto-width
  const colWidths = data.headers.map((h) => Math.max(h.label.length, 12));

  // 5. Data Rows (Starting at Row 5)
  data.rows.forEach((rowRecord, rowIndex) => {
    const rowNumber = rowIndex + 5;
    const excelRow = worksheet.getRow(rowNumber);
    excelRow.height = 22;

    const isEven = rowIndex % 2 === 0;
    const bgArgb = isEven ? 'FFFFFFFF' : 'FFF8FAFC'; // Light striped zebra

    data.headers.forEach((header, colIndex) => {
      const cell = excelRow.getCell(colIndex + 1);
      const cellVal = rowRecord[header.key];

      cell.value = cellVal;
      cell.font = {
        name: 'Segoe UI',
        size: 9.5,
        color: { argb: 'FF1E293B' },
      };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: bgArgb },
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };

      // Centered alignment matching standard administrative report format
      cell.alignment = {
        horizontal: 'center',
        vertical: 'middle',
        wrapText: true,
      };

      // Track max width
      const textLen = cellVal !== undefined && cellVal !== null ? String(cellVal).length : 0;
      if (textLen > colWidths[colIndex]) {
        colWidths[colIndex] = textLen;
      }
    });
  });

  // Apply column widths with safety limits [14, 45]
  data.headers.forEach((_, index) => {
    worksheet.getColumn(index + 1).width = Math.min(Math.max(colWidths[index] + 4, 14), 45);
  });

  // 6. Generate buffer and trigger browser download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  downloadBlob(blob, data.fileName);
}
