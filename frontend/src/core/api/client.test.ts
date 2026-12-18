import { describe, expect, it } from 'vitest';
import { csrfCookieUrl, endpoints, getApiError } from './client';

describe('getApiError', () => {
  it('maps Laravel validation errors to field messages', () => {
    const info = getApiError({
      response: {
        status: 422,
        data: {
          message: 'Dữ liệu không hợp lệ.',
          errors: { email: ['Email đã tồn tại.'], password: ['Mật khẩu quá ngắn.'] },
        },
      },
    });

    expect(info.fields.email).toBe('Email đã tồn tại.');
    expect(info.fields.password).toBe('Mật khẩu quá ngắn.');
    expect(info.message).toBe('Email đã tồn tại.');
  });

  it('keeps the server message when there are no field errors', () => {
    const info = getApiError({
      response: { status: 503, data: { message: 'Đăng nhập Google chưa được cấu hình.' } },
    });

    expect(info.message).toBe('Đăng nhập Google chưa được cấu hình.');
    expect(info.fields).toEqual({});
  });

  it('explains network failures instead of throwing', () => {
    const info = getApiError(new Error('Network Error'));

    expect(info.message).toContain('Không thể kết nối tới API backend');
  });
});

describe('csrfCookieUrl', () => {
  it('drops the /api suffix because Sanctum lives at the app root', () => {
    expect(csrfCookieUrl('http://localhost:8000/api')).toBe(
      'http://localhost:8000/sanctum/csrf-cookie',
    );
  });

  it('keeps an API root without /api untouched', () => {
    expect(csrfCookieUrl('https://api.example.com')).toBe(
      'https://api.example.com/sanctum/csrf-cookie',
    );
  });
});

describe('endpoints.admin', () => {
  it('defines all required admin endpoints', () => {
    expect(endpoints.admin.dashboard).toBe('/admin/dashboard');
    expect(endpoints.admin.users).toBe('/admin/users');
    expect(endpoints.admin.user(42)).toBe('/admin/users/42');
    expect(endpoints.admin.userStatus(42)).toBe('/admin/users/42/status');
    expect(endpoints.admin.userResetPassword(42)).toBe('/admin/users/42/reset-password');
    expect(endpoints.admin.courses).toBe('/admin/courses');
    expect(endpoints.admin.course(5)).toBe('/admin/courses/5');
    expect(endpoints.admin.courseSections(5)).toBe('/admin/courses/5/sections');
    expect(endpoints.admin.section(12)).toBe('/admin/sections/12');
    expect(endpoints.admin.sectionLessons(12)).toBe('/admin/sections/12/lessons');
    expect(endpoints.admin.lessons).toBe('/admin/lessons');
    expect(endpoints.admin.lesson(99)).toBe('/admin/lessons/99');
    expect(endpoints.admin.lessonsReorder).toBe('/admin/lessons/reorder');
    expect(endpoints.admin.presentations).toBe('/admin/presentations');
    expect(endpoints.admin.presentation('uuid-123')).toBe('/admin/presentations/uuid-123');
    expect(endpoints.admin.presentationAudio('uuid-123')).toBe(
      '/admin/presentations/uuid-123/audio',
    );
    expect(endpoints.admin.presentationRetry('uuid-123')).toBe(
      '/admin/presentations/uuid-123/retry',
    );
    expect(endpoints.admin.presentationStats).toBe('/admin/presentations/stats');
    expect(endpoints.admin.presentationExport).toBe('/admin/presentations/export');
    expect(endpoints.admin.presentationBulkRetry).toBe('/admin/presentations/bulk-retry');
  });
});
