import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, Check, Plus, Trash2 } from 'lucide-react';
import { cn } from 'cn';
import type {
  AdminExerciseQuestion,
  ExerciseQuestionType,
  QuizQuestion,
} from '../../api/adminCurriculum';
import {
  createEmptyQuizQuestion,
  createExerciseQuestion,
  EXERCISE_QUESTION_TYPE_LABELS,
} from './lessonDraft';

const INPUT_CLASS =
  'h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-blue-600/15';

const TEXTAREA_CLASS =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-blue-600/15';

const ICON_BUTTON_CLASS =
  'flex size-7 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:pointer-events-none disabled:opacity-30';

function QuestionSectionHeader({
  title,
  description,
  onAdd,
}: {
  title: string;
  description: string;
  onAdd: () => void;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h4 className="text-sm font-semibold text-slate-900">{title}</h4>
        <p className="mt-0.5 text-[13px] text-slate-500">{description}</p>
      </div>
      <button
        type="button"
        onClick={onAdd}
        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
      >
        <Plus className="size-3.5" aria-hidden="true" />
        Thêm câu hỏi
      </button>
    </div>
  );
}

function QuestionCard({
  index,
  children,
  onRemove,
  canRemove,
}: {
  index: number;
  children: ReactNode;
  onRemove: () => void;
  canRemove: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={`Câu #${index + 1}`}
      className="rounded-lg border border-slate-200 bg-white"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-2">
        <span className="text-xs font-medium text-slate-500">Câu #{index + 1}</span>
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Xóa câu hỏi ${index + 1}`}
            title="Xóa câu hỏi"
            className={cn(ICON_BUTTON_CLASS, 'hover:bg-rose-50 hover:text-rose-600')}
          >
            <Trash2 className="size-3.5" />
          </button>
        )}
      </div>
      <div className="space-y-3.5 p-3.5">{children}</div>
    </div>
  );
}

function QuestionTextFields({
  idPrefix,
  index,
  text,
  onTextChange,
  explanation,
  onExplanationChange,
}: {
  idPrefix: string;
  index: number;
  text: string;
  onTextChange: (value: string) => void;
  explanation: string;
  onExplanationChange: (value: string) => void;
}) {
  return (
    <>
      <div>
        <label
          htmlFor={`${idPrefix}-question-${index}`}
          className="mb-1 block text-[13px] font-medium text-slate-700"
        >
          Nội dung câu hỏi
        </label>
        <textarea
          id={`${idPrefix}-question-${index}`}
          rows={2}
          value={text}
          onChange={(event) => onTextChange(event.target.value)}
          placeholder="Nhập nội dung câu hỏi..."
          className={TEXTAREA_CLASS}
        />
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-explanation-${index}`}
          className="mb-1 flex items-baseline justify-between gap-2 text-[13px] font-medium text-slate-700"
        >
          <span>Giải thích đáp án</span>
          <span className="text-xs font-normal text-slate-400">
            Hiển thị sau khi học viên nộp bài
          </span>
        </label>
        <input
          id={`${idPrefix}-explanation-${index}`}
          type="text"
          value={explanation}
          onChange={(event) => onExplanationChange(event.target.value)}
          placeholder="VD: Phương án A đúng vì..."
          className={INPUT_CLASS}
        />
      </div>
    </>
  );
}

function ChoiceOptionsEditor({
  idPrefix,
  index,
  options,
  correct,
  onChange,
}: {
  idPrefix: string;
  index: number;
  options: string[];
  correct: number;
  onChange: (options: string[], correct: number) => void;
}) {
  const setOption = (optionIndex: number, value: string) => {
    const next = [...options];
    next[optionIndex] = value;
    onChange(next, correct);
  };

  const addOption = () => {
    onChange([...options, ''], correct);
  };

  const removeOption = (optionIndex: number) => {
    if (options.length <= 2) return;
    const next = options.filter((_, idx) => idx !== optionIndex);
    let nextCorrect = correct;
    if (nextCorrect === optionIndex) {
      nextCorrect = 0;
    } else if (nextCorrect > optionIndex) {
      nextCorrect -= 1;
    }
    onChange(next, nextCorrect);
  };

  return (
    <div>
      <p className="mb-1.5 text-[13px] font-medium text-slate-700">
        Các phương án lựa chọn
        <span className="ml-1.5 text-xs font-normal text-slate-400">
          Chọn nút tròn để đánh dấu đáp án đúng
        </span>
      </p>
      <div className="space-y-1.5">
        {options.map((option, optionIndex) => {
          const letter = String.fromCharCode(65 + optionIndex);
          const isCorrect = correct === optionIndex;
          return (
            <div key={optionIndex} className="flex items-center gap-2">
              <label
                className={cn(
                  'relative flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md border text-xs font-medium transition',
                  isCorrect
                    ? 'border-brand-600 bg-brand-50 text-brand-600'
                    : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300',
                )}
                title={isCorrect ? 'Đáp án đúng' : 'Đánh dấu là đáp án đúng'}
              >
                <input
                  type="radio"
                  name={`${idPrefix}-correct-${index}`}
                  checked={isCorrect}
                  onChange={() => onChange(options, optionIndex)}
                  aria-label={`Đáp án đúng ${letter}`}
                  className="sr-only"
                />
                {isCorrect ? <Check className="size-3.5" aria-hidden="true" /> : letter}
              </label>

              <input
                type="text"
                value={option}
                onChange={(event) => setOption(optionIndex, event.target.value)}
                placeholder={`Nội dung phương án ${letter}...`}
                aria-label={`Phương án ${letter}`}
                className={INPUT_CLASS}
              />

              {isCorrect && (
                <span className="hidden shrink-0 text-xs font-medium text-emerald-600 sm:inline">
                  Đúng
                </span>
              )}

              {options.length > 2 && (
                <button
                  type="button"
                  onClick={() => removeOption(optionIndex)}
                  aria-label={`Xóa phương án ${letter}`}
                  title="Xóa phương án"
                  className={cn(ICON_BUTTON_CLASS, 'hover:bg-rose-50 hover:text-rose-600')}
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
      <button
        type="button"
        onClick={addOption}
        className="mt-2 inline-flex items-center gap-1 rounded-md px-1 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
      >
        <Plus className="size-3.5" aria-hidden="true" />
        Thêm phương án
      </button>
    </div>
  );
}

export function QuizQuestionEditor({
  questions,
  onChange,
}: {
  questions: QuizQuestion[];
  onChange: (questions: QuizQuestion[]) => void;
}) {
  const updateQuestion = (index: number, patch: Partial<QuizQuestion>) => {
    const next = [...questions];
    next[index] = { ...next[index], ...patch };
    onChange(next);
  };

  return (
    <div className="space-y-4">
      <QuestionSectionHeader
        title="Danh sách câu hỏi trắc nghiệm"
        description="Mỗi câu hỏi có ít nhất 2 phương án và một đáp án đúng."
        onAdd={() => onChange([...questions, createEmptyQuizQuestion()])}
      />

      <div className="space-y-3">
        {questions.map((question, index) => (
          <QuestionCard
            key={index}
            index={index}
            canRemove={questions.length > 1}
            onRemove={() => onChange(questions.filter((_, idx) => idx !== index))}
          >
            <QuestionTextFields
              idPrefix="quiz"
              index={index}
              text={question.text}
              onTextChange={(text) => updateQuestion(index, { text })}
              explanation={question.explanation ?? ''}
              onExplanationChange={(explanation) => updateQuestion(index, { explanation })}
            />
            <ChoiceOptionsEditor
              idPrefix="quiz"
              index={index}
              options={question.options}
              correct={question.correct}
              onChange={(options, correct) => updateQuestion(index, { options, correct })}
            />
          </QuestionCard>
        ))}
      </div>
    </div>
  );
}

export function ExerciseQuestionEditor({
  questions,
  onChange,
}: {
  questions: AdminExerciseQuestion[];
  onChange: (questions: AdminExerciseQuestion[]) => void;
}) {
  const updateQuestion = (index: number, next: AdminExerciseQuestion) => {
    const list = [...questions];
    list[index] = next;
    onChange(list);
  };

  const changeType = (index: number, type: ExerciseQuestionType) => {
    const current = questions[index];
    const fresh = createExerciseQuestion(type);
    updateQuestion(index, {
      ...fresh,
      question: current?.question ?? '',
      explanation: current?.explanation ?? '',
    } as AdminExerciseQuestion);
  };

  return (
    <div className="space-y-4">
      <QuestionSectionHeader
        title="Câu hỏi bài tập sau bài học"
        description="Học viên trả lời từng câu; mỗi câu sai bị trừ 1 năng lượng ngay lập tức."
        onAdd={() => onChange([...questions, createExerciseQuestion('choice')])}
      />

      {questions.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-4 py-6 text-center text-[13px] text-slate-500">
          Chưa có câu hỏi bài tập nào. Nhấn “Thêm câu hỏi” để tạo câu hỏi đầu tiên.
        </p>
      ) : (
        <div className="space-y-3">
          {questions.map((question, index) => (
            <QuestionCard
              key={index}
              index={index}
              canRemove
              onRemove={() => onChange(questions.filter((_, idx) => idx !== index))}
            >
              <div>
                <label
                  htmlFor={`exercise-type-${index}`}
                  className="mb-1 block text-[13px] font-medium text-slate-700"
                >
                  Loại câu hỏi
                </label>
                <select
                  id={`exercise-type-${index}`}
                  value={question.type}
                  onChange={(event) =>
                    changeType(index, event.target.value as ExerciseQuestionType)
                  }
                  className={cn(INPUT_CLASS, 'sm:w-56')}
                >
                  {(Object.keys(EXERCISE_QUESTION_TYPE_LABELS) as ExerciseQuestionType[]).map(
                    (type) => (
                      <option key={type} value={type}>
                        {EXERCISE_QUESTION_TYPE_LABELS[type]}
                      </option>
                    ),
                  )}
                </select>
              </div>

              <QuestionTextFields
                idPrefix="exercise"
                index={index}
                text={question.question}
                onTextChange={(value) =>
                  updateQuestion(index, { ...question, question: value } as AdminExerciseQuestion)
                }
                explanation={question.explanation ?? ''}
                onExplanationChange={(value) =>
                  updateQuestion(index, {
                    ...question,
                    explanation: value,
                  } as AdminExerciseQuestion)
                }
              />

              {question.type === 'choice' && (
                <ChoiceOptionsEditor
                  idPrefix="exercise"
                  index={index}
                  options={question.options}
                  correct={question.correct}
                  onChange={(options, correct) =>
                    updateQuestion(index, { ...question, options, correct })
                  }
                />
              )}

              {question.type === 'true_false' && (
                <fieldset>
                  <legend className="mb-1.5 text-[13px] font-medium text-slate-700">
                    Đáp án đúng
                  </legend>
                  <div className="flex items-center gap-4">
                    {[
                      { label: 'Đúng', value: true },
                      { label: 'Sai', value: false },
                    ].map((choice) => (
                      <label
                        key={choice.label}
                        className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700"
                      >
                        <input
                          type="radio"
                          name={`exercise-tf-${index}`}
                          checked={question.correct === choice.value}
                          onChange={() =>
                            updateQuestion(index, {
                              ...question,
                              correct: choice.value,
                            })
                          }
                          className="size-4 accent-brand-600"
                        />
                        {choice.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              {question.type === 'fill_blank' && (
                <div className="space-y-2.5">
                  <div>
                    <label
                      htmlFor={`exercise-answer-${index}`}
                      className="mb-1 block text-[13px] font-medium text-slate-700"
                    >
                      Đáp án đúng
                    </label>
                    <input
                      id={`exercise-answer-${index}`}
                      type="text"
                      value={question.answer}
                      onChange={(event) =>
                        updateQuestion(index, {
                          ...question,
                          answer: event.target.value,
                        })
                      }
                      placeholder="Nhập đáp án chính xác..."
                      className={INPUT_CLASS}
                    />
                  </div>

                  {(question.accepted_answers ?? []).length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-slate-600">Đáp án chấp nhận khác</p>
                      {question.accepted_answers?.map((answer, answerIndex) => (
                        <div key={answerIndex} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={answer}
                            onChange={(event) => {
                              const next = [...(question.accepted_answers ?? [])];
                              next[answerIndex] = event.target.value;
                              updateQuestion(index, {
                                ...question,
                                accepted_answers: next,
                              });
                            }}
                            aria-label={`Đáp án chấp nhận ${answerIndex + 1}`}
                            placeholder="Đáp án đồng nghĩa..."
                            className={INPUT_CLASS}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateQuestion(index, {
                                ...question,
                                accepted_answers: (question.accepted_answers ?? []).filter(
                                  (_, idx) => idx !== answerIndex,
                                ),
                              })
                            }
                            aria-label={`Xóa đáp án chấp nhận ${answerIndex + 1}`}
                            className={cn(
                              ICON_BUTTON_CLASS,
                              'hover:bg-rose-50 hover:text-rose-600',
                            )}
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      updateQuestion(index, {
                        ...question,
                        accepted_answers: [...(question.accepted_answers ?? []), ''],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md px-1 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    Thêm đáp án chấp nhận
                  </button>
                </div>
              )}

              {question.type === 'arrange' && (
                <div>
                  <p className="mb-1.5 text-[13px] font-medium text-slate-700">
                    Thứ tự đúng của các bước
                  </p>
                  <div className="space-y-1.5">
                    {question.correct_order.map((step, stepIndex) => (
                      <div key={stepIndex} className="flex items-center gap-2">
                        <span className="w-5 shrink-0 text-center text-xs text-slate-400 tabular-nums">
                          {stepIndex + 1}
                        </span>
                        <input
                          type="text"
                          value={step}
                          onChange={(event) => {
                            const next = [...question.correct_order];
                            next[stepIndex] = event.target.value;
                            updateQuestion(index, {
                              ...question,
                              items: next,
                              correct_order: next,
                            });
                          }}
                          aria-label={`Bước ${stepIndex + 1}`}
                          placeholder={`Nội dung bước ${stepIndex + 1}...`}
                          className={INPUT_CLASS}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (stepIndex === 0) return;
                            const next = [...question.correct_order];
                            [next[stepIndex - 1], next[stepIndex]] = [
                              next[stepIndex],
                              next[stepIndex - 1],
                            ];
                            updateQuestion(index, {
                              ...question,
                              items: next,
                              correct_order: next,
                            });
                          }}
                          disabled={stepIndex === 0}
                          aria-label={`Di chuyển bước ${stepIndex + 1} lên`}
                          className={ICON_BUTTON_CLASS}
                        >
                          <ArrowUp className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (stepIndex === question.correct_order.length - 1) return;
                            const next = [...question.correct_order];
                            [next[stepIndex], next[stepIndex + 1]] = [
                              next[stepIndex + 1],
                              next[stepIndex],
                            ];
                            updateQuestion(index, {
                              ...question,
                              items: next,
                              correct_order: next,
                            });
                          }}
                          disabled={stepIndex === question.correct_order.length - 1}
                          aria-label={`Di chuyển bước ${stepIndex + 1} xuống`}
                          className={ICON_BUTTON_CLASS}
                        >
                          <ArrowDown className="size-3.5" />
                        </button>
                        {question.correct_order.length > 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateQuestion(index, {
                                ...question,
                                items: question.correct_order.filter((_, idx) => idx !== stepIndex),
                                correct_order: question.correct_order.filter(
                                  (_, idx) => idx !== stepIndex,
                                ),
                              })
                            }
                            aria-label={`Xóa bước ${stepIndex + 1}`}
                            className={cn(
                              ICON_BUTTON_CLASS,
                              'hover:bg-rose-50 hover:text-rose-600',
                            )}
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...question.correct_order, ''];
                      updateQuestion(index, { ...question, items: next, correct_order: next });
                    }}
                    className="mt-2 inline-flex items-center gap-1 rounded-md px-1 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    Thêm bước
                  </button>
                </div>
              )}

              {question.type === 'match' && (
                <div>
                  <p className="mb-1.5 text-[13px] font-medium text-slate-700">Các cặp nối đúng</p>
                  <div className="space-y-1.5">
                    {question.pairs.map((pair, pairIndex) => (
                      <div key={pairIndex} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={pair.left}
                          onChange={(event) => {
                            const next = question.pairs.map((item, idx) =>
                              idx === pairIndex ? { ...item, left: event.target.value } : item,
                            );
                            updateQuestion(index, { ...question, pairs: next });
                          }}
                          aria-label={`Vế trái ${pairIndex + 1}`}
                          placeholder="Vế trái..."
                          className={INPUT_CLASS}
                        />
                        <span className="shrink-0 text-xs text-slate-400">↔</span>
                        <input
                          type="text"
                          value={pair.right}
                          onChange={(event) => {
                            const next = question.pairs.map((item, idx) =>
                              idx === pairIndex ? { ...item, right: event.target.value } : item,
                            );
                            updateQuestion(index, { ...question, pairs: next });
                          }}
                          aria-label={`Vế phải ${pairIndex + 1}`}
                          placeholder="Vế phải..."
                          className={INPUT_CLASS}
                        />
                        {question.pairs.length > 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateQuestion(index, {
                                ...question,
                                pairs: question.pairs.filter((_, idx) => idx !== pairIndex),
                              })
                            }
                            aria-label={`Xóa cặp nối ${pairIndex + 1}`}
                            className={cn(
                              ICON_BUTTON_CLASS,
                              'hover:bg-rose-50 hover:text-rose-600',
                            )}
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateQuestion(index, {
                        ...question,
                        pairs: [...question.pairs, { left: '', right: '' }],
                      })
                    }
                    className="mt-2 inline-flex items-center gap-1 rounded-md px-1 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    Thêm cặp nối
                  </button>
                </div>
              )}
            </QuestionCard>
          ))}
        </div>
      )}
    </div>
  );
}
