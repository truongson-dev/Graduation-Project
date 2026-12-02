import type { jsPDF } from 'jspdf';
import type { ExportNormalizedData } from './tableDataExtractor';

let cachedRegularBinary: string | null = null;
let cachedBoldBinary: string | null = null;

/**
 * Loads Vietnamese Unicode TTF fonts (Regular & Bold) into jsPDF VFS.
 * Ensures headers and bold text NEVER fall back to Helvetica-Bold (which corrupts Vietnamese characters).
 */
async function loadVietnameseFont(doc: jsPDF): Promise<string> {
  const fontName = 'Roboto';

  try {
    if (typeof window !== 'undefined' && typeof window.fetch === 'function') {
      const baseUrl = window.location?.origin || '';

      // 1. Fetch Regular font if not cached
      if (!cachedRegularBinary) {
        const resReg = await fetch(`${baseUrl}/fonts/Roboto-Regular.ttf`).catch(() => null);
        if (resReg?.ok) {
          const buffer = await resReg.arrayBuffer();
          const bytes = new Uint8Array(buffer);
          let binary = '';
          const chunkSize = 8192;
          for (let i = 0; i < bytes.length; i += chunkSize) {
            binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
          }
          cachedRegularBinary = binary;
        }
      }

      // 2. Fetch Bold font if not cached
      if (!cachedBoldBinary) {
        const resBold = await fetch(`${baseUrl}/fonts/Roboto-Bold.ttf`).catch(() => null);
        if (resBold?.ok) {
          const buffer = await resBold.arrayBuffer();
          const bytes = new Uint8Array(buffer);
          let binary = '';
          const chunkSize = 8192;
          for (let i = 0; i < bytes.length; i += chunkSize) {
            binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
          }
          cachedBoldBinary = binary;
        }
      }
    }

    // Register Regular font
    if (cachedRegularBinary) {
      doc.addFileToVFS('Roboto-Regular.ttf', cachedRegularBinary);
      doc.addFont('Roboto-Regular.ttf', fontName, 'normal');
      doc.addFont('Roboto-Regular.ttf', fontName, 'italic');
    }

    // Register Bold font (or map regular font as bold fallback)
    if (cachedBoldBinary) {
      doc.addFileToVFS('Roboto-Bold.ttf', cachedBoldBinary);
      doc.addFont('Roboto-Bold.ttf', fontName, 'bold');
      doc.addFont('Roboto-Bold.ttf', fontName, 'bolditalic');
    } else if (cachedRegularBinary) {
      doc.addFont('Roboto-Regular.ttf', fontName, 'bold');
      doc.addFont('Roboto-Regular.ttf', fontName, 'bolditalic');
    }

    if (cachedRegularBinary || cachedBoldBinary) {
      doc.setFont(fontName);
      return fontName;
    }
  } catch (err) {
    console.warn('[PDF Export] Could not load Unicode font, falling back to standard font:', err);
  }

  return 'helvetica';
}

/**
 * Exports normalized table data to a PDF (.pdf) file with enterprise styling and page numbering.
 */
export async function exportToPdf(data: ExportNormalizedData): Promise<void> {
  const [{ jsPDF }, autoTableModule] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const autoTable = (autoTableModule as any).default ?? (autoTableModule as any).autoTable ?? autoTableModule;

  const isLandscape = data.headers.length > 5;
  const doc = new jsPDF({
    orientation: isLandscape ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const activeFont = await loadVietnameseFont(doc);

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // 1. Header Banner & Title
  doc.setFont(activeFont, 'bold');
  doc.setFontSize(15);
  doc.setTextColor(25, 52, 93); // #19345D (SoftSkill Navy)
  doc.text(data.title.toUpperCase(), 14, 16);

  // Subtitle info
  doc.setFont(activeFont, 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139); // Slate 500
  doc.text(
    `Thời gian xuất: ${data.summary.exportedAt}  |  Tổng số: ${data.summary.totalRows} dòng  |  SoftSkill AI Learning System`,
    14,
    22
  );

  // Decorative header line
  doc.setDrawColor(226, 232, 240); // Slate 200
  doc.setLineWidth(0.5);
  doc.line(14, 25, pageWidth - 14, 25);

  // 2. Prepare Head and Body arrays for autoTable
  const head = [data.headers.map((h) => h.label)];
  const body = data.rows.map((rowRecord) =>
    data.headers.map((h) => {
      const val = rowRecord[h.key];
      return val !== null && val !== undefined ? String(val) : '';
    })
  );

  // 3. Render Table
  autoTable(doc, {
    head,
    body,
    startY: 28,
    margin: { left: 14, right: 14, bottom: 20 },
    theme: 'grid',
    styles: {
      font: activeFont,
      fontStyle: 'normal',
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: [30, 41, 59], // Slate 800
      lineColor: [226, 232, 240],
      lineWidth: 0.15,
      overflow: 'linebreak',
      halign: 'center',
      valign: 'middle',
    },
    headStyles: {
      font: activeFont,
      fontStyle: 'bold',
      fillColor: [30, 41, 59], // Slate 800
      textColor: [255, 255, 255],
      fontSize: 9,
      halign: 'center',
      valign: 'middle',
    },
    bodyStyles: {
      halign: 'center',
      valign: 'middle',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252], // Slate 50
    },
  });

  // 4. Add Page Numbers in Footer
  const totalPages = typeof (doc as any).getNumberOfPages === 'function'
    ? (doc as any).getNumberOfPages()
    : Math.max((doc.internal?.pages?.length ?? 2) - 1, 1);

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont(activeFont, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184); // Slate 400
    doc.text(
      `Trang ${i} / ${totalPages} - SoftSkill AI`,
      pageWidth - 14,
      pageHeight - 8,
      { align: 'right' }
    );
  }

  // 5. Trigger download
  const safeFileName = data.fileName.endsWith('.pdf') ? data.fileName : `${data.fileName}.pdf`;
  doc.save(safeFileName);
}
