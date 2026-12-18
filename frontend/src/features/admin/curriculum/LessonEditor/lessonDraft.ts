import type {
  AdminExerciseQuestion,
  AdminLesson,
  ExerciseQuestionType,
  LessonContentJson,
  LessonType,
  QuizQuestion,
  WritingContent,
} from '../../api/adminCurriculum';
import {
  createTheoryBlock,
  parseTheoryMarkdown,
  serializeTheoryBlocks,
  type TheoryBlock,
} from '@/features/learning/theoryMarkdown';

export type LessonEditorTab = 'content' | 'exercise' | 'settings';

export type LessonImage = { url: string; alt: string };
export type LessonAttachment = { url: string; name: string; type: string };
export type LessonMedia = { url: string; description: string };

export interface LessonDraft {
  title: string;
  type: LessonType;
  sectionId: number;
  passThreshold: number;
  xpReward: number;
  theoryBlocks: TheoryBlock[];
  theoryImages: LessonImage[];
  theoryAttachments: LessonAttachment[];
  quizQuestions: QuizQuestion[];
  writing: Required<Pick<WritingContent, 'prompt' | 'rubric' | 'sample_answer' | 'min_words'>>;
  media: LessonMedia;
  exerciseEnabled: boolean;
  exercisePassThreshold: number;
  exerciseQuestions: AdminExerciseQuestion[];
}

export const EXERCISE_QUESTION_TYPE_LABELS: Record<ExerciseQuestionType, string> = {
  choice: 'Trắc nghiệm',
  true_false: 'Đúng / Sai',
  fill_blank: 'Điền từ',
  arrange: 'Sắp xếp thứ tự',
  match: 'Nối cặp',
};

export function createEmptyQuizQuestion(): QuizQuestion {
  return {
    text: '',
    options: ['', ''],
    correct: 0,
    explanation: '',
  };
}

export function createExerciseQuestion(type: ExerciseQuestionType): AdminExerciseQuestion {
  switch (type) {
    case 'true_false':
      return { type: 'true_false', question: '', correct: true, explanation: '' };
    case 'fill_blank':
      return {
        type: 'fill_blank',
        question: '',
        answer: '',
        accepted_answers: [],
        explanation: '',
      };
    case 'arrange':
      return {
        type: 'arrange',
        question: '',
        items: ['', ''],
        correct_order: ['', ''],
        explanation: '',
      };
    case 'match':
      return {
        type: 'match',
        question: '',
        pairs: [
          { left: '', right: '' },
          { left: '', right: '' },
        ],
        explanation: '',
      };
    default:
      return {
        type: 'choice',
        question: '',
        options: ['', ''],
        correct: 0,
        explanation: '',
      };
  }
}

export function parseExerciseQuestions(raw: unknown): AdminExerciseQuestion[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item): AdminExerciseQuestion => {
      const base = {
        question: typeof item.question === 'string' ? item.question : '',
        explanation: typeof item.explanation === 'string' ? item.explanation : '',
      };

      switch (item.type) {
        case 'true_false':
          return { ...base, type: 'true_false', correct: Boolean(item.correct) };
        case 'fill_blank':
          return {
            ...base,
            type: 'fill_blank',
            answer: typeof item.answer === 'string' ? item.answer : '',
            accepted_answers: Array.isArray(item.accepted_answers)
              ? item.accepted_answers.map((value) => String(value))
              : [],
          };
        case 'arrange': {
          const correctOrder = Array.isArray(item.correct_order)
            ? item.correct_order.map((value) => String(value))
            : Array.isArray(item.items)
              ? item.items.map((value) => String(value))
              : [];
          return {
            ...base,
            type: 'arrange',
            items: correctOrder,
            correct_order: correctOrder,
          };
        }
        case 'match':
          return {
            ...base,
            type: 'match',
            pairs: Array.isArray(item.pairs)
              ? item.pairs
                  .filter(
                    (pair): pair is Record<string, unknown> =>
                      Boolean(pair) && typeof pair === 'object',
                  )
                  .map((pair) => ({
                    left: String(pair.left ?? ''),
                    right: String(pair.right ?? ''),
                  }))
              : [],
          };
        default: {
          const options =
            Array.isArray(item.options) && item.options.length >= 2
              ? item.options.map((value) => String(value))
              : ['', ''];
          return {
            ...base,
            type: 'choice',
            options,
            correct:
              typeof item.correct === 'number' && item.correct >= 0 && item.correct < options.length
                ? item.correct
                : 0,
          };
        }
      }
    });
}

export function serializeExerciseQuestions(
  questions: AdminExerciseQuestion[],
): AdminExerciseQuestion[] {
  return questions.map((question): AdminExerciseQuestion => {
    const explanation = question.explanation?.trim() || undefined;

    if (question.type === 'true_false') {
      return {
        type: 'true_false',
        question: question.question.trim(),
        correct: Boolean(question.correct),
        explanation,
      };
    }

    if (question.type === 'fill_blank') {
      const accepted = (question.accepted_answers ?? [])
        .map((answer) => answer.trim())
        .filter(Boolean);
      return {
        type: 'fill_blank',
        question: question.question.trim(),
        answer: question.answer.trim(),
        ...(accepted.length > 0 ? { accepted_answers: accepted } : {}),
        explanation,
      };
    }

    if (question.type === 'arrange') {
      const order = question.correct_order.map((step) => step.trim());
      const items = order.length > 1 ? [...order.slice(1), order[0]] : order;
      return {
        type: 'arrange',
        question: question.question.trim(),
        items,
        correct_order: order,
        explanation,
      };
    }

    if (question.type === 'match') {
      return {
        type: 'match',
        question: question.question.trim(),
        pairs: question.pairs.map((pair) => ({
          left: pair.left.trim(),
          right: pair.right.trim(),
        })),
        explanation,
      };
    }

    return {
      type: 'choice',
      question: question.question.trim(),
      options: question.options.map((option) => option.trim()),
      correct: Number(question.correct),
      explanation,
    };
  });
}

function normalizeQuizQuestions(raw: unknown): QuizQuestion[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return [createEmptyQuizQuestion()];
  }

  const questions = raw
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => ({
      text: typeof item.text === 'string' ? item.text : '',
      options:
        Array.isArray(item.options) && item.options.length >= 2
          ? item.options.map((value) => String(value))
          : ['', ''],
      correct: typeof item.correct === 'number' ? item.correct : 0,
      explanation: typeof item.explanation === 'string' ? item.explanation : '',
    }));

  return questions.length > 0 ? questions : [createEmptyQuizQuestion()];
}

function normalizeImages(raw: unknown): LessonImage[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .filter((item) => typeof item.url === 'string' && item.url.trim() !== '')
    .map((item) => ({
      url: String(item.url),
      alt: typeof item.alt === 'string' ? item.alt : '',
    }));
}

function normalizeAttachments(raw: unknown): LessonAttachment[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .filter((item) => typeof item.url === 'string' && item.url.trim() !== '')
    .map((item) => ({
      url: String(item.url),
      name: typeof item.name === 'string' ? item.name : 'Tệp đính kèm',
      type: typeof item.type === 'string' ? item.type : '',
    }));
}

export function createInitialLessonDraft({
  lesson,
  defaultType = 'theory',
  defaultSectionId = 0,
}: {
  lesson?: AdminLesson | null;
  defaultType?: LessonType;
  defaultSectionId?: number;
}): LessonDraft {
  const content = (lesson?.content_json ?? {}) as Record<string, unknown>;
  const type = lesson?.type ?? defaultType;
  const theoryMarkdown =
    typeof content.markdown === 'string' ? content.markdown : lesson?.type === 'theory' ? '' : '';

  const parsedTheoryBlocks = parseTheoryMarkdown(theoryMarkdown);
  const theoryBlocks =
    parsedTheoryBlocks.length > 0
      ? parsedTheoryBlocks
      : !lesson && type === 'theory'
        ? [createTheoryBlock('paragraph')]
        : [];

  return {
    title: lesson?.title ?? '',
    type,
    sectionId: lesson?.section_id ?? defaultSectionId,
    passThreshold: lesson?.pass_threshold ?? 70,
    xpReward: lesson?.xp_reward ?? 15,
    theoryBlocks,
    theoryImages: normalizeImages(content.images),
    theoryAttachments: normalizeAttachments(content.attachments),
    quizQuestions: normalizeQuizQuestions(content.questions),
    writing: {
      prompt: typeof content.prompt === 'string' ? content.prompt : '',
      rubric: typeof content.rubric === 'string' ? content.rubric : '',
      sample_answer: typeof content.sample_answer === 'string' ? content.sample_answer : '',
      min_words: typeof content.min_words === 'number' ? content.min_words : 50,
    },
    media: {
      url: typeof content.url === 'string' ? content.url : '',
      description: typeof content.description === 'string' ? content.description : '',
    },
    exerciseEnabled: content.exercise_enabled === true,
    exercisePassThreshold:
      typeof content.exercise_pass_threshold === 'number'
        ? content.exercise_pass_threshold
        : lesson && lesson.pass_threshold > 0
          ? lesson.pass_threshold
          : 70,
    exerciseQuestions: parseExerciseQuestions(content.review_game),
  };
}

export function serializeTheoryContent(draft: LessonDraft): string {
  return serializeTheoryBlocks(draft.theoryBlocks);
}

export function buildLessonContentJson(
  draft: LessonDraft,
  serialize = serializeTheoryContent,
): Record<string, unknown> {
  let contentJson: Record<string, unknown>;

  if (draft.type === 'theory') {
    contentJson = {
      markdown: serialize(draft).trim(),
      images: draft.theoryImages,
      attachments: draft.theoryAttachments,
    };
  } else if (draft.type === 'quiz') {
    contentJson = {
      questions: draft.quizQuestions.map((q) => ({
        text: q.text.trim(),
        options: q.options.map((option) => option.trim()),
        correct: Number(q.correct),
        explanation: q.explanation?.trim() || undefined,
      })),
    };
  } else if (draft.type === 'writing') {
    contentJson = {
      prompt: draft.writing.prompt.trim(),
      rubric: draft.writing.rubric.trim() || undefined,
      sample_answer: draft.writing.sample_answer.trim() || undefined,
      min_words: Number(draft.writing.min_words) || 50,
    };
  } else {
    contentJson = {
      url: draft.media.url.trim(),
      description: draft.media.description.trim() || undefined,
    };
  }

  return {
    ...contentJson,
    exercise_enabled: draft.exerciseEnabled,
    ...(draft.exerciseEnabled
      ? {
          exercise_pass_threshold: clampNumber(draft.exercisePassThreshold, 0, 100),
        }
      : {}),
    ...(draft.exerciseEnabled && draft.exerciseQuestions.length > 0
      ? { review_game: serializeExerciseQuestions(draft.exerciseQuestions) }
      : {}),
  };
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function buildLessonPayload({
  draft,
  existingLessonId,
  originalSortOrder,
}: {
  draft: LessonDraft;
  existingLessonId?: number;
  originalSortOrder?: number;
}): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    title: draft.title.trim(),
    type: draft.type,
    section_id: Number(draft.sectionId),
    pass_threshold: clampNumber(draft.passThreshold, 0, 100),
    xp_reward: Math.max(0, Math.round(Number(draft.xpReward) || 0)),
    content_json: buildLessonContentJson(draft),
  };

  if (existingLessonId) {
    payload.id = existingLessonId;
    if (typeof originalSortOrder === 'number') {
      payload.sort_order = originalSortOrder;
    }
  }

  return payload;
}

export function validateLessonDraft(
  draft: LessonDraft,
  serialize = serializeTheoryContent,
): { message: string; tab: LessonEditorTab } | null {
  if (!draft.title.trim()) {
    return { message: 'Vui lòng nhập tiêu đề bài học.', tab: 'settings' };
  }

  if (draft.type === 'theory') {
    if (!serialize(draft).trim()) {
      return { message: 'Vui lòng nhập nội dung lý thuyết.', tab: 'content' };
    }
  } else if (draft.type === 'quiz') {
    if (!draft.quizQuestions || draft.quizQuestions.length === 0) {
      return {
        message: 'Bài học trắc nghiệm phải có ít nhất một câu hỏi.',
        tab: 'content',
      };
    }
    for (let i = 0; i < draft.quizQuestions.length; i++) {
      const question = draft.quizQuestions[i];
      if (!question.text.trim()) {
        return { message: `Vui lòng nhập nội dung cho câu hỏi #${i + 1}.`, tab: 'content' };
      }
      if (!question.options || question.options.length < 2) {
        return {
          message: `Câu hỏi #${i + 1} phải có ít nhất 2 đáp án lựa chọn.`,
          tab: 'content',
        };
      }
      for (let j = 0; j < question.options.length; j++) {
        if (!question.options[j].trim()) {
          return {
            message: `Phương án ${String.fromCharCode(65 + j)} của câu #${i + 1} không được để trống.`,
            tab: 'content',
          };
        }
      }
      if (
        typeof question.correct !== 'number' ||
        question.correct < 0 ||
        question.correct >= question.options.length
      ) {
        return {
          message: `Vui lòng chọn đáp án đúng hợp lệ cho câu hỏi #${i + 1}.`,
          tab: 'content',
        };
      }
    }
  } else if (draft.type === 'writing') {
    if (!draft.writing.prompt.trim()) {
      return { message: 'Vui lòng nhập đề bài thực hành viết.', tab: 'content' };
    }
  } else if (!draft.media.url.trim()) {
    return { message: 'Vui lòng tải lên tệp tài nguyên cho bài học.', tab: 'content' };
  }

  if (!draft.exerciseEnabled) {
    return null;
  }

  if (draft.exerciseQuestions.length === 0) {
    return {
      message: 'Bài tập sau bài học đang bật nhưng chưa có câu hỏi nào.',
      tab: 'exercise',
    };
  }

  for (let i = 0; i < draft.exerciseQuestions.length; i++) {
    const question = draft.exerciseQuestions[i];
    const label = `câu hỏi bài tập #${i + 1}`;
    if (!question.question.trim()) {
      return { message: `Vui lòng nhập nội dung cho ${label}.`, tab: 'exercise' };
    }
    if (question.type === 'choice') {
      if (question.options.length < 2) {
        return { message: `${label} phải có ít nhất 2 đáp án lựa chọn.`, tab: 'exercise' };
      }
      for (let j = 0; j < question.options.length; j++) {
        if (!question.options[j].trim()) {
          return {
            message: `Phương án ${String.fromCharCode(65 + j)} của ${label} không được để trống.`,
            tab: 'exercise',
          };
        }
      }
      if (
        typeof question.correct !== 'number' ||
        question.correct < 0 ||
        question.correct >= question.options.length
      ) {
        return {
          message: `Vui lòng chọn đáp án đúng hợp lệ cho ${label}.`,
          tab: 'exercise',
        };
      }
    } else if (question.type === 'fill_blank') {
      if (!question.answer.trim()) {
        return { message: `Vui lòng nhập đáp án đúng cho ${label}.`, tab: 'exercise' };
      }
    } else if (question.type === 'arrange') {
      if (question.correct_order.length < 2) {
        return { message: `${label} cần ít nhất 2 bước để sắp xếp.`, tab: 'exercise' };
      }
      if (question.correct_order.some((step) => !step.trim())) {
        return { message: `Các bước của ${label} không được để trống.`, tab: 'exercise' };
      }
    } else if (question.type === 'match') {
      if (question.pairs.length < 2) {
        return { message: `${label} cần ít nhất 2 cặp nối.`, tab: 'exercise' };
      }
      if (question.pairs.some((pair) => !pair.left.trim() || !pair.right.trim())) {
        return { message: `Mỗi cặp nối của ${label} cần có nội dung hai vế.`, tab: 'exercise' };
      }
    }
  }

  return null;
}

export type { LessonContentJson };
