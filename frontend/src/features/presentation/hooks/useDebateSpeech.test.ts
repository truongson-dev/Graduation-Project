import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useDebateSpeech } from './useDebateSpeech';

afterEach(() => vi.unstubAllGlobals());

describe('debate speech', () => {
  it('sends the recognized Vietnamese argument when the microphone closes', () => {
    let instance: FakeRecognition;
    class FakeRecognition {
      lang = '';
      onresult?: (event: { results: { 0: { transcript: string } }[] }) => void;
      onend?: () => void;
      start() {
        instance = this;
      }
      stop() {
        this.onend?.();
      }
      abort() {}
    }
    vi.stubGlobal('SpeechRecognition', FakeRecognition);
    const { result } = renderHook(() => useDebateSpeech());
    const interim = vi.fn();
    const complete = vi.fn();

    act(() => result.current.startListening(interim, complete));
    expect(result.current.listening).toBe(true);
    expect(instance!.lang).toBe('vi-VN');
    act(() => instance!.onresult?.({ results: [{ 0: { transcript: 'Tôi đồng ý' } }] }));
    expect(interim).toHaveBeenCalledWith('Tôi đồng ý');
    act(() => result.current.stopListening());
    expect(complete).toHaveBeenCalledOnce();
    expect(complete).toHaveBeenCalledWith('Tôi đồng ý');
    expect(result.current.listening).toBe(false);
  });

  it('activates the speaking state only during Vietnamese speech playback', () => {
    let spoken: FakeUtterance;
    class FakeUtterance {
      lang = '';
      onstart?: () => void;
      onend?: () => void;
      constructor(public text: string) {}
    }
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
    vi.stubGlobal('speechSynthesis', {
      getVoices: () => [],
      speak: (utterance: FakeUtterance) => {
        spoken = utterance;
      },
      cancel: vi.fn(),
    });
    const { result } = renderHook(() => useDebateSpeech());
    act(() => result.current.speak('**Bạn dựa vào bằng chứng nào?**'));
    expect(spoken!.lang).toBe('vi-VN');
    expect(spoken!.text).toBe('Bạn dựa vào bằng chứng nào?');
    act(() => spoken!.onstart?.());
    expect(result.current.speaking).toBe(true);
    act(() => spoken!.onend?.());
    expect(result.current.speaking).toBe(false);
  });
});
