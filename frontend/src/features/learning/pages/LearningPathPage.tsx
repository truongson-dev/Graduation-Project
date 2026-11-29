import { useState, useEffect, useRef, Fragment, useCallback } from 'react';
import { Link, useNavigate } from 'react-router';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';
export { COURSES_DATA, RibbonBrandMark, type CourseItem } from '../data/coursesData';
import {
  ActiveBookSvg,
  LockedBookSvg,
  CheckmarkSvg,
  LockedDumbbellSvg,
  FastForwardSvg,
  GoldenBookSvg,
  GoldenDumbbellSvg,
  GoldenTreasureSvg,
  GoldenTrophySvg,
  GuidebookSvg,
  LessonCompletionSvg0,
  LessonCompletionSvg2,
  LessonCompletionSvg3,
  LockSvg,
  StarSvg,
  LockedTreasureSvg,
  LockedTrophySvg,
  UpArrowSvg,
  ActiveTreasureSvg,
  ActiveTrophySvg,
  ActiveDumbbellSvg,
  PracticeExerciseSvg,
  EmptyFireSvg,
  LingotsTreasureChestSvg,
  BronzeLeagueSvg,
  AppleSvg,
  ChevronLeftSvg,
  ChevronRightSvg,
} from '../components/DuolingoSvgs';
import {
  Sparkles,
  Trophy,
  Flame,
  Volume2,
  Calendar as CalendarIcon,
  CheckCircle2,
  X,
  BookOpen,
  ArrowRight,
  HelpCircle,
  Award,
} from 'lucide-react';

// Tile Status & Data Types
export type TileStatus = 'LOCKED' | 'ACTIVE' | 'COMPLETE';

export type TileType = 'star' | 'book' | 'dumbbell' | 'fast-forward' | 'treasure' | 'trophy';

export interface SoftSkillTile {
  type: TileType;
  title: string;
  description: string;
  xp: number;
}

export interface SoftSkillUnit {
  unitNumber: number;
  title: string;
  description: string;
  backgroundColor: string; // Tailwind class e.g. bg-[#58cc02]
  borderColor: string;     // border-[#46a302]
  textColor: string;       // text-[#58cc02]
  guidebookSummary: string;
  tiles: SoftSkillTile[];
}

// 4 Chặng Lộ trình Kỹ năng Mềm Duolingo chuẩn thực chiến
export const SOFT_SKILL_UNITS: SoftSkillUnit[] = [
  {
    unitNumber: 1,
    title: 'Chặng 1: Nền tảng Thuyết trình & Giải phóng Ngôn ngữ Cơ thể',
    description: 'Vượt qua nỗi sợ sân khấu, kiểm soát ánh mắt, giọng nói và tạo ấn tượng 30 giây đầu tiên.',
    backgroundColor: 'bg-[#58cc02]',
    borderColor: 'border-[#46a302]',
    textColor: 'text-[#58cc02]',
    guidebookSummary: 'Nguyên tắc 7-38-55 của Albert Mehrabian: 55% thông điệp đến từ ngôn ngữ cơ thể, 38% từ ngữ điệu, chỉ 7% từ nội dung chữ viết. Hãy luyện tập ánh mắt quét hình chữ Z và mở vai tự tin.',
    tiles: [
      {
        type: 'star',
        title: 'Khai phá sự tự tin & Vượt qua nỗi sợ đám đông',
        description: 'Nhận diện nguyên nhân tâm lý gây run sợ và kỹ thuật thở bụng 4-7-8 để lấy lại bình tĩnh tức thì.',
        xp: 10,
      },
      {
        type: 'book',
        title: 'Công thức mở bài 30 giây ấn tượng',
        description: '3 cách mở đầu bài thuyết trình thu hút trọn vẹn sự chú ý: Câu hỏi khiêu gợi, Con số giật mình, hoặc Câu chuyện ngắn.',
        xp: 10,
      },
      {
        type: 'star',
        title: 'Làm chủ Ngôn ngữ cơ thể & Ánh mắt (Eye Contact)',
        description: 'Tư thế đứng chữ V vững chãi, chuyển động tay tự nhiên và kỹ thuật kết nối ánh mắt với từng khán giả.',
        xp: 10,
      },
      {
        type: 'treasure',
        title: 'Rương kho báu kỹ năng',
        description: 'Chúc mừng bạn đã hoàn thành nửa chặng 1! Mở rương nhận 20 Đá quý và Huy hiệu Diễn Giả Triển Vọng.',
        xp: 20,
      },
      {
        type: 'dumbbell',
        title: 'Luyện tập phát âm & Điều tiết nhịp độ nói',
        description: 'Thực hành các bài tập uốn lưỡi, phát âm tròn vành rõ chữ và nhấn nhá trọng âm câu theo chuẩn quốc tế.',
        xp: 15,
      },
      {
        type: 'book',
        title: 'Nghệ thuật Kể chuyện (Storytelling) lôi cuốn',
        description: 'Mô hình đường cong cảm xúc (Freytag Pyramid) biến những con số khô khan thành câu chuyện chạm đến trái tim.',
        xp: 10,
      },
      {
        type: 'trophy',
        title: 'Thử thách Thuyết trình 3 phút với AI',
        description: 'Kiểm tra tổng kết Chặng 1: Ghi hình bài thuyết trình 3 phút, nhận chấm điểm AI về độ trôi chảy và biểu cảm.',
        xp: 25,
      },
    ],
  },
  {
    unitNumber: 2,
    title: 'Chặng 2: Giao tiếp Tinh tế & Đàm phán Thuyết phục',
    description: 'Thấu hiểu tâm lý đối phương, nghệ thuật đặt câu hỏi và đàm phán đôi bên cùng có lợi (Win-Win).',
    backgroundColor: 'bg-[#ce82ff]',
    borderColor: 'border-[#a568cc]',
    textColor: 'text-[#ce82ff]',
    guidebookSummary: 'Đàm phán không phải là trận chiến thắng - thua. Hãy tập trung vào lợi ích cốt lõi (Interests) thay vì lập trường cứng nhắc (Positions), luôn chuẩn bị phương án thay thế tốt nhất (BATNA).',
    tiles: [
      {
        type: 'fast-forward',
        title: 'Kiểm tra năng lực vượt cấp Chặng 2',
        description: 'Bạn đã có kinh nghiệm đàm phán? Vượt qua bài test 5 tình huống thực tế để mở khóa ngay toàn bộ chặng 2.',
        xp: 30,
      },
      {
        type: 'dumbbell',
        title: 'Thực hành Lắng nghe tích cực (Active Listening)',
        description: 'Rèn luyện kỹ năng nghe không phán xét, nắm bắt ý ngầm và kỹ thuật nhắc lại (Paraphrasing) tạo sự tin cậy.',
        xp: 15,
      },
      {
        type: 'book',
        title: 'Tâm lý học hành vi: Thấu hiểu 4 nhóm tính cách DISC',
        description: 'Nhận biết nhanh đối phương thuộc nhóm Thống trị (D), Ảnh hưởng (I), Kiên định (S) hay Tuân thủ (C) để ứng xử phù hợp.',
        xp: 10,
      },
      {
        type: 'treasure',
        title: 'Rương kho báu kỹ năng',
        description: 'Mở khóa Rương đàm phán nhận 20 Đá quý và Danh hiệu Bậc Thầy Giao Tiếp.',
        xp: 20,
      },
      {
        type: 'star',
        title: 'Nghệ thuật Đặt câu hỏi mở (Open-ended Questions)',
        description: 'Thay vì hỏi câu Có/Không khiến cuộc trò chuyện bế tắc, học cách dùng câu hỏi 5W1H để khơi gợi thông tin sâu.',
        xp: 10,
      },
      {
        type: 'book',
        title: 'Kỹ thuật Xử lý lời từ chối và phản biện khéo léo',
        description: 'Mô hình 4 bước xử lý phản bác: Lắng nghe - Đồng cảm - Đặt câu hỏi cô lập vấn đề - Đưa ra giải pháp thuyết phục.',
        xp: 10,
      },
      {
        type: 'star',
        title: 'Nguyên tắc Đàm phán Harvard: Cùng thắng (Win - Win)',
        description: 'Cách mở rộng miếng bánh lợi ích (Pie Expansion) để cả hai bên đều hài lòng và duy trì mối quan hệ đối tác bền vững.',
        xp: 15,
      },
      {
        type: 'trophy',
        title: 'Thử thách Đàm phán mô phỏng với AI Coach',
        description: 'Tổng kết Chặng 2: Tham gia phiên đàm phán hợp đồng giả lập, tương tác với trợ lý AI và nhận phân tích chiến thuật.',
        xp: 30,
      },
    ],
  },
  {
    unitNumber: 3,
    title: 'Chặng 3: Tư duy Phản biện & Quản lý Cảm xúc (EQ)',
    description: 'Nhận diện các bẫy tư duy, giữ vững bình tĩnh dưới áp lực và giải quyết xung đột nhóm xây dựng.',
    backgroundColor: 'bg-[#00cd9c]',
    borderColor: 'border-[#00a47d]',
    textColor: 'text-[#00cd9c]',
    guidebookSummary: 'Trí tuệ cảm xúc (EQ) chiếm 80% thành công trong sự nghiệp. Khả năng tự nhận thức cảm xúc (Self-awareness) và tự điều chỉnh (Self-regulation) là chìa khóa để đưa ra quyết định sáng suốt.',
    tiles: [
      {
        type: 'star',
        title: 'Nhận diện 10 Ngụy biện phổ biến & Thiên kiến nhận thức',
        description: 'Tránh rơi vào bẫy ngụy biện công kích cá nhân (Ad Hominem), ngụy biện rơm rác và thiên kiến xác nhận (Confirmation Bias).',
        xp: 10,
      },
      {
        type: 'book',
        title: 'Mô hình 5 Whys và Tư duy từ Nguyên lý gốc (First Principles)',
        description: 'Phương pháp đào sâu gốc rễ của Elon Musk và Toyota để tìm ra bản chất cốt lõi thay vì chỉ chữa cháy triệu chứng.',
        xp: 10,
      },
      {
        type: 'star',
        title: 'Làm chủ Cảm xúc & Quản trị Stress công việc',
        description: 'Kỹ thuật tạm dừng 6 giây để não lý trí can thiệp trước khi phản ứng bốc đồng lúc tức giận hay quá tải.',
        xp: 10,
      },
      {
        type: 'treasure',
        title: 'Rương kho báu kỹ năng',
        description: 'Nhận phần thưởng 20 Đá quý và Huy chương Tư Duy Sắc Bén.',
        xp: 20,
      },
      {
        type: 'dumbbell',
        title: 'Luyện tập Phản hồi mang tính xây dựng (Constructive Feedback)',
        description: 'Phương pháp Bánh kẹp (Sandwich) và mô hình SBI (Situation - Behavior - Impact) giúp góp ý thẳng thắn mà không làm tổn thương.',
        xp: 15,
      },
      {
        type: 'trophy',
        title: 'Bài tập tình huống: Giải quyết khủng hoảng truyền thông',
        description: 'Tổng kết Chặng 3: Phân tích và đưa ra quyết định xử lý khủng hoảng nội bộ trong vòng 5 phút.',
        xp: 25,
      },
    ],
  },
  {
    unitNumber: 4,
    title: 'Chặng 4: Lãnh đạo Bản thân & Làm việc Nhóm Đột phá',
    description: 'Thiết lập mục tiêu OKR, truyền cảm hứng cho đồng đội và xây dựng văn hóa đội nhóm hiệu suất cao.',
    backgroundColor: 'bg-[#ff4b4b]',
    borderColor: 'border-[#d33131]',
    textColor: 'text-[#ff4b4b]',
    guidebookSummary: 'Lãnh đạo không phải là chức danh, mà là năng lực tạo ra ảnh hưởng tích cực và phát triển người khác. Mô hình Tuckman: Hình thành (Forming) -> Sóng gió (Storming) -> Ổn định (Norming) -> Đột phá (Performing).',
    tiles: [
      {
        type: 'star',
        title: 'Nghệ thuật Ủy quyền và Trao quyền (Delegation)',
        description: 'Ủy quyền công việc đúng người đúng việc kèm quyền hạn rõ ràng, tránh vi mô hóa quản lý (Micromanagement).',
        xp: 10,
      },
      {
        type: 'book',
        title: 'Thiết lập Mục tiêu cá nhân & Đội nhóm với OKR',
        description: 'Cách gắn kết mục tiêu truyền cảm hứng (Objective) với các kết quả đo lường được then chốt (Key Results).',
        xp: 10,
      },
      {
        type: 'dumbbell',
        title: 'Kỹ năng Điều phối Cuộc họp Hiệu quả (Facilitation)',
        description: 'Quy tắc 2 chiếc bánh pizza của Jeff Bezos và phương pháp điều phối giúp cuộc họp ngắn gọn, ra quyết định rõ ràng.',
        xp: 15,
      },
      {
        type: 'treasure',
        title: 'Rương kho báu kỹ năng',
        description: 'Mở rương cuối nhận 50 Đá quý và Chứng nhận Hoàn thành Lộ trình Kỹ năng Mềm Toàn diện!',
        xp: 50,
      },
      {
        type: 'trophy',
        title: 'Đồ án Tốt nghiệp Kỹ năng Mềm: Bản kế hoạch Lãnh đạo',
        description: 'Xây dựng bài thuyết trình chiến lược phát triển bản thân và kế hoạch hành động 90 ngày cho sự nghiệp tương lai.',
        xp: 50,
      },
    ],
  },
];

// Snake X-offsets per Duolingo layout (in pixels)
const tileXOffsets = [0, -55, -85, -55, 0, 55, 85, 55] as const;

const getTileXOffset = ({
  index,
  unitNumber,
  tilesLength,
}: {
  index: number;
  unitNumber: number;
  tilesLength: number;
}): number => {
  if (index >= tilesLength - 1) {
    return 0; // Final trophy/milestone is centered
  }
  const offsets =
    unitNumber % 2 === 1
      ? tileXOffsets
      : [...tileXOffsets.slice(4), ...tileXOffsets.slice(0, 4)];
  return offsets[index % offsets.length] ?? 0;
};

const tileTooltipLeftOffsets = [140, 95, 70, 95, 140, 185, 210, 185] as const;

const getTileTooltipLeftOffset = ({
  index,
  unitNumber,
  tilesLength,
}: {
  index: number;
  unitNumber: number;
  tilesLength: number;
}): number => {
  if (index >= tilesLength - 1) {
    return tileTooltipLeftOffsets[0];
  }
  const offsets =
    unitNumber % 2 === 1
      ? tileTooltipLeftOffsets
      : [...tileTooltipLeftOffsets.slice(4), ...tileTooltipLeftOffsets.slice(0, 4)];
  return offsets[index % offsets.length] ?? tileTooltipLeftOffsets[0];
};

export function LearningPathPage() {
  const navigate = useNavigate();

  // Progress state (Duolingo style)
  // By default: 2 lessons completed in Unit 1 -> 3rd tile is ACTIVE
  const [lessonsCompleted, setLessonsCompleted] = useState<number>(2);
  const [gems, setGems] = useState<number>(120);
  const [streak, setStreak] = useState<number>(5);
  const [hearts, setHearts] = useState<number>(5);
  const [openedTreasures, setOpenedTreasures] = useState<Record<string, boolean>>({});

  // Active guide book modal state
  const [activeGuidebookUnit, setActiveGuidebookUnit] = useState<SoftSkillUnit | null>(null);

  // Selected tile for tooltip popup
  const [selectedTileKey, setSelectedTileKey] = useState<string | null>(null);

  // Scroll detection for floating jump-to-top button
  const [scrollY, setScrollY] = useState<number>(0);

  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Calculate status of a tile based on global progress
  const getTileStatus = (unitIndex: number, tileIndex: number, tile: SoftSkillTile): TileStatus => {
    // Flatten all interactive tiles up to this point
    let totalLessonsBefore = 0;
    for (let u = 0; u < unitIndex; u++) {
      totalLessonsBefore += SOFT_SKILL_UNITS[u].tiles.length;
    }
    const currentGlobalTileIndex = totalLessonsBefore + tileIndex;

    if (currentGlobalTileIndex < lessonsCompleted) {
      return 'COMPLETE';
    }
    if (currentGlobalTileIndex === lessonsCompleted) {
      return 'ACTIVE';
    }
    return 'LOCKED';
  };

  // Helper icon renderer
  const renderTileIcon = (tileType: TileType, status: TileStatus) => {
    switch (tileType) {
      case 'star':
        return status === 'COMPLETE' ? <CheckmarkSvg /> : status === 'ACTIVE' ? <StarSvg /> : <LockSvg />;
      case 'book':
        return status === 'COMPLETE' ? <GoldenBookSvg /> : status === 'ACTIVE' ? <ActiveBookSvg /> : <LockedBookSvg />;
      case 'dumbbell':
        return status === 'COMPLETE' ? <GoldenDumbbellSvg /> : status === 'ACTIVE' ? <ActiveDumbbellSvg /> : <LockedDumbbellSvg />;
      case 'fast-forward':
        return status === 'COMPLETE' ? <CheckmarkSvg /> : status === 'ACTIVE' ? <StarSvg /> : <FastForwardSvg />;
      case 'treasure':
        return status === 'COMPLETE' ? <GoldenTreasureSvg /> : status === 'ACTIVE' ? <ActiveTreasureSvg /> : <LockedTreasureSvg />;
      case 'trophy':
        return status === 'COMPLETE' ? <GoldenTrophySvg /> : status === 'ACTIVE' ? <ActiveTrophySvg /> : <LockedTrophySvg />;
    }
  };

  const handleTileClick = (unit: SoftSkillUnit, tile: SoftSkillTile, tileKey: string, status: TileStatus) => {
    if (tile.type === 'treasure') {
      if (status === 'ACTIVE' && !openedTreasures[tileKey]) {
        setOpenedTreasures((prev) => ({ ...prev, [tileKey]: true }));
        setGems((prev) => prev + tile.xp);
        setLessonsCompleted((prev) => prev + 1);
      }
      setSelectedTileKey(selectedTileKey === tileKey ? null : tileKey);
      return;
    }

    if (selectedTileKey === tileKey) {
      setSelectedTileKey(null);
    } else {
      setSelectedTileKey(tileKey);
    }
  };

  return (
    <StudentPageLayout active="Khóa học">
      <div className="min-h-screen bg-[#f7f9fa] pb-24 text-slate-800">
        {/* ========================================================= */}
        {/* MAIN BODY: DUOLINGO ROADMAP + RIGHT WIDGETS COLUMN       */}
        {/* ========================================================= */}
        <div className="mx-auto flex max-w-5xl justify-center gap-8 px-4 pt-0 sm:px-6 lg:gap-12">
          {/* ========================================================= */}
          {/* 1. CENTRAL ROADMAP (SNAKE PATH)                          */}
          {/* ========================================================= */}
          <main className="flex w-full max-w-xl flex-col items-center">
            {SOFT_SKILL_UNITS.map((unit, unitIndex) => {
              return (
                <div key={unit.unitNumber} className="w-full mb-12">
                  {/* Unit Header Card (Duolingo Style Banner) */}
                  <article
                    className={`w-full text-white rounded-2xl shadow-sm ${unit.backgroundColor} p-4 sm:p-5 transition-all`}
                  >
                    <header className="flex items-center justify-between gap-4">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-black uppercase tracking-wider text-white/90">
                          CHẶNG {unit.unitNumber}
                        </span>
                        <h2 className="text-xl font-extrabold sm:text-2xl leading-tight text-white drop-shadow-xs">
                          {unit.title.split(': ')[1] || unit.title}
                        </h2>
                        <p className="text-xs sm:text-sm text-white/95 leading-relaxed mt-0.5">
                          {unit.description}
                        </p>
                      </div>

                      {/* Guidebook Button */}
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          onClick={() => {
                            setSelectedTileKey(null);
                            document.getElementById(`unit-lessons-${unit.unitNumber}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          }}
                          type="button"
                          className="flex items-center gap-1.5 rounded-2xl bg-white px-3.5 py-2.5 font-bold uppercase text-xs tracking-wider text-slate-700 shadow-[0_3px_0_rgba(0,0,0,0.16)] transition-all hover:bg-slate-50 active:translate-y-1 active:shadow-none"
                        >
                          <ChevronLeftSvg />
                          <span className="hidden sm:inline">Bài học</span>
                        </button>
                        <button
                          onClick={() => setActiveGuidebookUnit(unit)}
                          type="button"
                          className="flex shrink-0 items-center gap-2 rounded-2xl bg-white/10 px-3.5 py-2.5 font-bold uppercase text-xs tracking-wider text-white hover:bg-white/20 active:translate-y-1 shadow-[0_3px_0_rgba(0,0,0,0.2)] active:shadow-none transition-all border border-white/20"
                        >
                          <GuidebookSvg />
                          <span className="hidden sm:inline">Cẩm nang</span>
                        </button>
                      </div>
                    </header>
                  </article>

                  {/* Snake Path Tiles */}
                  <div id={`unit-lessons-${unit.unitNumber}`} className="relative mt-10 mb-8 flex flex-col items-center gap-4">
                    {unit.tiles.map((tile, tileIndex) => {
                      const tileKey = `u${unit.unitNumber}-t${tileIndex}`;
                      const status = getTileStatus(unitIndex, tileIndex, tile);
                      const isSelected = selectedTileKey === tileKey;
                      const isTreasureOpened = openedTreasures[tileKey];

                      return (
                        <Fragment key={tileKey}>
                          {/* Render Tile Container */}
                          <div
                            style={{
                              transform: `translateX(${getTileXOffset({
                                index: tileIndex,
                                unitNumber: unit.unitNumber,
                                tilesLength: unit.tiles.length,
                              })}px)`,
                            }}
                            className="relative -mb-4 flex flex-col items-center justify-center transition-transform duration-200"
                          >
                            {/* Floating Bouncing Tag "BẮT ĐẦU" for ACTIVE Tile */}
                            {status === 'ACTIVE' && !isSelected && (
                              <div
                                className="absolute -top-10 z-20 animate-pulse rounded-xl border border-slate-200 bg-white px-3 py-1 text-[11px] font-black uppercase tracking-wider shadow-md text-emerald-600"
                              >
                                BẮT ĐẦU
                                <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 size-2.5 rotate-45 border-b border-r border-slate-200 bg-white" />
                              </div>
                            )}

                            {/* 3D Pushable Tile Button */}
                            {tile.type === 'treasure' ? (
                              <button
                                type="button"
                                onClick={() => handleTileClick(unit, tile, tileKey, status)}
                                className={`relative cursor-pointer transition-transform active:scale-95 ${
                                  status === 'ACTIVE' ? 'animate-pulse' : ''
                                }`}
                                aria-label="Mở rương phần thưởng"
                              >
                                {isTreasureOpened || status === 'COMPLETE' ? (
                                  <GoldenTreasureSvg />
                                ) : status === 'ACTIVE' ? (
                                  <ActiveTreasureSvg />
                                ) : (
                                  <LockedTreasureSvg />
                                )}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleTileClick(unit, tile, tileKey, status)}
                                className={[
                                  'relative flex size-[72px] sm:size-[78px] items-center justify-center rounded-full border-b-[8px] transition-all cursor-pointer shadow-md select-none',
                                  'active:translate-y-1.5 active:border-b-2',
                                  status === 'COMPLETE'
                                    ? 'bg-[#ffc800] border-[#e5a500] text-white hover:brightness-105'
                                    : status === 'ACTIVE'
                                      ? `${unit.backgroundColor} ${unit.borderColor} text-white hover:brightness-105 ring-4 ring-emerald-400/40`
                                      : 'bg-[#e5e5e5] border-[#b7b7b7] text-slate-400 cursor-not-allowed',
                                ].join(' ')}
                              >
                                {renderTileIcon(tile.type, status)}
                              </button>
                            )}

                            {/* Tile Title Underneath (Small label) */}
                            <span className="mt-1 text-center text-[11px] font-bold text-slate-500 max-w-[130px] line-clamp-1">
                              {tile.title}
                            </span>
                          </div>

                          {/* ========================================================= */}
                          {/* DUOLINGO TOOLTIP BUBBLE (POPOVER)                         */}
                          {/* ========================================================= */}
                          {isSelected && (
                            <div className="relative z-30 w-full flex justify-center my-2">
                              <div
                                className={[
                                  'relative w-[320px] rounded-2xl p-4.5 font-bold shadow-xl border-2 transition-all',
                                  status === 'ACTIVE'
                                    ? `${unit.backgroundColor} text-white border-white/20`
                                    : status === 'COMPLETE'
                                      ? 'bg-yellow-400 text-yellow-950 border-yellow-300'
                                      : 'bg-white text-slate-700 border-slate-300',
                                ].join(' ')}
                              >
                                {/* Tooltip Arrow Pointer */}
                                <div
                                  className={[
                                    'absolute -top-2 left-1/2 -translate-x-1/2 size-4 rotate-45 border-t-2 border-l-2',
                                    status === 'ACTIVE'
                                      ? `${unit.backgroundColor} border-white/20`
                                      : status === 'COMPLETE'
                                        ? 'bg-yellow-400 border-yellow-300'
                                        : 'bg-white border-slate-300',
                                  ].join(' ')}
                                />

                                {/* Header & Badge */}
                                <div className="flex items-center justify-between gap-2 mb-2">
                                  <span
                                    className={`text-[11px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                      status === 'ACTIVE'
                                        ? 'bg-white/20 text-white'
                                        : status === 'COMPLETE'
                                          ? 'bg-yellow-500/30 text-yellow-900'
                                          : 'bg-slate-100 text-slate-500'
                                    }`}
                                  >
                                    {tile.type === 'book'
                                      ? 'BÀI ĐỌC & TÌNH HUỐNG'
                                      : tile.type === 'dumbbell'
                                        ? 'LUYỆN TẬP PHẢN XẠ'
                                        : tile.type === 'treasure'
                                          ? 'RƯƠNG THƯỞNG KHO BÁU'
                                          : tile.type === 'trophy'
                                            ? 'THỬ THÁCH TỔNG KẾT'
                                            : 'BÀI HỌC CỐT LÕI'}
                                  </span>

                                  <button
                                    onClick={() => setSelectedTileKey(null)}
                                    type="button"
                                    className="p-1 rounded-full hover:bg-black/10 transition-colors"
                                  >
                                    <X className="size-4" />
                                  </button>
                                </div>

                                <h3 className="text-base font-extrabold leading-snug">
                                  {tile.title}
                                </h3>

                                <p
                                  className={`mt-1 text-xs leading-relaxed font-normal ${
                                    status === 'ACTIVE'
                                      ? 'text-white/90'
                                      : status === 'COMPLETE'
                                        ? 'text-yellow-950/80'
                                        : 'text-slate-500'
                                  }`}
                                >
                                  {tile.description}
                                </p>

                                {/* Action Button */}
                                <div className="mt-4">
                                  {status === 'ACTIVE' ? (
                                    <button
                                      type="button"
                                      onClick={() => navigate('/lesson')}
                                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3 text-sm font-black uppercase tracking-wider text-emerald-600 shadow-[0_4px_0_#cbd5e1] hover:bg-slate-50 active:translate-y-1 active:shadow-none transition-all cursor-pointer border border-slate-200"
                                    >
                                      <span>BẮT ĐẦU</span>
                                      <span className="text-xs font-bold text-emerald-500">
                                        +{tile.xp} XP
                                      </span>
                                      <ArrowRight className="size-4" />
                                    </button>
                                  ) : status === 'COMPLETE' ? (
                                    <button
                                      type="button"
                                      onClick={() => navigate('/lesson')}
                                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3 text-sm font-black uppercase tracking-wider text-yellow-600 shadow-[0_4px_0_#fde047] hover:bg-yellow-50 active:translate-y-1 active:shadow-none transition-all cursor-pointer border border-yellow-200"
                                    >
                                      <span>ÔN TẬP LẠI</span>
                                      <span className="text-xs font-bold text-yellow-500">
                                        +5 XP
                                      </span>
                                    </button>
                                  ) : (
                                    <div className="flex w-full items-center justify-center rounded-xl bg-slate-100 py-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                                      <LockSvg />
                                      <span className="ml-1.5">CHƯA MỞ KHÓA</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}
                        </Fragment>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </main>

          {/* ========================================================= */}
          {/* 2. RIGHT SIDEBAR WIDGETS (Duolingo Style Desktop Aside)   */}
          {/* ========================================================= */}
          <aside className="sticky top-20 hidden w-80 shrink-0 flex-col gap-6 self-start lg:flex">
            {/* Widget 1: Daily Quests (Nhiệm vụ hàng ngày) */}
            <div className="rounded-2xl border-2 border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🎯</span>
                  <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">
                    NHIỆM VỤ HÀNG NGÀY
                  </h3>
                </div>
                <span className="text-xs font-bold text-emerald-600">3/3</span>
              </div>

              <div className="mt-4 space-y-3.5 text-xs font-bold text-slate-700">
                {/* Quest 1 */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="flex items-center gap-2">
                      <Flame className="size-4 text-orange-500" />
                      Luyện 1 bài thuyết trình với AI
                    </span>
                    <span className="text-[11px] font-extrabold text-emerald-600">1 / 1</span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full w-full" />
                  </div>
                </div>

                {/* Quest 2 */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="flex items-center gap-2">
                      <Sparkles className="size-4 text-blue-500" />
                      Đạt 50 XP trong hôm nay
                    </span>
                    <span className="text-[11px] font-extrabold text-slate-500">35 / 50</span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full w-[70%]" />
                  </div>
                </div>

                {/* Quest 3 */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="flex items-center gap-2">
                      <BookOpen className="size-4 text-purple-500" />
                      Đọc 1 bài tình huống giao tiếp
                    </span>
                    <span className="text-[11px] font-extrabold text-slate-500">0 / 1</span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-purple-500 rounded-full w-[0%]" />
                  </div>
                </div>
              </div>
            </div>

            {/* Widget 2: Leaderboard League (Bảng xếp hạng tuần) */}
            <div className="rounded-2xl border-2 border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="size-7 flex items-center justify-center">
                    <BronzeLeagueSvg />
                  </div>
                  <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">
                    GIẢI ĐỒNG (BRONZE)
                  </h3>
                </div>
                <Link
                  to="/achievements"
                  className="text-xs font-bold text-blue-500 hover:text-blue-600 uppercase"
                >
                  XEM BXH
                </Link>
              </div>

              <div className="mt-3 flex items-center gap-3 p-2 rounded-xl bg-amber-50/70 border border-amber-200/80">
                <div className="size-9 rounded-full bg-amber-500 text-white font-black flex items-center justify-center text-sm shadow-xs">
                  #4
                </div>
                <div className="flex-1 min-w-0 text-xs">
                  <p className="font-bold text-slate-900 truncate">Bạn đang ở Top 4!</p>
                  <p className="text-[11px] text-slate-500">Top 10 sẽ thăng hạng Giải Bạc tuần tới.</p>
                </div>
              </div>
            </div>

          </aside>
        </div>

        {/* ========================================================= */}
        {/* FLOATING ACTION BUTTONS (Duolingo Style Bottom Anchors)   */}
        {/* ========================================================= */}
        <div className="fixed bottom-6 left-6 z-30 hidden sm:block">
          <Link
            to="/practice/setup"
            className="flex size-14 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 shadow-xl hover:bg-slate-50 active:translate-y-1 transition-all"
            title="Luyện tập phản xạ nhanh"
          >
            <PracticeExerciseSvg className="size-7" />
          </Link>
        </div>

        {scrollY > 200 && (
          <div className="fixed bottom-6 right-6 z-30">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex size-12 items-center justify-center rounded-2xl border border-slate-300 bg-white text-slate-700 shadow-xl hover:bg-slate-50 active:translate-y-1 transition-all"
              title="Cuộn lên đầu trang"
            >
              <UpArrowSvg />
            </button>
          </div>
        )}

        {/* ========================================================= */}
        {/* GUIDEBOOK MODAL (Cẩm nang Kỹ năng Duolingo)                */}
        {/* ========================================================= */}
        {activeGuidebookUnit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`size-8 rounded-xl ${activeGuidebookUnit.backgroundColor} flex items-center justify-center text-white`}
                  >
                    <BookOpen className="size-4" />
                  </div>
                  <div>
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                      CẨM NĂNG KỸ NĂNG CHẶNG {activeGuidebookUnit.unitNumber}
                    </span>
                    <h3 className="text-base font-extrabold text-slate-900 leading-tight">
                      {activeGuidebookUnit.title.split(': ')[1] || activeGuidebookUnit.title}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveGuidebookUnit(null)}
                  className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                >
                  <X className="size-5" />
                </button>
              </div>

              {/* Guidebook Content */}
              <div className="mt-4 space-y-4 text-xs text-slate-600 leading-relaxed max-h-[60vh] overflow-y-auto pr-1">
                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                  <h4 className="font-extrabold text-emerald-800 text-xs uppercase tracking-wider mb-1">
                    💡 Điểm cốt lõi cần nhớ
                  </h4>
                  <p className="text-emerald-900 font-medium">
                    {activeGuidebookUnit.guidebookSummary}
                  </p>
                </div>

                <div>
                  <h4 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider mb-2">
                    Các bài học trong chặng:
                  </h4>
                  <ul className="space-y-2">
                    {activeGuidebookUnit.tiles.map((t, i) => (
                      <li key={i} className="flex items-start gap-2.5 p-2 rounded-lg bg-slate-50 border border-slate-100">
                        <span className="size-5 rounded-full bg-slate-200 text-slate-600 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <div>
                          <p className="font-bold text-slate-800">{t.title}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{t.description}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveGuidebookUnit(null)}
                  className="rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:bg-emerald-600 active:translate-y-1 shadow-[0_4px_0_#059669] active:shadow-none transition-all"
                >
                  ĐÃ HIỂU
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </StudentPageLayout>
  );
}
