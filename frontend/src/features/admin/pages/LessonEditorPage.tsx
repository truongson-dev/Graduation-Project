import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useBlocker, useNavigate, useParams, useSearchParams } from 'react-router';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { getApiError } from '@/core/api/client';
import { toast } from '@/components/ui/sonner';
import {
  useAdminCourse,
  useAdminLesson,
  useCreateLesson,
  useUpdateLesson,
  useUploadLearningAsset,
  type CreateLessonInput,
  type LessonType,
  type UpdateLessonInput,
} from '../api/adminCurriculum';
import { AdminShell } from '../components/AdminShell';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  buildLessonPayload,
  createInitialLessonDraft,
  validateLessonDraft,
  type LessonDraft,
  type LessonEditorTab,
} from '../curriculum/LessonEditor/lessonDraft';
import { LessonTypePicker } from '../curriculum/LessonEditor/LessonTypePicker';
import { TheoryBlockEditor } from '../curriculum/LessonEditor/TheoryBlockEditor';
import {
  ExerciseQuestionEditor,
  QuizQuestionEditor,
} from '../curriculum/LessonEditor/QuestionEditor';
import { MediaUploadField } from '../curriculum/LessonEditor/MediaUploadField';
import { LessonPreview } from '../curriculum/LessonEditor/LessonPreview';
import {
  getFileNameFromUrl,
  getMediaKind,
  MAX_MEDIA_BYTES,
} from '../curriculum/LessonEditor/mediaConfig';

const LESSON_TYPES: LessonType[] = ['theory', 'quiz', 'writing', 'video', 'postcard', 'document'];

function isLessonType(value: string | null): value is LessonType {
  return Boolean(value) && LESSON_TYPES.includes(value as LessonType);
}

const FIELD_CLASS =
  'h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400';

const TEXTAREA_CLASS =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15';

export function LessonEditorPage() {
  const params = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const courseId = Number(params.courseId);
  const lessonIdParam = params.lessonId;
  const lessonId = lessonIdParam ? Number(lessonIdParam) : undefined;
  const isEditing = lessonIdParam !== undefined && lessonIdParam !== 'new';
  const hydrateKey = `${params.courseId ?? ''}:${lessonIdParam ?? 'new'}`;

  const validCourseId = Number.isFinite(courseId) && courseId > 0 ? courseId : undefined;
  const validLessonId =
    isEditing && lessonId !== undefined && Number.isFinite(lessonId) && lessonId > 0
      ? lessonId
      : undefined;

  const courseQuery = useAdminCourse(validCourseId);
  const lessonQuery = useAdminLesson(validLessonId);

  const createLessonMutation = useCreateLesson();
  const updateLessonMutation = useUpdateLesson();
  const uploadAssetMutation = useUploadLearningAsset();
  const isSaving = createLessonMutation.isPending || updateLessonMutation.isPending;
  const isUploadingAsset = uploadAssetMutation.isPending;

  const course = courseQuery.data ?? undefined;
  const lesson = lessonQuery.data ?? undefined;
  const sections = useMemo(
    () => (course?.sections ?? []).slice().sort((a, b) => a.sort_order - b.sort_order),
    [course],
  );

  const rawTypeParam = searchParams.get('type');
  const initialType: LessonType = isLessonType(rawTypeParam) ? rawTypeParam : 'theory';
  const parsedSectionId = Number(searchParams.get('sectionId'));
  const sectionIdParam =
    Number.isFinite(parsedSectionId) && parsedSectionId > 0 ? parsedSectionId : undefined;

  const [draft, setDraft] = useState<LessonDraft | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState('');
  const [activeTab, setActiveTab] = useState<LessonEditorTab>('content');
  const [formError, setFormError] = useState<string | null>(null);
  const [mediaFileName, setMediaFileName] = useState('');
  const initializedKeyRef = useRef<string | null>(null);
  const skipBlockerRef = useRef(false);

  const isReady = Boolean(draft) && loadedKey === hydrateKey;

  useEffect(() => {
    if (!course) return;
    if (isEditing && !lesson) return;
    if (!isEditing && validLessonId === undefined && sections.length === 0) return;
    if (initializedKeyRef.current === hydrateKey) return;

    const defaultSectionId = isEditing
      ? (lesson?.section_id ?? sections[0]?.id ?? 0)
      : sectionIdParam && sections.some((section) => section.id === sectionIdParam)
        ? sectionIdParam
        : (sections[0]?.id ?? 0);

    const nextDraft = createInitialLessonDraft({
      lesson: isEditing ? lesson : null,
      defaultType: initialType,
      defaultSectionId,
    });
    const nextPayload = buildLessonPayload({
      draft: nextDraft,
      existingLessonId: isEditing ? lesson?.id : undefined,
      originalSortOrder: isEditing ? lesson?.sort_order : undefined,
    });

    initializedKeyRef.current = hydrateKey;
    setLoadedKey(hydrateKey);
    setDraft(nextDraft);
    setSavedSnapshot(JSON.stringify(nextPayload));
    setMediaFileName(nextDraft.media.url ? getFileNameFromUrl(nextDraft.media.url) : '');
    setActiveTab('content');
    setFormError(null);
  }, [course, lesson, isEditing, sections, sectionIdParam, initialType, hydrateKey, validLessonId]);

  const currentPayload = useMemo(() => {
    if (!draft) return null;
    return buildLessonPayload({
      draft,
      existingLessonId: isEditing ? lesson?.id : undefined,
      originalSortOrder: isEditing ? lesson?.sort_order : undefined,
    });
  }, [draft, isEditing, lesson?.id, lesson?.sort_order]);

  const isDirty =
    isReady && Boolean(currentPayload) && JSON.stringify(currentPayload) !== savedSnapshot;

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty &&
      !skipBlockerRef.current &&
      (currentLocation.pathname !== nextLocation.pathname ||
        currentLocation.search !== nextLocation.search),
  );

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const activeSection = sections.find((section) => section.id === draft?.sectionId);
  const backUrl = validCourseId ? `/admin/courses?course=${validCourseId}` : '/admin/courses';

  const handleTypeChange = (nextType: LessonType) => {
    setDraft((prev) => (prev ? { ...prev, type: nextType } : prev));
    setFormError(null);
  };

  const handleUploadFile = async (file: File): Promise<string | null> => {
    if (file.size > MAX_MEDIA_BYTES) {
      const message = 'Tệp quá lớn. Dung lượng tối đa cho phép là 100MB.';
      setFormError(message);
      toast.error(message);
      return null;
    }
    try {
      const uploaded = await uploadAssetMutation.mutateAsync(file);
      return uploaded.url;
    } catch {
      const message = 'Không thể tải tệp lên. Vui lòng kiểm tra định dạng và thử lại.';
      setFormError(message);
      toast.error(message);
      return null;
    }
  };

  const handleSave = async () => {
    if (!draft || isSaving) return;

    const validation = validateLessonDraft(draft);
    if (validation) {
      setActiveTab(validation.tab);
      setFormError(validation.message);
      return;
    }

    setFormError(null);
    const payload = buildLessonPayload({
      draft,
      existingLessonId: isEditing ? lesson?.id : undefined,
      originalSortOrder: isEditing ? lesson?.sort_order : undefined,
    });

    try {
      if (isEditing && lesson) {
        await updateLessonMutation.mutateAsync({
          ...(payload as unknown as UpdateLessonInput),
          id: lesson.id,
        });
        toast.success('Cập nhật bài học thành công.');
      } else {
        await createLessonMutation.mutateAsync(payload as unknown as CreateLessonInput);
        toast.success('Tạo bài học mới thành công.');
      }
      skipBlockerRef.current = true;
      navigate(backUrl, { replace: true });
    } catch (err) {
      const message = getApiError(err).message || 'Không thể lưu bài học. Vui lòng thử lại.';
      setFormError(message);
      toast.error(message);
    }
  };

  const isLoading =
    courseQuery.isLoading || (isEditing && Boolean(validLessonId) && lessonQuery.isLoading);
  const courseMissing =
    !isLoading && (validCourseId === undefined || courseQuery.isError || !course);
  const invalidLessonId = isEditing && validLessonId === undefined;
  const lessonMissing =
    invalidLessonId ||
    (isEditing &&
      validLessonId !== undefined &&
      !isLoading &&
      (lessonQuery.isError || (lessonQuery.isSuccess && !lessonQuery.data)));
  const noSections = !isLoading && !isEditing && Boolean(course) && sections.length === 0;

  const saveButton = isReady ? (
    <div className="flex flex-wrap items-center gap-2">
      <span aria-live="polite" className="inline-flex items-center gap-1.5 text-xs text-slate-500">
        <span
          aria-hidden="true"
          className={`size-1.5 rounded-full ${isDirty ? 'bg-amber-500' : 'bg-emerald-500'}`}
        />
        {isDirty ? 'Chưa lưu thay đổi' : isEditing ? 'Đã lưu' : 'Bài học mới'}
      </span>
      <button
        type="button"
        onClick={() => void handleSave()}
        disabled={isSaving || (isEditing && !isDirty)}
        className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition hover:bg-primary-2 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSaving && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
        {isSaving ? 'Đang lưu...' : isEditing ? 'Lưu thay đổi' : 'Tạo bài học'}
      </button>
    </div>
  ) : null;

  return (
    <AdminShell
      title={isEditing ? 'Chỉnh sửa bài học' : 'Tạo bài học mới'}
      description={
        course
          ? activeSection
            ? `${course.title} · ${activeSection.title}`
            : course.title
          : 'Soạn nội dung và xem trước đúng như học viên sẽ thấy.'
      }
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={backUrl}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Quay lại khóa học
          </Link>
          {saveButton}
        </div>
      }
    >
      {isLoading ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-16">
          <Loader2 className="size-6 animate-spin text-slate-400" aria-hidden="true" />
          <p className="mt-3 text-sm text-slate-500">Đang tải bài học...</p>
        </div>
      ) : courseMissing ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <h2 className="text-base font-semibold text-slate-900">Không tìm thấy khóa học</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Khóa học không tồn tại hoặc bạn không có quyền truy cập.
          </p>
          <Link
            to="/admin/courses"
            className="mt-4 inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition hover:bg-primary-2"
          >
            Về chương trình đào tạo
          </Link>
        </div>
      ) : lessonMissing ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <h2 className="text-base font-semibold text-slate-900">Không tìm thấy bài học</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Bài học có thể đã bị xóa hoặc không còn thuộc khóa học này.
          </p>
          <Link
            to={backUrl}
            className="mt-4 inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition hover:bg-primary-2"
          >
            Quay lại khóa học
          </Link>
        </div>
      ) : noSections ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <h2 className="text-base font-semibold text-slate-900">Khóa học chưa có phần học nào</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Tạo ít nhất một phần học trong khung chương trình trước khi thêm bài học.
          </p>
          <Link
            to={backUrl}
            className="mt-4 inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition hover:bg-primary-2"
          >
            Quay lại tạo phần học
          </Link>
        </div>
      ) : !isReady || !draft ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-16">
          <Loader2 className="size-6 animate-spin text-slate-400" aria-hidden="true" />
          <p className="mt-3 text-sm text-slate-500">Đang chuẩn bị trình soạn thảo...</p>
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_390px] 2xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="min-w-0 space-y-5">
            <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start">
                <div>
                  <label
                    htmlFor="lesson-title"
                    className="mb-1 block text-[13px] font-medium text-slate-700"
                  >
                    Tiêu đề bài học <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="lesson-title"
                    type="text"
                    value={draft.title}
                    onChange={(event) =>
                      setDraft((prev) => (prev ? { ...prev, title: event.target.value } : prev))
                    }
                    placeholder="VD: Cấu trúc 3 phần trong bài nói truyền cảm hứng"
                    disabled={isSaving}
                    className={FIELD_CLASS}
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Tên bài học hiển thị trong chương trình và thư viện bài học.
                  </p>
                </div>

                <LessonTypePicker
                  value={draft.type}
                  onChange={handleTypeChange}
                  disabled={isSaving}
                />
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white">
              <Tabs
                value={activeTab}
                onValueChange={(value) => setActiveTab(value as LessonEditorTab)}
                className="gap-0"
              >
                <div className="border-b border-slate-200 px-4 sm:px-5">
                  <TabsList
                    variant="line"
                    className="h-auto w-full justify-start gap-5 rounded-none p-0"
                  >
                    <TabsTrigger
                      value="content"
                      className="h-10 rounded-none px-0.5 text-[13px] font-medium text-slate-500 after:bg-brand-600 data-active:text-slate-900"
                    >
                      Nội dung
                    </TabsTrigger>
                    <TabsTrigger
                      value="exercise"
                      className="h-10 rounded-none px-0.5 text-[13px] font-medium text-slate-500 after:bg-brand-600 data-active:text-slate-900"
                    >
                      Luyện tập sau bài
                    </TabsTrigger>
                    <TabsTrigger
                      value="settings"
                      className="h-10 rounded-none px-0.5 text-[13px] font-medium text-slate-500 after:bg-brand-600 data-active:text-slate-900"
                    >
                      Cài đặt
                    </TabsTrigger>
                  </TabsList>
                </div>

                {formError && (
                  <div className="px-4 pt-4 sm:px-5">
                    <div
                      role="alert"
                      className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-[13px] text-rose-700"
                    >
                      {formError}
                    </div>
                  </div>
                )}

                <TabsContent value="content" className="p-4 sm:p-5">
                  {draft.type === 'theory' && (
                    <TheoryBlockEditor
                      blocks={draft.theoryBlocks}
                      onChange={(theoryBlocks) =>
                        setDraft((prev) => (prev ? { ...prev, theoryBlocks } : prev))
                      }
                      images={draft.theoryImages}
                      onImagesChange={(theoryImages) =>
                        setDraft((prev) => (prev ? { ...prev, theoryImages } : prev))
                      }
                      attachments={draft.theoryAttachments}
                      onAttachmentsChange={(theoryAttachments) =>
                        setDraft((prev) => (prev ? { ...prev, theoryAttachments } : prev))
                      }
                      onUploadFile={handleUploadFile}
                      isUploading={isUploadingAsset}
                    />
                  )}

                  {draft.type === 'quiz' && (
                    <QuizQuestionEditor
                      questions={draft.quizQuestions}
                      onChange={(quizQuestions) =>
                        setDraft((prev) => (prev ? { ...prev, quizQuestions } : prev))
                      }
                    />
                  )}

                  {draft.type === 'writing' && (
                    <div className="space-y-4">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          Đề bài thực hành viết
                        </h3>
                        <p className="mt-0.5 text-[13px] text-slate-500">
                          Cung cấp đề bài tự luận, tiêu chí chấm điểm và bài mẫu để AI đánh giá bài
                          làm của học viên.
                        </p>
                      </div>

                      <div>
                        <label
                          htmlFor="writing-prompt"
                          className="mb-1 block text-[13px] font-medium text-slate-700"
                        >
                          Đề bài thực hành (Prompt) <span className="text-rose-500">*</span>
                        </label>
                        <textarea
                          id="writing-prompt"
                          rows={4}
                          value={draft.writing.prompt}
                          onChange={(event) =>
                            setDraft((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    writing: { ...prev.writing, prompt: event.target.value },
                                  }
                                : prev,
                            )
                          }
                          placeholder="VD: Hãy viết một email phản hồi khách hàng đang phàn nàn về sự cố đơn hàng trễ hẹn..."
                          className={TEXTAREA_CLASS}
                        />
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <label
                            htmlFor="writing-min-words"
                            className="mb-1 block text-[13px] font-medium text-slate-700"
                          >
                            Số từ tối thiểu yêu cầu
                          </label>
                          <input
                            id="writing-min-words"
                            type="number"
                            min={10}
                            max={2000}
                            value={draft.writing.min_words}
                            onChange={(event) =>
                              setDraft((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      writing: {
                                        ...prev.writing,
                                        min_words: Number.parseInt(event.target.value, 10) || 50,
                                      },
                                    }
                                  : prev,
                              )
                            }
                            className={FIELD_CLASS}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="writing-rubric"
                            className="mb-1 block text-[13px] font-medium text-slate-700"
                          >
                            Tiêu chí chấm điểm (Rubric gợi ý cho AI)
                          </label>
                          <textarea
                            id="writing-rubric"
                            rows={2}
                            value={draft.writing.rubric}
                            onChange={(event) =>
                              setDraft((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      writing: { ...prev.writing, rubric: event.target.value },
                                    }
                                  : prev,
                              )
                            }
                            placeholder="VD: Thái độ lịch sự, nêu rõ giải pháp khắc phục..."
                            className={TEXTAREA_CLASS}
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="writing-sample-answer"
                          className="mb-1 block text-[13px] font-medium text-slate-700"
                        >
                          Bài viết mẫu tham khảo (Sample Answer)
                        </label>
                        <textarea
                          id="writing-sample-answer"
                          rows={4}
                          value={draft.writing.sample_answer}
                          onChange={(event) =>
                            setDraft((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    writing: {
                                      ...prev.writing,
                                      sample_answer: event.target.value,
                                    },
                                  }
                                : prev,
                            )
                          }
                          placeholder="VD: Kính gửi Quý khách, chúng tôi chân thành xin lỗi..."
                          className={TEXTAREA_CLASS}
                        />
                      </div>
                    </div>
                  )}

                  {getMediaKind(draft.type) && (
                    <div className="space-y-4">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          {draft.type === 'video'
                            ? 'Video bài giảng'
                            : draft.type === 'postcard'
                              ? 'Postcard / Âm thanh'
                              : 'Tài liệu bài học'}
                        </h3>
                        <p className="mt-0.5 text-[13px] text-slate-500">
                          Tải lên tệp bài học và thêm mô tả ngắn để học viên nắm nội dung.
                        </p>
                      </div>
                      <MediaUploadField
                        kind={getMediaKind(draft.type)!}
                        url={draft.media.url}
                        description={draft.media.description}
                        fileName={mediaFileName}
                        onUrlChange={(url) =>
                          setDraft((prev) =>
                            prev ? { ...prev, media: { ...prev.media, url } } : prev,
                          )
                        }
                        onDescriptionChange={(description) =>
                          setDraft((prev) =>
                            prev ? { ...prev, media: { ...prev.media, description } } : prev,
                          )
                        }
                        onFileNameChange={setMediaFileName}
                        onUploadFile={handleUploadFile}
                        isUploading={isUploadingAsset}
                        disabled={isSaving}
                      />
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="exercise" className="p-4 sm:p-5">
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-slate-900">
                          Bài tập sau bài học
                        </h3>
                        <p className="mt-0.5 max-w-2xl text-[13px] text-slate-500">
                          Bật để học viên làm bài tập kiểm tra riêng sau khi học xong nội dung. Mỗi
                          câu trả lời sai trừ 1 năng lượng ngay lập tức.
                        </p>
                      </div>
                      <label className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50">
                        <input
                          id="lesson-exercise-enabled"
                          type="checkbox"
                          checked={draft.exerciseEnabled}
                          onChange={(event) =>
                            setDraft((prev) =>
                              prev ? { ...prev, exerciseEnabled: event.target.checked } : prev,
                            )
                          }
                          className="size-4 rounded border-slate-300 accent-brand-600"
                        />
                        Bật bài tập
                      </label>
                    </div>

                    {draft.exerciseEnabled ? (
                      <>
                        <div className="max-w-xs">
                          <label
                            htmlFor="lesson-exercise-threshold"
                            className="mb-1 block text-[13px] font-medium text-slate-700"
                          >
                            Ngưỡng đạt bài tập (%)
                          </label>
                          <input
                            id="lesson-exercise-threshold"
                            type="number"
                            min={0}
                            max={100}
                            value={draft.exercisePassThreshold}
                            onChange={(event) =>
                              setDraft((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      exercisePassThreshold:
                                        Number.parseInt(event.target.value, 10) || 0,
                                    }
                                  : prev,
                              )
                            }
                            className={FIELD_CLASS}
                          />
                          <p className="mt-1 text-xs text-slate-500">
                            Học viên cần đạt tối thiểu ngưỡng này để hoàn thành bài tập.
                          </p>
                        </div>

                        <ExerciseQuestionEditor
                          questions={draft.exerciseQuestions}
                          onChange={(exerciseQuestions) =>
                            setDraft((prev) => (prev ? { ...prev, exerciseQuestions } : prev))
                          }
                        />
                      </>
                    ) : (
                      <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-4 py-6 text-center text-[13px] text-slate-500">
                        Bài tập sau bài học đang tắt. Bật để thêm câu hỏi ôn tập.
                      </p>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="settings" className="p-4 sm:p-5">
                  <div className="space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="lesson-section"
                          className="mb-1 block text-[13px] font-medium text-slate-700"
                        >
                          Phần học
                        </label>
                        <select
                          id="lesson-section"
                          value={draft.sectionId}
                          onChange={(event) =>
                            setDraft((prev) =>
                              prev ? { ...prev, sectionId: Number(event.target.value) } : prev,
                            )
                          }
                          className={`${FIELD_CLASS} sm:max-w-md`}
                        >
                          {sections.map((section) => (
                            <option key={section.id} value={section.id}>
                              {section.title}
                            </option>
                          ))}
                        </select>
                        <p className="mt-1 text-xs text-slate-500">
                          Chọn phần học chứa bài học này trong chương trình.
                        </p>
                      </div>

                      <div>
                        <label
                          htmlFor="lesson-pass-threshold"
                          className="mb-1 block text-[13px] font-medium text-slate-700"
                        >
                          Điểm đạt (%)
                        </label>
                        <input
                          id="lesson-pass-threshold"
                          type="number"
                          min={0}
                          max={100}
                          value={draft.passThreshold}
                          onChange={(event) =>
                            setDraft((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    passThreshold: Number.parseInt(event.target.value, 10) || 0,
                                  }
                                : prev,
                            )
                          }
                          className={FIELD_CLASS}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="lesson-xp-reward"
                          className="mb-1 block text-[13px] font-medium text-slate-700"
                        >
                          Thưởng XP
                        </label>
                        <input
                          id="lesson-xp-reward"
                          type="number"
                          min={0}
                          value={draft.xpReward}
                          onChange={(event) =>
                            setDraft((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    xpReward: Number.parseInt(event.target.value, 10) || 0,
                                  }
                                : prev,
                            )
                          }
                          className={FIELD_CLASS}
                        />
                      </div>
                    </div>

                    <p className="border-t border-slate-100 pt-4 text-[13px] text-slate-500">
                      Thứ tự bài học được điều chỉnh bằng nút di chuyển trong khung chương trình
                      khóa học.
                    </p>
                  </div>
                </TabsContent>
              </Tabs>
            </section>
          </div>

          <aside className="min-w-0 xl:sticky xl:top-[88px] xl:self-start">
            <LessonPreview draft={draft} />
          </aside>
        </div>
      )}

      {blocker.state === 'blocked' && (
        <ConfirmDialog
          isOpen
          onClose={() => {
            if (blocker.state === 'blocked') blocker.reset();
          }}
          onConfirm={() => {
            if (blocker.state === 'blocked') blocker.proceed();
          }}
          title="Rời khỏi trang?"
          description="Bạn có thay đổi chưa lưu. Nếu rời đi, các thay đổi sẽ bị mất."
          confirmLabel="Rời khỏi trang"
          cancelLabel="Ở lại"
          variant="warning"
        />
      )}
    </AdminShell>
  );
}
