import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { exportToExcel } from './excelExport';
import type { ExportNormalizedData } from './tableDataExtractor';

describe('excelExport', () => {
  let mockClick: any;
  let mockCreateObjectURL: any;
  let mockRevokeObjectURL: any;

  beforeEach(() => {
    mockClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    mockCreateObjectURL = vi.fn(() => 'blob:mock-url');
    mockRevokeObjectURL = vi.fn();

    vi.stubGlobal('URL', {
      createObjectURL: mockCreateObjectURL,
      revokeObjectURL: mockRevokeObjectURL,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('generates an excel workbook and triggers file download', async () => {
    const mockData: ExportNormalizedData = {
      title: 'Danh sách sinh viên',
      fileName: 'danh-sach-sinh-vien',
      headers: [
        { key: 'name', label: 'Họ tên' },
        { key: 'email', label: 'Email' },
      ],
      rows: [
        { name: 'Nguyễn Văn A', email: 'a@example.com' },
        { name: 'Trần Thị B', email: 'b@example.com' },
      ],
      summary: {
        totalRows: 2,
        exportedAt: '22/11/2026 11:30',
      },
    };

    await exportToExcel(mockData);

    expect(mockCreateObjectURL).toHaveBeenCalledTimes(1);
    expect(mockClick).toHaveBeenCalledTimes(1);
    expect(mockRevokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
  }, 60_000);
});
