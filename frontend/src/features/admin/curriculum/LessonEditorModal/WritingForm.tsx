import React from 'react';
import type { WritingContent } from '../../api/adminCurriculum';

export interface WritingFormProps {
  value: WritingContent;
  onChange: (value: WritingContent) => void;
}

export const WritingForm: React.FC<WritingFormProps> = ({ value, onChange }) => {
  const prompt = value.prompt || '';
  const rubric = value.rubric || '';
  const sampleAnswer = value.sample_answer || '';
  const minWords = value.min_words ?? 50;

  const handleChange = (field: keyof WritingContent, val: any) => {
    onChange({
      ...value,
      [field]: val,
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-sm font-extrabold text-[#19345d]">Đề bài thực hành viết</h4>
        <p className="text-xs text-slate-500">
          Cung cấp đề bài thực hành tự luận, tiêu chí chấm điểm và bài mẫu để AI đánh giá bài làm
          học viên.
        </p>
      </div>

      <div>
        <label htmlFor="writing-prompt" className="block text-xs font-bold text-slate-700 mb-1">
          Đề bài thực hành (Prompt) <span className="text-rose-500">*</span>
        </label>
        <textarea
          id="writing-prompt"
          rows={4}
          required
          value={prompt}
          onChange={(e) => handleChange('prompt', e.target.value)}
          placeholder="VD: Hãy viết một email phản hồi khách hàng đang phàn nàn về sự cố đơn hàng trễ hẹn..."
          className="w-full p-3 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 bg-white transition"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="writing-min-words"
            className="block text-xs font-bold text-slate-700 mb-1"
          >
            Số từ tối thiểu yêu cầu
          </label>
          <input
            id="writing-min-words"
            type="number"
            min="10"
            max="2000"
            value={minWords}
            onChange={(e) => handleChange('min_words', parseInt(e.target.value, 10) || 50)}
            className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 bg-white transition"
          />
        </div>

        <div>
          <label htmlFor="writing-rubric" className="block text-xs font-bold text-slate-700 mb-1">
            Tiêu chí chấm điểm (Rubric gợi ý cho AI)
          </label>
          <textarea
            id="writing-rubric"
            rows={2}
            value={rubric}
            onChange={(e) => handleChange('rubric', e.target.value)}
            placeholder="VD: Thái độ lịch sự, nêu rõ giải pháp khắc phục, thời gian phản hồi..."
            className="w-full p-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 bg-white transition"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="writing-sample-answer"
          className="block text-xs font-bold text-slate-700 mb-1"
        >
          Bài viết mẫu tham khảo (Sample Answer)
        </label>
        <textarea
          id="writing-sample-answer"
          rows={4}
          value={sampleAnswer}
          onChange={(e) => handleChange('sample_answer', e.target.value)}
          placeholder="VD: Kính gửi Quý khách, chúng tôi chân thành xin lỗi về sự chậm trễ..."
          className="w-full p-3 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 bg-white transition"
        />
      </div>
    </div>
  );
};
