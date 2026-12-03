import { describe, expect, it } from 'vitest';
import {
  extractRawDataForExport,
  extractTableExportData,
  formatDateTimeVi,
  normalizeCellValue,
  type ExportColumnDefinition,
} from './tableDataExtractor';

describe('tableDataExtractor', () => {
  describe('formatDateTimeVi & normalizeCellValue', () => {
    it('formats ISO datetime strings into Vietnamese friendly format', () => {
      const isoStr = '2026-11-20T12:41:36+00:00';
      const formatted = formatDateTimeVi(isoStr);
      expect(formatted).toMatch(/\d{2}\/\d{2}\/2026 \d{2}:\d{2}/);
    });

    it('normalizes ISO string automatically in normalizeCellValue', () => {
      const isoStr = '2026-11-20T12:41:36+00:00';
      const result = normalizeCellValue(isoStr);
      expect(result).toMatch(/\d{2}\/\d{2}\/2026 \d{2}:\d{2}/);
    });

    it('normalizes Date objects automatically', () => {
      const date = new Date(2026, 10, 20, 15, 30);
      const result = normalizeCellValue(date);
      expect(result).toBe('20/11/2026 15:30');
    });
  });

  describe('extractRawDataForExport', () => {
    it('correctly extracts and normalizes raw object data according to column definitions', () => {
      const sampleData = [
        {
          id: 1,
          name: 'Nguyễn Văn A',
          email: 'a@example.com',
          roles: ['admin', 'student'],
          active: true,
          score: 85.5,
        },
        {
          id: 2,
          name: 'Trần Thị B',
          email: 'b@example.com',
          roles: ['student'],
          active: false,
          score: null,
        },
      ];

      const columns: ExportColumnDefinition<(typeof sampleData)[0]>[] = [
        { id: 'name', header: 'Họ và tên' },
        { id: 'email', header: 'Email' },
        {
          id: 'roles',
          header: 'Vai trò',
          format: (roles) =>
            (roles as string[])
              .map((r) => (r === 'admin' ? 'Quản trị viên' : 'Sinh viên'))
              .join(', '),
        },
        {
          id: 'active',
          header: 'Trạng thái',
          format: (val) => (val ? 'Đang hoạt động' : 'Đã khóa'),
        },
        { id: 'score', header: 'Điểm số' },
      ];

      const result = extractRawDataForExport(sampleData, columns, {
        title: 'Danh sách người dùng',
        fileName: 'danh-sach-nguoi-dung',
      });

      expect(result.title).toBe('Danh sách người dùng');
      expect(result.fileName).toBe('danh-sach-nguoi-dung');
      expect(result.headers).toEqual([
        { key: 'name', label: 'Họ và tên' },
        { key: 'email', label: 'Email' },
        { key: 'roles', label: 'Vai trò' },
        { key: 'active', label: 'Trạng thái' },
        { key: 'score', label: 'Điểm số' },
      ]);

      expect(result.rows).toHaveLength(2);
      expect(result.rows[0]).toEqual({
        name: 'Nguyễn Văn A',
        email: 'a@example.com',
        roles: 'Quản trị viên, Sinh viên',
        active: 'Đang hoạt động',
        score: 85.5,
      });

      expect(result.rows[1]).toEqual({
        name: 'Trần Thị B',
        email: 'b@example.com',
        roles: 'Sinh viên',
        active: 'Đã khóa',
        score: '',
      });
    });
  });

  describe('extractTableExportData with mock table', () => {
    it('filters out technical columns like select and actions and extracts filtered rows', () => {
      const mockColumns = [
        { id: 'select', getIsVisible: () => true, columnDef: { meta: { title: 'Chọn' } } },
        { id: 'name', getIsVisible: () => true, columnDef: { meta: { title: 'Tên người dùng' } } },
        { id: 'status', getIsVisible: () => true, columnDef: { header: 'Trạng thái' } },
        { id: 'hiddenCol', getIsVisible: () => false, columnDef: { header: 'Ẩn' } },
        { id: 'actions', getIsVisible: () => true, columnDef: { header: 'Hành động' } },
      ];

      const mockRows = [
        {
          original: { id: 1, name: 'Lê Văn C', status: 'active' },
          getValue: (key: string) =>
            key === 'name' ? 'Lê Văn C' : key === 'status' ? 'active' : undefined,
        },
      ];

      const mockTable: any = {
        getAllColumns: () => mockColumns,
        getFilteredRowModel: () => ({ rows: mockRows }),
      };

      const result = extractTableExportData(mockTable, {
        title: 'Báo cáo',
        fileName: 'bao-cao',
        formatters: {
          status: (val) => (val === 'active' ? 'Đang hoạt động' : 'Đã khóa'),
        },
      });

      expect(result.headers).toEqual([
        { key: 'name', label: 'Tên người dùng' },
        { key: 'status', label: 'Trạng thái' },
      ]);
      expect(result.rows).toEqual([
        {
          name: 'Lê Văn C',
          status: 'Đang hoạt động',
        },
      ]);
    });

    it('respects custom exportColumns when provided to include id and email', () => {
      const mockRows = [
        {
          original: { id: 42, name: 'Võ Hoàng Nam', email: 'nam@example.com', status: 'active' },
        },
      ];

      const mockTable: any = {
        getFilteredRowModel: () => ({ rows: mockRows }),
      };

      const customColumns: ExportColumnDefinition<any>[] = [
        { id: 'id', header: 'Mã ID', accessor: (u) => `#${u.id}` },
        { id: 'name', header: 'Họ tên', accessor: (u) => u.name },
        { id: 'email', header: 'Email', accessor: (u) => u.email },
      ];

      const result = extractTableExportData(mockTable, {
        exportColumns: customColumns,
      });

      expect(result.headers).toEqual([
        { key: 'id', label: 'Mã ID' },
        { key: 'name', label: 'Họ tên' },
        { key: 'email', label: 'Email' },
      ]);
      expect(result.rows).toEqual([
        {
          id: '#42',
          name: 'Võ Hoàng Nam',
          email: 'nam@example.com',
        },
      ]);
    });
  });
});
