import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { exportToPdf } from './pdfExport';
import type { ExportNormalizedData } from './tableDataExtractor';

// Mock functions
const mockSave = vi.fn();
const mockAddFileToVFS = vi.fn();
const mockAddFont = vi.fn();
const mockSetFont = vi.fn();
const mockSetFontSize = vi.fn();
const mockSetTextColor = vi.fn();
const mockText = vi.fn();
const mockLine = vi.fn();
const mockSetDrawColor = vi.fn();
const mockSetLineWidth = vi.fn();
const mockGetNumberOfPages = vi.fn(() => 1);
const mockSetPage = vi.fn();

vi.mock('jspdf', () => {
  return {
    jsPDF: function MockJsPDF() {
      return {
        save: mockSave,
        addFileToVFS: mockAddFileToVFS,
        addFont: mockAddFont,
        setFont: mockSetFont,
        setFontSize: mockSetFontSize,
        setTextColor: mockSetTextColor,
        text: mockText,
        line: mockLine,
        setDrawColor: mockSetDrawColor,
        setLineWidth: mockSetLineWidth,
        internal: {
          pageSize: {
            getWidth: () => 210,
            getHeight: () => 297,
          },
          getNumberOfPages: mockGetNumberOfPages,
        },
        setPage: mockSetPage,
      };
    },
  };
});

// Mock jspdf-autotable
const mockAutoTable = vi.fn();
vi.mock('jspdf-autotable', () => ({
  default: (...args: any[]) => mockAutoTable(...args),
  autoTable: (...args: any[]) => mockAutoTable(...args),
}));

describe('pdfExport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('generates a PDF with header, table, and triggers save', async () => {
    const mockData: ExportNormalizedData = {
      title: 'Danh sách bài học',
      fileName: 'danh-sach-bai-hoc',
      headers: [
        { key: 'title', label: 'Tên bài học' },
        { key: 'category', label: 'Chuyên mục' },
      ],
      rows: [
        { title: 'Kỹ năng giao tiếp', category: 'Cơ bản' },
        { title: 'Thuyết trình trước đám đông', category: 'Nâng cao' },
      ],
      summary: {
        totalRows: 2,
        exportedAt: '22/11/2026 11:45',
      },
    };

    await exportToPdf(mockData);

    // Verify autoTable was called with correct headers and rows
    expect(mockAutoTable).toHaveBeenCalledTimes(1);
    const [docInstance, tableOptions] = mockAutoTable.mock.calls[0];
    expect(docInstance).toBeTruthy();
    expect(tableOptions.head).toEqual([['Tên bài học', 'Chuyên mục']]);
    expect(tableOptions.body).toEqual([
      ['Kỹ năng giao tiếp', 'Cơ bản'],
      ['Thuyết trình trước đám đông', 'Nâng cao'],
    ]);

    // Verify centering in styles and bodyStyles
    expect(tableOptions.styles.halign).toBe('center');
    expect(tableOptions.styles.valign).toBe('middle');
    expect(tableOptions.bodyStyles.halign).toBe('center');
    expect(tableOptions.bodyStyles.valign).toBe('middle');

    // Verify file save called with correct name
    expect(mockSave).toHaveBeenCalledWith('danh-sach-bai-hoc.pdf');
  });
});
