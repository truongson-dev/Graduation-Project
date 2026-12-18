import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AssistantArtifact } from './AssistantArtifact';
import type { AssistantArtifact as AssistantArtifactModel, AssistantStatsArtifact } from '../types';

afterEach(() => {
  cleanup();
});

function makeArtifact(overrides: Partial<AssistantStatsArtifact> = {}): AssistantArtifactModel {
  return {
    type: 'presentation_stats',
    payload: {
      type: 'presentation_stats',
      chart_type: 'line',
      title: 'Điểm thuyết trình (3 phiên gần nhất)',
      subtitle: 'Dữ liệu từ các phiên đã hoàn thành',
      unit: 'điểm',
      series: [{ key: 'value', label: 'Điểm tổng', unit: 'điểm' }],
      data: [
        { label: '01/12', value: 60 },
        { label: '02/12', value: 80 },
      ],
      summary: [
        { label: 'Trung bình', value: '70 điểm' },
        { label: 'Gần nhất', value: '80 điểm' },
      ],
      action: { label: 'Xem báo cáo chi tiết', url: '/practice/review' },
      ...overrides,
    },
  };
}

describe('AssistantArtifact', () => {
  it('renders statistics summaries and navigates through the verified internal action', () => {
    const onNavigate = vi.fn();
    render(<AssistantArtifact artifact={makeArtifact()} onNavigate={onNavigate} />);

    expect(screen.getByText('Điểm thuyết trình (3 phiên gần nhất)')).toBeTruthy();
    expect(screen.getByText('Trung bình')).toBeTruthy();
    expect(screen.getByText('70 điểm')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Xem báo cáo chi tiết/ }));
    expect(onNavigate).toHaveBeenCalledWith('/practice/review');
  });

  it('renders table charts with valid rows', () => {
    render(
      <AssistantArtifact
        artifact={makeArtifact({
          chart_type: 'table',
          data: [
            { label: '01/12', value: 60 },
            { label: '02/12', value: 80 },
          ],
        })}
      />,
    );

    expect(screen.getByRole('table')).toBeTruthy();
    expect(screen.getByText('01/12')).toBeTruthy();
    expect(screen.getByText('80')).toBeTruthy();
  });

  it('renders empty state call-to-action', () => {
    const onNavigate = vi.fn();
    render(
      <AssistantArtifact
        artifact={makeArtifact({
          empty: true,
          data: [],
          summary: [],
          empty_message: 'Bạn chưa có phiên thuyết trình nào.',
          action: { label: 'Bắt đầu luyện thuyết trình', url: '/practice/setup' },
        })}
        onNavigate={onNavigate}
      />,
    );

    expect(screen.getByText('Bạn chưa có phiên thuyết trình nào.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Bắt đầu luyện thuyết trình/ }));
    expect(onNavigate).toHaveBeenCalledWith('/practice/setup');
  });

  it('ignores invalid payloads and unsafe action URLs', () => {
    const onNavigate = vi.fn();
    const { container } = render(
      <AssistantArtifact artifact={{ type: 'presentation_stats', payload: { foo: 'bar' } }} onNavigate={onNavigate} />,
    );
    expect(container.firstChild).toBeNull();

    render(
      <AssistantArtifact
        artifact={makeArtifact({ action: { label: 'Độc hại', url: 'javascript:alert(1)' } })}
        onNavigate={onNavigate}
      />,
    );

    expect(screen.queryByRole('button', { name: /Độc hại/ })).toBeNull();
  });
});
