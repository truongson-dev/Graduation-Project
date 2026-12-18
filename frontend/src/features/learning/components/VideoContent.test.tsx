import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { VideoContent } from './VideoContent';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function getVideoElement(): HTMLVideoElement {
  const video = document.querySelector('video');
  if (!video) {
    throw new Error('Expected a video element to be rendered');
  }
  return video;
}

describe('VideoContent', () => {
  it('completes the lesson instead of opening the exercise when the video ends before completion', () => {
    const onComplete = vi.fn();
    const onExerciseRequested = vi.fn();

    render(
      <VideoContent
        content={{ url: '/videos/intro.mp4' }}
        title="Tư duy phản biện"
        hasExercise
        onComplete={onComplete}
        onExerciseRequested={onExerciseRequested}
      />,
    );

    fireEvent(getVideoElement(), new Event('ended', { bubbles: true }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onExerciseRequested).not.toHaveBeenCalled();
  });

  it('opens the review exercise when the video ends on an already passed lesson', () => {
    const onComplete = vi.fn();
    const onExerciseRequested = vi.fn();

    render(
      <VideoContent
        content={{ url: '/videos/intro.mp4' }}
        title="Tư duy phản biện"
        hasExercise
        isAlreadyPassed
        onComplete={onComplete}
        onExerciseRequested={onExerciseRequested}
      />,
    );

    fireEvent(getVideoElement(), new Event('ended', { bubbles: true }));

    expect(onExerciseRequested).toHaveBeenCalledTimes(1);
    expect(onComplete).not.toHaveBeenCalled();
  });
});
