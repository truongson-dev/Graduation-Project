import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DebateTurnComposer } from './DebateTurnComposer';
import type { DebateTurn } from '../types';

function makeTurn(overrides: Partial<DebateTurn> = {}): DebateTurn {
  return {
    id: 1,
    turn_index: 1,
    phase: 'opening',
    side: 'pro',
    speaker: 'learner',
    content: null,
    status: 'pending',
    started_at: new Date().toISOString(),
    deadline_at: null,
    completed_at: null,
    duration_seconds: null,
    was_overtime: false,
    moderation_flags: null,
    model: null,
    latency_ms: null,
    error_message: null,
    remaining_seconds: 2,
    ...overrides,
  };
}

afterEach(() => {
  vi.useRealTimers();
  cleanup();
  vi.restoreAllMocks();
});

describe('DebateTurnComposer', () => {
  it('auto-skips when the timer expires and the draft is empty', () => {
    vi.useFakeTimers();
    const onSubmit = vi.fn();
    const onSkip = vi.fn();

    render(
      <DebateTurnComposer
        turn={makeTurn()}
        maxInputChars={2000}
        isSubmitting={false}
        isSkipping={false}
        onSubmit={onSubmit}
        onSkip={onSkip}
      />,
    );

    act(() => {
      vi.advanceTimersByTime(4000);
    });

    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('auto-submits the current draft when the timer expires', () => {
    vi.useFakeTimers();
    const onSubmit = vi.fn();
    const onSkip = vi.fn();

    render(
      <DebateTurnComposer
        turn={makeTurn()}
        maxInputChars={2000}
        isSubmitting={false}
        isSkipping={false}
        onSubmit={onSubmit}
        onSkip={onSkip}
      />,
    );

    fireEvent.change(screen.getByLabelText('Nội dung lập luận'), {
      target: { value: '  Lập luận của tôi có ví dụ cụ thể.  ' },
    });

    act(() => {
      vi.advanceTimersByTime(4000);
    });

    expect(onSubmit).toHaveBeenCalledWith('Lập luận của tôi có ví dụ cụ thể.');
    expect(onSkip).not.toHaveBeenCalled();
  });

  it('allows resuming an overtime turn after reload without auto skipping', () => {
    vi.useFakeTimers();
    const onSubmit = vi.fn();
    const onSkip = vi.fn();

    render(
      <DebateTurnComposer
        turn={makeTurn({ remaining_seconds: 0 })}
        maxInputChars={2000}
        isSubmitting={false}
        isSkipping={false}
        onSubmit={onSubmit}
        onSkip={onSkip}
      />,
    );

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(onSkip).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/nộp tiếp nội dung/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Nội dung lập luận'), {
      target: { value: 'Nội dung nộp tiếp sau khi quá giờ.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Gửi lượt' }));

    expect(onSubmit).toHaveBeenCalledWith('Nội dung nộp tiếp sau khi quá giờ.');
  });

  it('submits and skips manually and surfaces validation limits', () => {
    const onSubmit = vi.fn();
    const onSkip = vi.fn();

    render(
      <DebateTurnComposer
        turn={makeTurn({ remaining_seconds: 120 })}
        maxInputChars={20}
        isSubmitting={false}
        isSkipping={false}
        onSubmit={onSubmit}
        onSkip={onSkip}
      />,
    );

    fireEvent.change(screen.getByLabelText('Nội dung lập luận'), {
      target: { value: 'Nội dung vượt quá giới hạn hai mươi ký tự.' },
    });

    expect(screen.getByText(/vượt quá giới hạn 20 ký tự/i)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Gửi lượt' }) as HTMLButtonElement).disabled).toBe(
      true,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Bỏ lượt' }));
    expect(onSkip).toHaveBeenCalledTimes(1);
  });
});
