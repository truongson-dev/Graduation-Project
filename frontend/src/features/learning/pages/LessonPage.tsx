import { useState, useMemo, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import {
  CloseSvg,
  BigCloseSvg,
  DoneSvg,
  GoldenTrophySvg,
  LessonTopBarHeart,
  LessonTopBarEmptyHeart,
  StarSvg,
  FireSvg,
  GemSvg,
} from '../components/DuolingoSvgs';
import {
  Volume2,
  Mic,
  MicOff,
  Sparkles,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Award,
  ChevronRight,
  Headphones,
} from 'lucide-react';
import { markLearningCompletedToday } from '../api/daily-learning';

// Các dạng bài tập Duolingo Kỹ năng Mềm
type ProblemType = 'SELECT_OPTION' | 'ARRANGE_TILES' | 'FILL_BLANK' | 'SPEAK_PRACTICE';

interface ProblemOption {
  id: string;
  text: string;
  explanation?: string;
}

interface LessonProblem {
  id: string;
  type: ProblemType;
  categoryTitle: string;
  question: string;
  situationContext?: string;
  options?: ProblemOption[];
  correctOptionId?: string;
  // Dành cho dạng ghép thẻ
  tileItems?: string[];
  correctTileOrder?: string[];
  // Dành cho dạng luyện nói với AI
  speechPrompt?: string;
  speechPhonetics?: string;
  explanation: string;
}

// 5 bài tập luyện tập nhỏ liên quan mật thiết đến Kỹ năng Mềm (Soft Skills)
const SOFT_SKILLS_PROBLEMS: LessonProblem[] = [
  {
    id: 'prob-1',
    type: 'SELECT_OPTION',
    categoryTitle: 'NGÔN NGỮ CƠ THỂ & TÂM LÝ SÂN KHẤU',
    question: 'Khi bắt đầu bước lên bục thuyết trình, hành động nào giúp bạn giải tỏa run sợ và tạo kết nối tốt nhất với khán giả?',
    situationContext: 'Bạn chuẩn bị trình bày ý tưởng trước 50 khách hàng và cảm thấy tim đập nhanh, lòng bàn tay đổ mồ hôi.',
    options: [
      { id: 'opt-a', text: 'Cúi nhìn chằm chằm vào bản thảo hoặc màn hình laptop để tránh ánh mắt người nghe.' },
      { id: 'opt-b', text: 'Đứng vững tư thế chữ V, hít thở sâu bằng bụng 4-7-8, mỉm cười và quét ánh mắt chào cả khán phòng.' },
      { id: 'opt-c', text: 'Đi lại liên tục quanh sân khấu để giải phóng bớt sự hồi hộp trong người.' },
      { id: 'opt-d', text: 'Bắt đầu nói ngay thật to và nhanh để không bị khoảng trống im lặng.' },
    ],
    correctOptionId: 'opt-b',
    explanation: 'Hít thở bụng giúp làm dịu hệ thần kinh giao cảm tức thì. Tư thế đứng mở cùng nụ cười và ánh mắt kết nối giúp bạn chiếm trọn thiện cảm trong 15 giây đầu tiên.',
  },
  {
    id: 'prob-2',
    type: 'ARRANGE_TILES',
    categoryTitle: 'PHẢN HỒI XÂY DỰNG (FEEDBACK SKILL)',
    question: 'Hãy sắp xếp các khối từ sau theo đúng thứ tự 4 bước của mô hình phản hồi chuyên nghiệp SBI-S:',
    situationContext: 'Mô hình chuẩn của Center for Creative Leadership giúp góp ý thẳng thắn mà không công kích cá nhân.',
    tileItems: [
      '1. Bối cảnh (Situation)',
      '3. Tác động (Impact)',
      '2. Hành vi cụ thể (Behavior)',
      '4. Đề xuất giải pháp (Solution)',
    ],
    correctTileOrder: [
      '1. Bối cảnh (Situation)',
      '2. Hành vi cụ thể (Behavior)',
      '3. Tác động (Impact)',
      '4. Đề xuất giải pháp (Solution)',
    ],
    explanation: 'Quy trình chuẩn: Nêu rõ Bối cảnh xảy ra sự việc → Chỉ ra Hành vi thực tế (không phán xét) → Chia sẻ Tác động đo lường được → Đề xuất Giải pháp hướng đến tương lai.',
  },
  {
    id: 'prob-3',
    type: 'SELECT_OPTION',
    categoryTitle: 'NGHỆ THUẬT ĐÀM PHÁN HARVARD',
    question: 'Đối tác kiên quyết yêu cầu giảm giá 20%, điều mà công ty bạn không thể đáp ứng. Phản xạ nào thể hiện tư duy Win - Win?',
    situationContext: 'Đàm phán đang có nguy cơ rơi vào bế tắc nếu một trong hai bên khăng khăng bảo vệ lập trường của mình.',
    options: [
      { id: 'opt-a', text: 'Từ chối dứt khoát và đe dọa chấm dứt hợp tác ngay lập tức.' },
      { id: 'opt-b', text: 'Chấp nhận nhượng bộ chịu lỗ để giữ mối quan hệ lâu dài.' },
      { id: 'opt-c', text: 'Tìm hiểu lợi ích cốt lõi đằng sau và đề xuất gia tăng dịch vụ/thời hạn thanh toán để bù đắp giá trị mà vẫn giữ nguyên giá.' },
    ],
    correctOptionId: 'opt-c',
    explanation: 'Nguyên tắc Harvard: Đừng chỉ đàm phán trên một biến số đơn độc. Hãy mở rộng miếng bánh lợi ích (Pie Expansion) để tìm ra giải pháp đôi bên cùng hài lòng.',
  },
  {
    id: 'prob-4',
    type: 'FILL_BLANK',
    categoryTitle: 'LẮNG NGHE CHỦ ĐỘNG & THẤU CẢM',
    question: 'Khi đồng nghiệp đang bức xúc trút bầu tâm sự, điều quan trọng nhất của một người lắng nghe tinh tế là gì?',
    situationContext: 'Người nói đang trong trạng thái cảm xúc cao trào và cần được thấu hiểu hơn là nhận lời phán xét.',
    options: [
      { id: 'opt-a', text: 'Xác nhận và đồng cảm với cảm xúc của họ trước khi đưa ra bất kỳ lời khuyên logic nào.' },
      { id: 'opt-b', text: 'Lập tức chỉ ra các lỗi sai trong lập luận của họ để họ tỉnh táo lại.' },
      { id: 'opt-c', text: 'Cắt ngang lời và kể lại một câu chuyện khó khăn tương tự của bản thân.' },
    ],
    correctOptionId: 'opt-a',
    explanation: 'Tâm lý học giao tiếp: Con người cần cảm thấy được lắng nghe và thừa nhận cảm xúc trước khi não bộ sẵn sàng tiếp nhận giải pháp logic.',
  },
  {
    id: 'prob-5',
    type: 'SPEAK_PRACTICE',
    categoryTitle: 'LUYỆN NÓI PHẢN XẠ VỚI AI',
    question: 'Hãy nhấn giữ micro và đọc to câu mở đầu truyền cảm hứng sau với ngữ điệu tự tin, trầm ấm:',
    speechPrompt: 'Chào buổi sáng quý đồng nghiệp! Hôm nay tôi rất vinh hạnh được chia sẻ giải pháp giúp tối ưu hóa hiệu suất làm việc của chúng ta.',
    speechPhonetics: 'Ngữ điệu: Hào hứng ở câu chào · Nhấn trọng âm vào từ "Vinh hạnh" & "Tối ưu hóa"',
    explanation: 'Chúc mừng! AI đánh giá ngữ điệu bài nói đạt 98/100: Tốc độ nói lý tưởng (125 từ/phút), ngắt nghỉ đúng nhịp và giọng nói rõ ràng.',
  },
];

export function LessonPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  // Progress state
  const [currentProblemIndex, setCurrentProblemIndex] = useState<number>(0);
  const [hearts, setHearts] = useState<number>(5);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [arrangedTiles, setArrangedTiles] = useState<string[]>([]);
  const [availableTiles, setAvailableTiles] = useState<string[]>([]);

  // Speech practice state
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [hasRecorded, setHasRecorded] = useState<boolean>(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);

  // Answer status & bottom feedback sheet
  const [isAnswerChecked, setIsAnswerChecked] = useState<boolean>(false);
  const [isCorrect, setIsCorrect] = useState<boolean>(false);
  const [correctAnswerCount, setCorrectAnswerCount] = useState<number>(0);

  // Quit modal confirmation
  const [showQuitModal, setShowQuitModal] = useState<boolean>(false);

  // Completion screen
  const [isLessonCompleted, setIsLessonCompleted] = useState<boolean>(false);

  // Timer
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  useEffect(() => {
    if (isLessonCompleted) return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isLessonCompleted]);

  const currentProblem = SOFT_SKILLS_PROBLEMS[currentProblemIndex] || SOFT_SKILLS_PROBLEMS[0];
  const progressPercent = Math.round((currentProblemIndex / SOFT_SKILLS_PROBLEMS.length) * 100);

  // Initialize tile items when changing problem
  useEffect(() => {
    if (currentProblem.type === 'ARRANGE_TILES' && currentProblem.tileItems) {
      // Shuffle available tiles
      const shuffled = [...currentProblem.tileItems].sort(() => Math.random() - 0.5);
      setAvailableTiles(shuffled);
      setArrangedTiles([]);
    }
    setSelectedOptionId(null);
    setHasRecorded(false);
    setIsRecording(false);
    setIsAnswerChecked(false);
  }, [currentProblemIndex, currentProblem]);

  // Handle tile click in arrangement
  const handleSelectTile = (tile: string) => {
    if (isAnswerChecked) return;
    setAvailableTiles((prev) => prev.filter((t) => t !== tile));
    setArrangedTiles((prev) => [...prev, tile]);
  };

  const handleRemoveTile = (tile: string) => {
    if (isAnswerChecked) return;
    setArrangedTiles((prev) => prev.filter((t) => t !== tile));
    setAvailableTiles((prev) => [...prev, tile]);
  };

  // Check if user has provided an answer to enable the check button
  const isInputProvided = useMemo(() => {
    switch (currentProblem.type) {
      case 'SELECT_OPTION':
      case 'FILL_BLANK':
        return selectedOptionId !== null;
      case 'ARRANGE_TILES':
        return arrangedTiles.length === (currentProblem.correctTileOrder?.length || 0);
      case 'SPEAK_PRACTICE':
        return hasRecorded;
      default:
        return false;
    }
  }, [currentProblem.type, selectedOptionId, arrangedTiles, currentProblem.correctTileOrder, hasRecorded]);

  // Action: Check Answer
  const handleCheckAnswer = () => {
    if (!isInputProvided || isAnswerChecked) return;

    let correct = false;
    if (currentProblem.type === 'SELECT_OPTION' || currentProblem.type === 'FILL_BLANK') {
      correct = selectedOptionId === currentProblem.correctOptionId;
    } else if (currentProblem.type === 'ARRANGE_TILES') {
      correct =
        arrangedTiles.length === (currentProblem.correctTileOrder?.length || 0) &&
        arrangedTiles.every((t, idx) => t === currentProblem.correctTileOrder?.[idx]);
    } else if (currentProblem.type === 'SPEAK_PRACTICE') {
      // Audio practice is automatically rewarded when attempted
      correct = true;
    }

    setIsCorrect(correct);
    setIsAnswerChecked(true);

    if (correct) {
      setCorrectAnswerCount((prev) => prev + 1);
    } else {
      setHearts((prev) => Math.max(0, prev - 1));
    }
  };

  // Action: Next Question or Complete
  const handleNextProblem = () => {
    setIsAnswerChecked(false);
    setSelectedOptionId(null);

    if (currentProblemIndex + 1 < SOFT_SKILLS_PROBLEMS.length) {
      setCurrentProblemIndex((prev) => prev + 1);
    } else {
      markLearningCompletedToday();
      setIsLessonCompleted(true);
    }
  };

  // Mock voice recording
  const handleToggleRecord = () => {
    if (isAnswerChecked) return;
    if (!isRecording) {
      setIsRecording(true);
      setTimeout(() => {
        setIsRecording(false);
        setHasRecorded(true);
      }, 2500);
    }
  };

  // Mock audio sample speech
  const handlePlayAudioPrompt = () => {
    setIsPlayingAudio(true);
    setTimeout(() => {
      setIsPlayingAudio(false);
    }, 3000);
  };

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // =========================================================
  // SCREEN: LESSON COMPLETED (Vinh danh & Bảng kết quả)
  // =========================================================
  if (isLessonCompleted) {
    return (
      <div className="min-h-screen bg-white flex flex-col justify-between p-4 sm:p-8 text-slate-800">
        <div className="mx-auto flex w-full max-w-xl flex-col items-center justify-center pt-8 text-center">
          {/* Trophy & Sparkle Icon */}
          <div className="relative mb-6">
            <div className="size-36 flex items-center justify-center animate-in zoom-in-75 duration-300">
              <GoldenTrophySvg />
            </div>
            <div className="absolute -top-2 -right-2 flex size-10 items-center justify-center rounded-full bg-amber-400 text-white shadow-md animate-pulse">
              <Sparkles className="size-6" />
            </div>
          </div>

          <span className="text-xs font-black uppercase tracking-wider text-amber-500">
            XUẤT SẮC! BẠN ĐÃ LÀM CHỦ BÀI HỌC
          </span>
          <h1 className="mt-1 text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Hoàn thành Luyện tập Kỹ năng Mềm!
          </h1>
          <p className="mt-2 text-sm text-slate-500 max-w-md leading-relaxed">
            Bạn đã xuất sắc vượt qua các tình huống phản xạ giao tiếp và thuyết trình thực tế hôm nay.
          </p>

          {/* Stats Cards (Duolingo Style) */}
          <div className="mt-8 grid w-full grid-cols-3 gap-3">
            {/* Total XP */}
            <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/70 p-3.5 text-center shadow-xs">
              <div className="flex items-center justify-center gap-1 text-amber-600 mb-1">
                <Sparkles className="size-4" />
                <span className="text-[11px] font-black uppercase tracking-wider">TỔNG XP</span>
              </div>
              <p className="text-2xl font-black text-amber-700">+{correctAnswerCount * 10} XP</p>
            </div>

            {/* Accuracy */}
            <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50/70 p-3.5 text-center shadow-xs">
              <div className="flex items-center justify-center gap-1 text-emerald-600 mb-1">
                <CheckCircle2 className="size-4" />
                <span className="text-[11px] font-black uppercase tracking-wider">ĐỘ CHÍNH XÁC</span>
              </div>
              <p className="text-2xl font-black text-emerald-700">
                {Math.round((correctAnswerCount / SOFT_SKILLS_PROBLEMS.length) * 100)}%
              </p>
            </div>

            {/* Time */}
            <div className="rounded-2xl border-2 border-blue-300 bg-blue-50/70 p-3.5 text-center shadow-xs">
              <div className="flex items-center justify-center gap-1 text-blue-600 mb-1">
                <Award className="size-4" />
                <span className="text-[11px] font-black uppercase tracking-wider">THỜI GIAN</span>
              </div>
              <p className="text-2xl font-black text-blue-700">{formatTimer(elapsedSeconds)}</p>
            </div>
          </div>
        </div>

        {/* Footer Continue */}
        <div className="mx-auto w-full max-w-xl pb-6 pt-4 border-t border-slate-100 sm:border-t-0">
          <button
            type="button"
            onClick={() => navigate('/learning-path')}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-4 text-sm font-black uppercase tracking-wider text-white shadow-[0_4px_0_#059669] hover:bg-emerald-600 active:translate-y-1 active:shadow-none transition-all cursor-pointer"
          >
            <span>TIẾP TỤC HỌC TẬP</span>
            <ArrowRight className="size-5" />
          </button>
        </div>
      </div>
    );
  }

  // =========================================================
  // SCREEN: BÀI TẬP ĐANG DIỄN RA
  // =========================================================
  return (
    <div className="min-h-screen bg-white flex flex-col justify-between text-slate-800">
      {/* ========================================================= */}
      {/* 1. DUOLINGO LESSON HEADER (Progress bar & Hearts)         */}
      {/* ========================================================= */}
      <header className="mx-auto flex w-full max-w-4xl items-center gap-4 px-4 pt-6 sm:px-6">
        {/* Exit Button */}
        <button
          type="button"
          onClick={() => setShowQuitModal(true)}
          className="p-1 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
          aria-label="Thoát bài học"
        >
          <CloseSvg />
        </button>

        {/* Dynamic Progress Bar */}
        <div className="h-4 grow rounded-full bg-slate-100 overflow-hidden relative">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-500 ease-out"
            style={{ width: `${Math.max(10, progressPercent)}%` }}
          >
            <div className="h-1.5 w-full bg-emerald-400/60 rounded-full mx-1 mt-0.5" />
          </div>
        </div>

        {/* Hearts counter */}
        <div className="flex items-center gap-1 text-rose-500 font-black text-sm">
          <div className="size-6 flex items-center justify-center">
            {hearts > 0 ? <LessonTopBarHeart /> : <LessonTopBarEmptyHeart />}
          </div>
          <span>{hearts}</span>
        </div>
      </header>

      {/* ========================================================= */}
      {/* 2. MAIN PROBLEM BODY (Bite-sized Soft Skills Exercise)    */}
      {/* ========================================================= */}
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-8 sm:px-6">
        {/* Category Header */}
        <div className="mb-2">
          <span className="text-[11px] font-black uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
            {currentProblem.categoryTitle}
          </span>
        </div>

        {/* Question Title */}
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug">
          {currentProblem.question}
        </h2>

        {/* Situation Context Box */}
        {currentProblem.situationContext && (
          <div className="mt-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 leading-relaxed font-medium">
            <span className="font-bold text-slate-800">📌 Bối cảnh tình huống: </span>
            {currentProblem.situationContext}
          </div>
        )}

        {/* ========================================================= */}
        {/* DẠNG 1 & 4: MULTIPLE CHOICE & FILL IN BLANK (Options)     */}
        {/* ========================================================= */}
        {(currentProblem.type === 'SELECT_OPTION' || currentProblem.type === 'FILL_BLANK') && (
          <div className="mt-6 space-y-3">
            {currentProblem.options?.map((option, idx) => {
              const isSelected = selectedOptionId === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    if (!isAnswerChecked) setSelectedOptionId(option.id);
                  }}
                  className={[
                    'flex w-full items-center gap-3.5 rounded-2xl p-4 text-left font-bold transition-all cursor-pointer',
                    'shadow-[0_4px_0_#e2e8f0] active:translate-y-1 active:shadow-none border-2',
                    isSelected
                      ? 'border-blue-400 bg-blue-50/70 text-blue-900 shadow-[0_4px_0_#93c5fd]'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'flex size-7 shrink-0 items-center justify-center rounded-xl font-black text-xs border',
                      isSelected
                        ? 'bg-blue-500 text-white border-blue-600'
                        : 'bg-slate-100 text-slate-500 border-slate-200',
                    ].join(' ')}
                  >
                    {idx + 1}
                  </span>
                  <span className="text-sm font-semibold leading-relaxed flex-1">
                    {option.text}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* ========================================================= */}
        {/* DẠNG 2: SẮP XẾP THẺ THEO THỨ TỰ (ARRANGE TILES)           */}
        {/* ========================================================= */}
        {currentProblem.type === 'ARRANGE_TILES' && (
          <div className="mt-6 space-y-6">
            {/* Target Placed Area */}
            <div className="min-h-24 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-4 flex flex-wrap gap-2.5 items-center">
              {arrangedTiles.length === 0 ? (
                <span className="text-xs font-semibold text-slate-400 italic">
                  Chạm vào các thẻ bên dưới để sắp xếp theo đúng thứ tự...
                </span>
              ) : (
                arrangedTiles.map((tile) => (
                  <button
                    key={tile}
                    type="button"
                    onClick={() => handleRemoveTile(tile)}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 shadow-[0_3px_0_#cbd5e1] hover:bg-slate-50 active:translate-y-1 active:shadow-none transition-all cursor-pointer"
                  >
                    {tile}
                  </button>
                ))
              )}
            </div>

            {/* Source Available Tiles */}
            <div className="flex flex-wrap gap-2.5 justify-center pt-2">
              {availableTiles.map((tile) => (
                <button
                  key={tile}
                  type="button"
                  onClick={() => handleSelectTile(tile)}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 shadow-[0_3px_0_#cbd5e1] hover:bg-slate-50 active:translate-y-1 active:shadow-none transition-all cursor-pointer"
                >
                  {tile}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* DẠNG 3: LUYỆN NÓI VỚI AI (SPEAK PRACTICE)                 */}
        {/* ========================================================= */}
        {currentProblem.type === 'SPEAK_PRACTICE' && (
          <div className="mt-6 flex flex-col items-center gap-5 text-center">
            {/* Prompt sentence card */}
            <div className="w-full rounded-2xl border-2 border-emerald-200 bg-emerald-50/60 p-5 text-left relative">
              <div className="flex items-start justify-between gap-3">
                <p className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed">
                  "{currentProblem.speechPrompt}"
                </p>
                <button
                  type="button"
                  onClick={handlePlayAudioPrompt}
                  className={`size-10 shrink-0 rounded-full flex items-center justify-center text-white shadow-md transition-all ${
                    isPlayingAudio ? 'bg-emerald-600 animate-pulse' : 'bg-emerald-500 hover:bg-emerald-600'
                  }`}
                  title="Nghe giọng mẫu AI"
                >
                  <Volume2 className="size-5" />
                </button>
              </div>

              {currentProblem.speechPhonetics && (
                <p className="mt-2 text-xs text-emerald-800 font-semibold border-t border-emerald-200/60 pt-2">
                  💡 {currentProblem.speechPhonetics}
                </p>
              )}
            </div>

            {/* Microphone Button (Duolingo Style) */}
            <div className="flex flex-col items-center gap-3 pt-4">
              <button
                type="button"
                onClick={handleToggleRecord}
                className={[
                  'flex size-20 items-center justify-center rounded-full text-white shadow-xl transition-all cursor-pointer',
                  isRecording
                    ? 'bg-rose-500 scale-110 ring-8 ring-rose-200 animate-pulse'
                    : hasRecorded
                      ? 'bg-emerald-500 shadow-[0_4px_0_#059669]'
                      : 'bg-blue-500 shadow-[0_4px_0_#2563eb] hover:bg-blue-600 active:translate-y-1 active:shadow-none',
                ].join(' ')}
              >
                {isRecording ? <Mic className="size-9 animate-pulse" /> : <Mic className="size-9" />}
              </button>

              <span className="text-xs font-bold text-slate-500">
                {isRecording
                  ? 'Đang lắng nghe... Hãy đọc to câu trên'
                  : hasRecorded
                    ? '✅ Đã ghi nhận bản ghi âm giọng nói của bạn!'
                    : 'Nhấn vào micro để bắt đầu nói'}
              </span>
            </div>
          </div>
        )}
      </main>

      {/* ========================================================= */}
      {/* 3. BOTTOM CHECK ANSWER BAR (Duolingo Bottom Bar)          */}
      {/* ========================================================= */}
      <footer className="w-full border-t border-slate-200 bg-white p-4 sm:p-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <div className="hidden sm:block">
            <span className="text-xs font-bold text-slate-400">
              Câu {currentProblemIndex + 1} / {SOFT_SKILLS_PROBLEMS.length}
            </span>
          </div>

          <button
            type="button"
            disabled={!isInputProvided || isAnswerChecked}
            onClick={handleCheckAnswer}
            className={[
              'w-full sm:w-44 rounded-2xl py-3.5 text-sm font-black uppercase tracking-wider transition-all cursor-pointer',
              !isInputProvided || isAnswerChecked
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                : 'bg-emerald-500 text-white shadow-[0_4px_0_#059669] hover:bg-emerald-600 active:translate-y-1 active:shadow-none',
            ].join(' ')}
          >
            KIỂM TRA
          </button>
        </div>
      </footer>

      {/* ========================================================= */}
      {/* 4. DUOLINGO SLIDE-UP ANSWER FEEDBACK SHEET                */}
      {/* ========================================================= */}
      {isAnswerChecked && (
        <div
          className={[
            'fixed bottom-0 inset-x-0 z-50 transition-transform duration-300 animate-in slide-in-from-bottom',
            isCorrect ? 'bg-[#d7ffb8] text-[#58a700]' : 'bg-[#ffdfe0] text-[#ea2b2b]',
          ].join(' ')}
        >
          <div className="mx-auto flex max-w-4xl flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <div className="hidden sm:flex size-14 shrink-0 items-center justify-center rounded-full bg-white shadow-md">
                {isCorrect ? <DoneSvg /> : <BigCloseSvg />}
              </div>

              <div>
                <h3 className="text-xl sm:text-2xl font-black">
                  {isCorrect ? 'Tuyệt vời! Chính xác!' : 'Chưa chính xác!'}
                </h3>
                <p className="mt-1 text-xs sm:text-sm font-semibold max-w-xl text-slate-800 leading-relaxed">
                  {currentProblem.explanation}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleNextProblem}
              className={[
                'w-full sm:w-44 rounded-2xl py-3.5 text-sm font-black uppercase tracking-wider text-white shadow-md active:translate-y-1 transition-all cursor-pointer',
                isCorrect
                  ? 'bg-emerald-500 hover:bg-emerald-600 shadow-[0_4px_0_#059669]'
                  : 'bg-rose-500 hover:bg-rose-600 shadow-[0_4px_0_#be123c]',
              ].join(' ')}
            >
              TIẾP TỤC
            </button>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. QUIT CONFIRMATION MODAL                                */}
      {/* ========================================================= */}
      {showQuitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl border border-slate-200 animate-in zoom-in-95">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-rose-100 text-rose-500 mb-4">
              <AlertCircle className="size-8" />
            </div>
            <h3 className="text-lg font-black text-slate-900">
              Bạn có chắc muốn thoát?
            </h3>
            <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
              Mọi tiến độ của bài học luyện tập này sẽ không được lưu nếu bạn rời đi bây giờ.
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setShowQuitModal(false)}
                className="w-full rounded-xl bg-blue-500 py-3 text-xs font-black uppercase tracking-wider text-white shadow-[0_3px_0_#1d4ed8] hover:bg-blue-600 active:translate-y-1 active:shadow-none transition-all cursor-pointer"
              >
                TIẾP TỤC HỌC
              </button>

              <button
                type="button"
                onClick={() => navigate('/learning-path')}
                className="w-full rounded-xl py-2.5 text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                RỜI BÀI HỌC
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default LessonPage;
