import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AssistantHistory } from './AssistantHistory';

afterEach(() => {
  cleanup();
});

describe('AssistantHistory', () => {
  it('lists conversations and triggers select, delete and back callbacks', () => {
    const onSelect = vi.fn();
    const onBack = vi.fn();
    const onDelete = vi.fn();

    render(
      <AssistantHistory
        conversations={[
          {
            id: 'conv-1',
            title: 'Mô hình PREP',
            created_at: '2026-12-18T08:00:00+07:00',
            updated_at: '2026-12-18T08:05:00+07:00',
          },
        ]}
        isLoading={false}
        activeConversationId="conv-1"
        onSelect={onSelect}
        onBack={onBack}
        onDelete={onDelete}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /^Mô hình PREP/ }));
    expect(onSelect).toHaveBeenCalledWith('conv-1');

    fireEvent.click(screen.getByRole('button', { name: 'Xóa cuộc trò chuyện Mô hình PREP' }));
    expect(onDelete).toHaveBeenCalledWith('conv-1');

    fireEvent.click(screen.getByRole('button', { name: 'Quay lại trò chuyện' }));
    expect(onBack).toHaveBeenCalled();
  });

  it('shows an error state with retry action when loading history fails', () => {
    const onRetry = vi.fn();

    render(
      <AssistantHistory
        conversations={[]}
        isLoading={false}
        isError
        activeConversationId={null}
        onSelect={() => {}}
        onBack={() => {}}
        onRetry={onRetry}
      />,
    );

    expect(screen.getByText('Không tải được lịch sử trò chuyện.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('shows an empty state when there are no conversations', () => {
    render(
      <AssistantHistory
        conversations={[]}
        isLoading={false}
        activeConversationId={null}
        onSelect={() => {}}
        onBack={() => {}}
      />,
    );

    expect(screen.getByText(/Chưa có cuộc trò chuyện nào/)).toBeTruthy();
  });
});
