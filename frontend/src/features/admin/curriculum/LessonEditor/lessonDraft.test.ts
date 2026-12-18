import { describe, expect, it } from 'vitest';
import type { AdminExerciseQuestion, AdminLesson } from '../../api/adminCurriculum';
import {
  buildLessonPayload,
  createInitialLessonDraft,
  parseExerciseQuestions,
  serializeExerciseQuestions,
  validateLessonDraft,
  type LessonDraft,
} from './lessonDraft';

function courseDraft(overrides: Partial<LessonDraft> = {}): LessonDraft {
  return {
    title: 'Bài học mẫu',
    type: 'theory',
    sectionId: 2,
    passThreshold: 70,
    xpReward: 15,
    theoryBlocks: [{ id: 'block-1', type: 'paragraph', text: 'Nội dung lý thuyết' }],
    theoryImages: [],
    theoryAttachments: [],
    quizQuestions: [],
    writing: { prompt: '', rubric: '', sample_answer: '', min_words: 50 },
    media: { url: '', description: '' },
    exerciseEnabled: false,
    exercisePassThreshold: 70,
    exerciseQuestions: [],
    ...overrides,
  };
}

describe('lessonDraft payload building', () => {
  it('omits exercise data and threshold when the exercise is disabled', () => {
    const draft = courseDraft({
      exerciseEnabled: false,
      exercisePassThreshold: 85,
      exerciseQuestions: [{ type: 'true_false', question: 'Bỏ qua câu hỏi này', correct: true }],
    });

    const payload = buildLessonPayload({ draft });
    const content = payload.content_json as Record<string, unknown>;

    expect(content.exercise_enabled).toBe(false);
    expect(content).not.toHaveProperty('review_game');
    expect(content).not.toHaveProperty('exercise_pass_threshold');
    expect(payload).not.toHaveProperty('sort_order');
  });

  it('serializes exercise questions when enabled and keeps sort_order on update', () => {
    const draft = courseDraft({
      exerciseEnabled: true,
      exercisePassThreshold: 80,
      exerciseQuestions: [
        {
          type: 'arrange',
          question: 'Sắp xếp quy trình',
          items: ['Mở đầu', 'Kết luận'],
          correct_order: ['Mở đầu', 'Kết luận', 'Cảm ơn'],
          explanation: '  Giải thích  ',
        },
        {
          type: 'fill_blank',
          question: 'Điền từ',
          answer: ' Chủ động ',
          accepted_answers: [' Chủ động ', '  ', 'Tích cực'],
        },
        {
          type: 'match',
          question: 'Nối cặp',
          pairs: [
            { left: ' A ', right: ' 1 ' },
            { left: 'B', right: '2' },
          ],
        },
      ],
    });

    const payload = buildLessonPayload({
      draft,
      existingLessonId: 9,
      originalSortOrder: 4,
    });
    const content = payload.content_json as Record<string, unknown>;
    const questions = content.review_game as AdminExerciseQuestion[];

    expect(payload).toMatchObject({ id: 9, sort_order: 4 });
    expect(content.exercise_pass_threshold).toBe(80);
    expect(questions[0]).toEqual({
      type: 'arrange',
      question: 'Sắp xếp quy trình',
      items: ['Kết luận', 'Cảm ơn', 'Mở đầu'],
      correct_order: ['Mở đầu', 'Kết luận', 'Cảm ơn'],
      explanation: 'Giải thích',
    });
    expect(questions[1]).toEqual({
      type: 'fill_blank',
      question: 'Điền từ',
      answer: 'Chủ động',
      accepted_answers: ['Chủ động', 'Tích cực'],
      explanation: undefined,
    });
    expect(questions[2]).toEqual({
      type: 'match',
      question: 'Nối cặp',
      pairs: [
        { left: 'A', right: '1' },
        { left: 'B', right: '2' },
      ],
      explanation: undefined,
    });
  });
});

describe('lessonDraft validation and parsing', () => {
  it('requires at least one exercise question only when exercise is enabled', () => {
    const disabled = courseDraft({
      exerciseEnabled: false,
      exerciseQuestions: [],
    });
    expect(validateLessonDraft(disabled)).toBeNull();

    const enabled = courseDraft({
      title: '',
      exerciseEnabled: true,
      exerciseQuestions: [],
    });
    expect(validateLessonDraft(enabled)).toEqual({
      message: 'Vui lòng nhập tiêu đề bài học.',
      tab: 'settings',
    });

    const enabledWithTitle = { ...enabled, title: 'Bài tập' };
    expect(validateLessonDraft(enabledWithTitle)).toEqual({
      message: 'Bài tập sau bài học đang bật nhưng chưa có câu hỏi nào.',
      tab: 'exercise',
    });
  });

  it('restores legacy exercise questions and fills missing fields safely', () => {
    const parsed = parseExerciseQuestions([
      { type: 'choice', question: 'Chọn A', options: ['A', 'B'], correct: 1 },
      { type: 'arrange', question: 'Sắp xếp', correct_order: ['Bước 1', 'Bước 2'] },
      { type: 'fill_blank', question: 'Điền', answer: 'Đáp án' },
      { type: 'unknown', question: 'Khác' },
    ]);

    expect(parsed).toHaveLength(4);
    expect(parsed[0]).toMatchObject({ type: 'choice', correct: 1 });
    expect(parsed[1]).toMatchObject({
      type: 'arrange',
      items: ['Bước 1', 'Bước 2'],
      correct_order: ['Bước 1', 'Bước 2'],
    });
    expect(parsed[2]).toMatchObject({
      type: 'fill_blank',
      accepted_answers: [],
    });
    expect(parsed[3]).toMatchObject({ type: 'choice', options: ['', ''] });
    expect(serializeExerciseQuestions(parsed)[1]).toMatchObject({
      type: 'arrange',
      items: ['Bước 2', 'Bước 1'],
    });
  });

  it('initializes theory drafts from stored markdown blocks and media', () => {
    const lesson: AdminLesson = {
      id: 12,
      section_id: 2,
      title: 'Bài lý thuyết',
      type: 'theory',
      sort_order: 1,
      pass_threshold: 70,
      xp_reward: 20,
      content_json: {
        markdown: '## Mở đầu\n\nĐoạn văn\n\n- Ý một\n- Ý hai',
        images: [{ url: 'https://example.com/a.png', alt: 'Ảnh' }],
        attachments: [
          { url: 'https://example.com/a.pdf', name: 'Tài liệu', type: 'application/pdf' },
        ],
      },
    };

    const draft = createInitialLessonDraft({
      lesson,
      defaultSectionId: 2,
    });

    expect(draft.theoryBlocks.map((block) => block.type)).toEqual([
      'heading',
      'paragraph',
      'bullet_list',
    ]);
    expect(draft.theoryImages).toHaveLength(1);
    expect(draft.theoryAttachments).toHaveLength(1);
    expect(draft.exerciseEnabled).toBe(false);
    expect(draft.passThreshold).toBe(70);
  });
});
