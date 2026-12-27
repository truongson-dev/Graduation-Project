import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Mic, MicOff, PhoneOff, Send, Square, Volume2, VolumeX } from 'lucide-react';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';
import { PageBackButton } from '@/components/layout/PageBackButton';
import { useMe } from '@/features/auth/api/auth';
import { useAssistantChat } from '@/features/assistant/hooks/useAssistantChat';
import { AssistantMarkdown } from '@/features/assistant/components/AssistantMarkdown';
import { useDebateSpeech } from '../hooks/useDebateSpeech';
import { DebateAvatar } from '../components/DebateAvatar';

const openingPrefix = 'Luyện tư duy phản biện về chủ đề:';

function readDebateTopic(content?: string) {
  const match = content?.match(
    /^Luyện tư duy phản biện về chủ đề: "([\s\S]+)"\. Tôi (ủng hộ|phản đối)\./,
  );
  if (!match) return null;
  return {
    topic: match[1],
    stance: match[2] === 'ủng hộ' ? ('support' as const) : ('oppose' as const),
  };
}

function DebateConversation({ userId }: { userId: number | string }) {
  const {
    messages,
    isStreaming,
    isLoadingHistory,
    error,
    sendMessage,
    stopStreaming,
    startNewConversation,
  } = useAssistantChat(userId, 'debate');
  const [topic, setTopic] = useState('');
  const [stance, setStance] = useState<'support' | 'oppose'>('support');
  const [argument, setArgument] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const pendingVoice = useRef(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const voice = useDebateSpeech();
  const hasConversation = messages.length > 0;
  const restored = readDebateTopic(messages[0]?.content);
  const activeTopic = topic.trim() || restored?.topic || '';
  const activeStance = topic.trim() ? stance : (restored?.stance ?? stance);
  const latestReply = messages
    .slice()
    .reverse()
    .find((message) => message.role === 'assistant');
  const transcript = messages.filter(
    (message, index) => index !== 0 || !message.content.startsWith(openingPrefix),
  );

  useEffect(() => {
    if (messages.length > 0) endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages]);

  useEffect(() => {
    if (isStreaming || !pendingVoice.current || !latestReply) return;
    pendingVoice.current = false;
    if (voiceEnabled && latestReply.status === 'done' && latestReply.content.trim()) {
      voice.speak(latestReply.content);
    }
  }, [isStreaming, latestReply, voiceEnabled, voice.speak]);

  function sendDebateTurn(text: string) {
    if (!activeTopic || !text.trim() || isStreaming) return;
    voice.stopSpeaking();
    pendingVoice.current = true;
    setArgument('');
    void sendMessage(text, {
      mode: 'debate',
      debate_topic: activeTopic,
      debate_stance: activeStance,
    });
  }

  function startDebate() {
    const position = stance === 'support' ? 'ủng hộ' : 'phản đối';
    sendDebateTurn(
      `${openingPrefix} "${activeTopic}". Tôi ${position}. Hãy tranh luận ở phía đối lập, đưa ra một luận điểm hoặc câu hỏi mỗi lượt và chờ tôi trả lời.`,
    );
  }

  function newDebate() {
    pendingVoice.current = false;
    voice.cancelListening();
    voice.stopSpeaking();
    startNewConversation();
    setTopic('');
    setArgument('');
    setStance('support');
  }

  if (isLoadingHistory) {
    return (
      <p role="status" className="p-6 text-center text-sm text-slate-600">
        Đang tải phiên phản biện…
      </p>
    );
  }

  if (!hasConversation) {
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          startDebate();
        }}
        className="grid overflow-hidden rounded-[22px] border border-brand-100 bg-white shadow-sm md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
      >
        <img
          src="/debate-soft-skills.webp"
          alt=""
          className="aspect-video size-full object-cover md:aspect-auto"
        />
        <div className="space-y-5 p-5 sm:p-7">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Chọn chủ đề phản biện
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              AI sẽ tranh luận từ góc nhìn đối lập để bạn luyện lập luận.
            </p>
          </div>
          <div>
            <label
              htmlFor="debate-topic"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Chủ đề
            </label>
            <textarea
              id="debate-topic"
              rows={3}
              placeholder="Ví dụ: Có nên cho sinh viên sử dụng AI khi học tập?"
              maxLength={300}
              required
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800 placeholder:text-slate-500 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-slate-700">Quan điểm của bạn</legend>
            <div className="grid grid-cols-2 gap-2">
              {(['support', 'oppose'] as const).map((option) => (
                <label
                  key={option}
                  className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium ${stance === option ? 'border-brand-300 bg-brand-50 text-brand-800' : 'border-slate-200 text-slate-700'}`}
                >
                  <input
                    type="radio"
                    name="stance"
                    value={option}
                    checked={stance === option}
                    onChange={() => setStance(option)}
                    className="accent-brand-600"
                  />
                  {option === 'support' ? 'Ủng hộ' : 'Phản đối'}
                </label>
              ))}
            </div>
          </fieldset>
          <button
            type="submit"
            disabled={!topic.trim() || isStreaming}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Bắt đầu phản biện <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </form>
    );
  }

  const status = voice.speaking
    ? 'AI đang phản biện'
    : voice.listening
      ? 'Đang nghe bạn'
      : isStreaming
        ? 'AI đang suy nghĩ'
        : 'Đến lượt bạn';

  return (
    <section
      aria-label="Phòng phản biện"
      className="grid gap-4 xl:h-[calc(100dvh-164px)] xl:min-h-[410px] xl:grid-cols-[minmax(0,1fr)_minmax(300px,360px)]"
    >
      <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <header className="flex shrink-0 items-start justify-between gap-3 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-slate-900">
              {activeTopic || 'Phiên phản biện'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Bạn {activeStance === 'support' ? 'ủng hộ' : 'phản đối'} · AI{' '}
              {activeStance === 'support' ? 'phản đối' : 'ủng hộ'}
            </p>
          </div>
          <span
            role="status"
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800"
          >
            <span
              className={`size-2 rounded-full bg-brand-500 ${voice.speaking || voice.listening || isStreaming ? 'animate-pulse motion-reduce:animate-none' : ''}`}
            />
            {status}
          </span>
        </header>
        <div className="relative isolate mx-3 aspect-[4/3] overflow-hidden rounded-xl bg-slate-900 sm:mx-4 sm:aspect-video xl:min-h-0 xl:flex-1 xl:aspect-auto">
          <DebateAvatar
            speaking={voice.speaking}
            listening={voice.listening}
            thinking={isStreaming}
            speechCue={voice.speechCue}
          />
          <div className="absolute left-3 top-3 rounded-lg bg-slate-950/65 px-3 py-2 text-white backdrop-blur-sm">
            <div className="text-sm font-semibold">Đối thủ AI</div>
            <div className="text-xs text-white/80">
              Phía {activeStance === 'support' ? 'phản đối' : 'ủng hộ'}
            </div>
          </div>
          {voice.speaking && latestReply?.content && (
            <p className="absolute inset-x-4 bottom-4 mx-auto max-w-xl rounded-lg bg-slate-950/75 p-3 text-center text-sm leading-relaxed text-white line-clamp-3">
              {latestReply.content}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-center gap-3 px-4 py-3">
          <button
            type="button"
            aria-label={voiceEnabled ? 'Tắt giọng AI' : 'Bật giọng AI'}
            aria-pressed={voiceEnabled}
            onClick={() => {
              if (voiceEnabled) voice.stopSpeaking();
              else if (latestReply?.content && !isStreaming && !voice.listening)
                voice.speak(latestReply.content);
              setVoiceEnabled(!voiceEnabled);
            }}
            className="grid size-11 place-items-center rounded-full border border-slate-200 bg-slate-50 text-slate-700"
          >
            {voiceEnabled ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
          </button>
          <button
            type="button"
            disabled={!voice.canListen || isStreaming || voice.speaking || !activeTopic}
            onClick={() =>
              voice.listening
                ? voice.stopListening()
                : voice.startListening(setArgument, sendDebateTurn)
            }
            aria-pressed={voice.listening}
            className={`inline-flex min-h-12 items-center gap-2 rounded-full px-5 text-sm font-semibold text-white disabled:opacity-45 ${voice.listening ? 'bg-rose-600' : 'bg-primary hover:bg-primary-2'}`}
          >
            {voice.listening ? <MicOff className="size-5" /> : <Mic className="size-5" />}
            {voice.listening ? 'Dừng và gửi' : 'Bật micro'}
          </button>
          <button
            type="button"
            onClick={newDebate}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-rose-50 px-4 text-sm font-semibold text-rose-700 hover:bg-rose-100"
          >
            <PhoneOff className="size-4" /> Kết thúc
          </button>
        </div>
        <p className="shrink-0 px-3 pb-3 text-center text-xs text-slate-500">
          {voice.canListen
            ? 'Bật micro, nói lập luận của bạn và chờ AI trả lời.'
            : 'Trình duyệt chưa hỗ trợ nhận dạng giọng nói. Bạn có thể nhập lập luận.'}
        </p>
        {voice.error && (
          <p role="alert" className="mx-4 mb-4 text-center text-sm text-rose-700">
            {voice.error}
          </p>
        )}
      </div>

      <div className="flex min-h-[420px] min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm xl:min-h-0">
        <header className="border-b border-slate-100 px-4 py-4">
          <h2 className="font-display font-semibold text-slate-900">Nội dung phản biện</h2>
        </header>
        <div
          role="log"
          aria-label="Cuộc phản biện"
          className="min-h-[180px] max-h-[460px] flex-1 space-y-4 overflow-y-auto p-4 xl:min-h-0 xl:max-h-none"
        >
          {transcript.map((message) => (
            <div
              key={message.id}
              className={`flex gap-2 ${message.role === 'user' ? 'justify-end' : ''}`}
            >
              {message.role === 'assistant' && (
                <img
                  src="/debate-avatar.webp"
                  alt=""
                  className="size-8 shrink-0 rounded-full object-cover"
                />
              )}
              <div className="min-w-0 max-w-[88%]">
                <p
                  className={`mb-1 text-xs font-semibold text-slate-500 ${message.role === 'user' ? 'text-right' : ''}`}
                >
                  {message.role === 'user' ? 'Bạn' : 'Đối thủ AI'}
                </p>
                <div
                  className={`overflow-hidden break-words rounded-xl px-3 py-2.5 text-sm ${message.role === 'user' ? 'bg-brand-50 text-brand-900' : 'bg-slate-100 text-slate-800'}`}
                >
                  {message.content ? (
                    <AssistantMarkdown content={message.content} />
                  ) : message.status === 'streaming' ? (
                    'Đang chuẩn bị lập luận…'
                  ) : (
                    'Chưa nhận được phản hồi.'
                  )}
                </div>
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>
        {error && (
          <p
            role="alert"
            className="border-t border-rose-100 bg-rose-50 px-4 py-2 text-sm text-rose-700"
          >
            {error}
          </p>
        )}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            sendDebateTurn(argument);
          }}
          className="flex items-end gap-2 border-t border-slate-100 p-3"
        >
          <textarea
            aria-label="Lập luận của bạn"
            rows={2}
            maxLength={2000}
            value={argument}
            onChange={(event) => setArgument(event.target.value)}
            placeholder="Nhập lập luận của bạn…"
            className="min-w-0 flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
          {isStreaming ? (
            <button
              type="button"
              aria-label="Dừng phản hồi"
              onClick={() => {
                pendingVoice.current = false;
                stopStreaming();
              }}
              className="grid size-11 shrink-0 place-items-center rounded-full border border-brand-200 text-brand-700"
            >
              <Square className="size-4" />
            </button>
          ) : (
            <button
              type="submit"
              aria-label="Gửi lập luận"
              disabled={!argument.trim() || voice.listening || !activeTopic}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-45"
            >
              <Send className="size-4" />
            </button>
          )}
        </form>
      </div>
    </section>
  );
}

export function DebatePracticePage() {
  const { data: user } = useMe();
  return (
    <StudentPageLayout active="/practice/setup" title="Phản biện với AI">
      <div className="pb-8">
        <div className="mb-5 flex items-center gap-3">
          <PageBackButton to="/practice/setup" />
          <h1 className="font-display text-2xl font-semibold text-slate-900">Phản biện với AI</h1>
        </div>
        {user ? (
          <DebateConversation userId={user.id} />
        ) : (
          <p role="status" className="text-sm text-slate-600">
            Đang tải hồ sơ…
          </p>
        )}
      </div>
    </StudentPageLayout>
  );
}
