import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LessonEditorModal } from './LessonEditorModal';

declare global {
  namespace Chai {
    interface Assertion {
      toBeInTheDocument(): Assertion;
    }
  }
}

expect.extend({
  toBeInTheDocument(received) {
    const pass = received !== null && received !== undefined;
    return {
      pass,
      message: () => `expected element ${pass ? 'not ' : ''}to be in document`,
    };
  },
});

describe('LessonEditorModal', () => {
  it('dynamically switches forms between theory, quiz, and writing', () => {
    const onSave = vi.fn();

    render(
      <LessonEditorModal
        isOpen={true}
        onClose={vi.fn()}
        onSave={onSave}
        sectionId={1}
      />
    );

    // Default theory
    expect(screen.getByText(/Nội dung lý thuyết/i)).toBeInTheDocument();

    // Switch to Quiz
    const typeSelect = screen.getByLabelText(/Loại bài học/i);
    fireEvent.change(typeSelect, { target: { value: 'quiz' } });

    expect(screen.getByText(/Danh sách câu hỏi trắc nghiệm/i)).toBeInTheDocument();

    // Switch to Writing
    fireEvent.change(typeSelect, { target: { value: 'writing' } });
    expect(screen.getByText(/Đề bài thực hành viết/i)).toBeInTheDocument();
  });
});
