import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PracticeSetupPage } from './PracticeSetupPage';

vi.mock('../api/slide', () => ({
  extractSlideText: vi.fn().mockResolvedValue('Mock slide content'),
}));

vi.mock('../hooks/useMediaPipeTracking', () => ({
  preloadVisionTasks: vi.fn().mockResolvedValue({}),
}));

vi.mock('../api/presentation-session', () => ({
  usePresentationSessions: vi.fn().mockReturnValue({
    data: {
      data: [
        {
          id: 'session-12345678',
          title: 'Test_Presentation.pdf',
          created_at: '2026-11-18T10:00:00Z',
          duration_seconds: 90,
          status: 'completed',
        },
      ],
    },
    isLoading: false,
  }),
  useDeletePresentation: vi.fn().mockReturnValue({
    mutateAsync: vi.fn(),
  }),
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/practice/setup']}>
        {children}
      </MemoryRouter>
    </QueryClientProvider>
  );
};

beforeEach(() => {
  if (!globalThis.URL.createObjectURL) {
    globalThis.URL.createObjectURL = vi.fn().mockReturnValue('blob:http://localhost/test-blob');
  } else {
    vi.spyOn(globalThis.URL, 'createObjectURL').mockReturnValue('blob:http://localhost/test-blob');
  }
  if (!globalThis.URL.revokeObjectURL) {
    globalThis.URL.revokeObjectURL = vi.fn();
  } else {
    vi.spyOn(globalThis.URL, 'revokeObjectURL').mockImplementation(() => {});
  }
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('PracticeSetupPage presentation options', () => {
  it('does not render the removed presentation language selector', () => {
    render(<PracticeSetupPage />, { wrapper: createWrapper() });

    expect(screen.queryByText('Ngôn ngữ thuyết trình')).toBeNull();
  });
});

describe('PracticeSetupPage PDF Document Upload', () => {
  it('displays PDF-only format indicator and accept attribute on file input', () => {
    render(<PracticeSetupPage />, { wrapper: createWrapper() });

    expect(screen.getByText('PDF • Tối đa 100 MB')).toBeTruthy();
    expect(screen.getByText('Chỉ hỗ trợ tập tin PDF (.pdf)')).toBeTruthy();

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();
    expect(fileInput.getAttribute('accept')).toBe('.pdf,application/pdf');
  });

  it('opens the file picker when clicking the upload area or icon', () => {
    render(<PracticeSetupPage />, { wrapper: createWrapper() });

    const fileInput = screen.getByLabelText('Chọn slide thuyết trình') as HTMLInputElement;
    const openPicker = vi.spyOn(fileInput, 'click');
    const dropZone = screen.getByRole('button', { name: 'Duyệt tệp từ máy' });
    fireEvent.click(dropZone);
    expect(openPicker).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('cloud_upload'));
    expect(openPicker).toHaveBeenCalledTimes(2);
  });

  it('rejects non-PDF files such as PPTX and shows notice message', () => {
    render(<PracticeSetupPage />, { wrapper: createWrapper() });

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();

    const pptxFile = new File(['mock content'], 'presentation.pptx', {
      type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    });

    fireEvent.change(fileInput, { target: { files: [pptxFile] } });

    expect(screen.getByText('Vui lòng chọn file định dạng PDF.')).toBeTruthy();
  });

  it('accepts valid PDF file and displays the uploaded file name', () => {
    render(<PracticeSetupPage />, { wrapper: createWrapper() });

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();

    const pdfFile = new File(['mock pdf content'], 'report.pdf', {
      type: 'application/pdf',
    });

    fireEvent.change(fileInput, { target: { files: [pdfFile] } });

    expect(screen.queryByText('Vui lòng chọn file định dạng PDF.')).toBeNull();
    expect(screen.getByText('report.pdf')).toBeTruthy();

    // Verify "Đổi file" button is removed
    expect(screen.queryByRole('button', { name: /đổi file/i })).toBeNull();
    // "Xem trước" button still exists
    expect(screen.getByRole('button', { name: /xem trước/i })).toBeTruthy();
  });
});

describe('PracticeSetupPage Presentation History Table', () => {
  it('renders history table with column header icons and removes arrow report button in favor of menu', () => {
    localStorage.setItem(
      'softskill.presentation-history.v1',
      JSON.stringify([
        {
          id: 'session-12345678',
          createdAt: '2026-11-18T10:00:00Z',
          review: {
            fileName: 'Test_Presentation.pdf',
            duration: '01:30',
            transcript: 'Demo transcript',
            wordsPerMinute: 120,
            fillers: 2,
            eyeContact: 85,
            posture: 90,
          },
        },
      ])
    );

    render(<PracticeSetupPage />, { wrapper: createWrapper() });

    // Table title
    expect(screen.getByText('Lịch sử phiên thuyết trình')).toBeTruthy();

    // Column headers
    expect(screen.getByText('PHIÊN THUYẾT TRÌNH')).toBeTruthy();
    expect(screen.getByText('THỜI GIAN')).toBeTruthy();
    expect(screen.getByText('THỜI LƯỢNG')).toBeTruthy();
    expect(screen.getByText('TRẠNG THÁI AI')).toBeTruthy();

    // Data row
    expect(screen.getByText('Test_Presentation.pdf')).toBeTruthy();

    // Report button with arrow should NOT exist
    expect(screen.queryByRole('button', { name: /Báo cáo/i })).toBeNull();

    // Row action options button (...) exists
    const optionsButton = screen.getByRole('button', { name: /Tùy chọn cho bài Test_Presentation\.pdf/i });
    expect(optionsButton).toBeTruthy();

    // Row selection checkboxes are hidden
    expect(screen.queryByRole('checkbox', { name: /Chọn tất cả hàng/i })).toBeNull();
    expect(screen.queryByRole('checkbox', { name: /Chọn hàng/i })).toBeNull();
  });
});

describe('PracticeSetupPage Camera & Microphone Preview', () => {
  it('binds stream to video and reveals preview when camera is turned on', async () => {
    const mockStop = vi.fn();
    const mockStream = { getTracks: () => [{ stop: mockStop }] } as unknown as MediaStream;
    const getUserMedia = vi.fn().mockResolvedValue(mockStream);
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);

    const { container } = render(<PracticeSetupPage />, { wrapper: createWrapper() });

    const videoBefore = container.querySelector('video') as HTMLVideoElement;
    expect(videoBefore).toBeTruthy();
    expect(videoBefore.className).toContain('hidden');

    fireEvent.click(screen.getByRole('button', { name: 'Bật camera' }));

    await waitFor(() => {
      const videoAfter = container.querySelector('video') as HTMLVideoElement;
      expect(videoAfter.srcObject).toBe(mockStream);
      expect(videoAfter.className).toContain('block');
      expect(screen.getByRole('button', { name: 'Tắt camera' })).toBeTruthy();
    });
  });

  it('renders audio level meter centered above the microphone button when mic is turned on', async () => {
    const mockStop = vi.fn();
    const mockStream = { getTracks: () => [{ stop: mockStop }] } as unknown as MediaStream;
    const getUserMedia = vi.fn().mockResolvedValue(mockStream);
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });

    const mockAnalyser = {
      fftSize: 128,
      frequencyBinCount: 4,
      getByteTimeDomainData: vi.fn((arr: Uint8Array) => arr.fill(140)),
    };
    const mockAudioContext = vi.fn(function MockAudioContext() {
      return {
        createAnalyser: () => mockAnalyser,
        createMediaStreamSource: () => ({ connect: vi.fn() }),
        close: vi.fn().mockResolvedValue(undefined),
      };
    });
    vi.stubGlobal('AudioContext', mockAudioContext);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 1);
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    render(<PracticeSetupPage />, { wrapper: createWrapper() });

    expect(screen.queryByTestId('mic-level-meter')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Bật micro' }));

    await waitFor(() => {
      const meter = screen.getByTestId('mic-level-meter');
      const micButton = screen.getByRole('button', { name: 'Tắt micro' });
      expect(meter).toBeTruthy();
      expect(meter.parentElement).toBe(micButton.parentElement);
      expect(meter.className).toContain('bottom-full');
      expect(meter.className).toContain('-translate-x-1/2');
    });
  });
});
