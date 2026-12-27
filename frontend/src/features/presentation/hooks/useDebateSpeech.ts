import { useCallback, useEffect, useRef, useState } from 'react';

interface RecognitionResult {
  0: { transcript: string };
}

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<RecognitionResult> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

export interface DebateSpeechCue {
  at: number;
  word: string;
}

export function useDebateSpeech() {
  const browser = window as SpeechWindow;
  const Recognition = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState('');
  const recognitionRef = useRef<Recognition | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speechCue = useRef<DebateSpeechCue | null>(null);

  const stopSpeaking = useCallback(() => {
    const utterance = utteranceRef.current;
    if (utterance) {
      utterance.onstart = null;
      utterance.onend = null;
      utterance.onboundary = null;
      utterance.onerror = null;
      utteranceRef.current = null;
      window.speechSynthesis?.cancel();
    }
    speechCue.current = null;
    setSpeaking(false);
  }, []);

  const cancelListening = useCallback(() => {
    const recognition = recognitionRef.current;
    if (recognition) {
      recognition.onend = null;
      recognition.onerror = null;
      recognition.onresult = null;
      recognitionRef.current = null;
      recognition.abort();
    }
    setListening(false);
  }, []);

  useEffect(
    () => () => {
      cancelListening();
      stopSpeaking();
    },
    [cancelListening, stopSpeaking],
  );

  function startListening(
    onTranscript: (text: string) => void,
    onComplete: (text: string) => void,
  ) {
    if (!Recognition || recognitionRef.current) return;
    setError('');
    const recognition = new Recognition();
    recognition.lang = 'vi-VN';
    recognition.continuous = false;
    recognition.interimResults = true;
    let transcript = '';
    let failed = false;
    recognition.onresult = ({ results }) => {
      transcript = Array.from(results)
        .map((result) => result[0].transcript)
        .join(' ')
        .trim();
      onTranscript(transcript);
    };
    recognition.onerror = ({ error: reason }) => {
      failed = true;
      setError(
        reason === 'not-allowed'
          ? 'Bạn cần cấp quyền micro để nói trực tiếp.'
          : 'Không nhận được giọng nói. Hãy thử lại hoặc nhập lập luận.',
      );
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setListening(false);
      if (!failed && transcript) onComplete(transcript);
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      recognitionRef.current = null;
      setError('Không thể bật micro. Hãy kiểm tra quyền truy cập.');
    }
  }

  const speak = useCallback(
    (content: string) => {
      if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
        setError('Trình duyệt chưa hỗ trợ giọng nói AI.');
        return;
      }
      stopSpeaking();
      setError('');
      const text = content
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/[*#_~]/g, '')
        .trim();
      if (!text) return;
      const utterance = new SpeechSynthesisUtterance(text);
      const vietnameseVoice = window.speechSynthesis
        .getVoices()
        .find((voice) => voice.lang.toLowerCase().startsWith('vi'));
      if (vietnameseVoice) utterance.voice = vietnameseVoice;
      utterance.lang = 'vi-VN';
      utterance.rate = 1;
      utterance.onstart = () => {
        speechCue.current = { at: performance.now(), word: text.split(/\s+/)[0] };
        setSpeaking(true);
      };
      utterance.onboundary = (event) => {
        if (event.name === 'sentence') return;
        speechCue.current = {
          at: performance.now(),
          word: text.slice(event.charIndex).match(/^\S+/)?.[0] ?? '',
        };
      };
      utterance.onend = () => {
        utteranceRef.current = null;
        speechCue.current = null;
        setSpeaking(false);
      };
      utterance.onerror = () => {
        utteranceRef.current = null;
        speechCue.current = null;
        setSpeaking(false);
        setError('Không phát được giọng nói AI. Bạn có thể đọc nội dung phản biện.');
      };
      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [stopSpeaking],
  );

  return {
    canListen: Boolean(Recognition),
    listening,
    speaking,
    speechCue,
    error,
    startListening,
    stopListening: () => recognitionRef.current?.stop(),
    cancelListening,
    speak,
    stopSpeaking,
  };
}
