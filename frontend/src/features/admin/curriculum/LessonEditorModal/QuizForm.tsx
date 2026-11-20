import React from 'react';
import type { QuizContent, QuizQuestion } from '../../api/adminCurriculum';
import { Plus, Trash2, CheckCircle2 } from 'lucide-react';

export interface QuizFormProps {
  value: QuizContent;
  onChange: (value: QuizContent) => void;
}

export const QuizForm: React.FC<QuizFormProps> = ({ value, onChange }) => {
  const questions = value.questions || [];

  const handleAddQuestion = () => {
    const newQuestion: QuizQuestion = {
      text: '',
      options: ['', ''],
      correct: 0,
      explanation: '',
    };
    onChange({
      questions: [...questions, newQuestion],
    });
  };

  const handleRemoveQuestion = (qIndex: number) => {
    if (questions.length <= 1) return;
    const nextQuestions = questions.filter((_, idx) => idx !== qIndex);
    onChange({ questions: nextQuestions });
  };

  const handleQuestionTextChange = (qIndex: number, text: string) => {
    const nextQuestions = [...questions];
    nextQuestions[qIndex] = {
      ...nextQuestions[qIndex],
      text,
    };
    onChange({ questions: nextQuestions });
  };

  const handleExplanationChange = (qIndex: number, explanation: string) => {
    const nextQuestions = [...questions];
    nextQuestions[qIndex] = {
      ...nextQuestions[qIndex],
      explanation,
    };
    onChange({ questions: nextQuestions });
  };

  const handleAddOption = (qIndex: number) => {
    const nextQuestions = [...questions];
    const currentQ = nextQuestions[qIndex];
    nextQuestions[qIndex] = {
      ...currentQ,
      options: [...currentQ.options, ''],
    };
    onChange({ questions: nextQuestions });
  };

  const handleRemoveOption = (qIndex: number, optIndex: number) => {
    const nextQuestions = [...questions];
    const currentQ = nextQuestions[qIndex];
    if (currentQ.options.length <= 2) return;

    const nextOptions = currentQ.options.filter((_, idx) => idx !== optIndex);
    let nextCorrect = currentQ.correct;
    if (nextCorrect === optIndex) {
      nextCorrect = 0;
    } else if (nextCorrect > optIndex) {
      nextCorrect = nextCorrect - 1;
    }

    nextQuestions[qIndex] = {
      ...currentQ,
      options: nextOptions,
      correct: nextCorrect,
    };
    onChange({ questions: nextQuestions });
  };

  const handleOptionTextChange = (qIndex: number, optIndex: number, optText: string) => {
    const nextQuestions = [...questions];
    const currentQ = nextQuestions[qIndex];
    const nextOptions = [...currentQ.options];
    nextOptions[optIndex] = optText;

    nextQuestions[qIndex] = {
      ...currentQ,
      options: nextOptions,
    };
    onChange({ questions: nextQuestions });
  };

  const handleSetCorrectOption = (qIndex: number, optIndex: number) => {
    const nextQuestions = [...questions];
    nextQuestions[qIndex] = {
      ...nextQuestions[qIndex],
      correct: optIndex, // MUST save as integer matching backend
    };
    onChange({ questions: nextQuestions });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-extrabold text-[#19345d]">Danh sách câu hỏi trắc nghiệm</h4>
          <p className="text-xs text-slate-500">
            Tạo các câu hỏi trắc nghiệm với ít nhất 2 đáp án lựa chọn và chọn đáp án đúng.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddQuestion}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl transition"
        >
          <Plus className="w-3.5 h-3.5" />
          Thêm câu hỏi
        </button>
      </div>

      {questions.map((q, qIndex) => (
        <div
          key={qIndex}
          className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-4"
        >
          {/* Question Header */}
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-800 bg-blue-100 px-2.5 py-1 rounded-lg">
              Câu hỏi #{qIndex + 1}
            </span>
            {questions.length > 1 && (
              <button
                type="button"
                onClick={() => handleRemoveQuestion(qIndex)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2 py-1 rounded-lg transition"
                title="Xóa câu hỏi này"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Xóa câu hỏi
              </button>
            )}
          </div>

          {/* Question Statement */}
          <div>
            <label
              htmlFor={`q-text-${qIndex}`}
              className="block text-xs font-bold text-slate-700 mb-1"
            >
              Nội dung câu hỏi <span className="text-rose-500">*</span>
            </label>
            <textarea
              id={`q-text-${qIndex}`}
              rows={2}
              required
              value={q.text}
              onChange={(e) => handleQuestionTextChange(qIndex, e.target.value)}
              placeholder="Nhập nội dung câu hỏi trắc nghiệm..."
              className="w-full p-3 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 bg-white transition"
            />
          </div>

          {/* Options */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">
              Các phương án lựa chọn (Chọn nút tròn để đặt đáp án đúng)
            </label>
            <div className="space-y-2">
              {q.options.map((opt, optIndex) => {
                const isCorrect = q.correct === optIndex;
                const optLetter = String.fromCharCode(65 + optIndex);
                return (
                  <div key={optIndex} className="flex items-center gap-2">
                    <label
                      className={`flex items-center justify-center w-8 h-8 rounded-lg cursor-pointer border transition shrink-0 ${
                        isCorrect
                          ? 'bg-emerald-500 text-white border-emerald-600 font-bold'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                      }`}
                      title={isCorrect ? 'Đáp án đúng' : 'Đánh dấu là đáp án đúng'}
                    >
                      <input
                        type="radio"
                        name={`question-${qIndex}-correct`}
                        checked={isCorrect}
                        onChange={() => handleSetCorrectOption(qIndex, optIndex)}
                        aria-label={`Đáp án đúng ${optLetter}`}
                        className="sr-only"
                      />
                      <span>{optLetter}</span>
                    </label>

                    <input
                      type="text"
                      value={opt}
                      onChange={(e) =>
                        handleOptionTextChange(qIndex, optIndex, e.target.value)
                      }
                      placeholder={`Nội dung phương án ${optLetter}...`}
                      className={`flex-1 h-9 px-3 text-sm rounded-xl border transition bg-white ${
                        isCorrect
                          ? 'border-emerald-400 focus:border-emerald-600'
                          : 'border-slate-200 focus:border-blue-600'
                      }`}
                    />

                    {isCorrect && (
                      <span className="text-emerald-600 text-xs font-bold flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                        Đúng
                      </span>
                    )}

                    {q.options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveOption(qIndex, optIndex)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition shrink-0"
                        title="Xóa phương án này"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => handleAddOption(qIndex)}
              className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-blue-700 py-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm phương án
            </button>
          </div>

          {/* Explanation */}
          <div>
            <label
              htmlFor={`q-exp-${qIndex}`}
              className="block text-xs font-bold text-slate-700 mb-1"
            >
              Giải thích đáp án (Hiển thị sau khi học viên nộp bài)
            </label>
            <input
              id={`q-exp-${qIndex}`}
              type="text"
              value={q.explanation || ''}
              onChange={(e) => handleExplanationChange(qIndex, e.target.value)}
              placeholder="VD: Phương án A đúng vì..."
              className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-600 transition"
            />
          </div>
        </div>
      ))}
    </div>
  );
};
