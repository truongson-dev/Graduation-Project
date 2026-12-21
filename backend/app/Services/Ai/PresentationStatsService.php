<?php

namespace App\Services\Ai;

use App\Models\PresentationSession;
use App\Models\User;
use Illuminate\Support\Collection;

class PresentationStatsService
{
    /**
     * Build a deterministic chart artifact and narrative context from the user's sessions.
     *
     * @param  array{metric: string, chart_type: string, limit: int}  $intent
     * @return array{artifact: array<string, mixed>, context: string}
     */
    public function build(User $user, array $intent): array
    {
        $metric = $intent['metric'];
        $chartType = $intent['chart_type'];
        $limit = max(1, min((int) $intent['limit'], max(1, (int) config('ai.rag.stats_max_sessions', 30))));
        $timezone = (string) config('app.learning_timezone', 'Asia/Ho_Chi_Minh');

        /** @var Collection<int, PresentationSession> $sessions */
        $sessions = PresentationSession::query()
            ->where('user_id', $user->getKey())
            ->where('status', 'completed')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit($limit)
            ->get([
                'id',
                'title',
                'overall_score',
                'words_per_minute',
                'fillers_count',
                'eye_contact_percent',
                'posture_score',
                'slide_coverage_score',
                'created_at',
            ])
            ->reverse()
            ->values();

        if ($sessions->isEmpty()) {
            $artifact = $this->emptyArtifact($metric, $chartType);

            return [
                'artifact' => $artifact,
                'context' => 'SỐ LIỆU THỐNG KÊ THUYẾT TRÌNH: Người học chưa có phiên thuyết trình nào đã chấm xong. Hãy thông báo điều này và gợi ý bắt đầu luyện thuyết trình; tuyệt đối không bịa số liệu.',
            ];
        }

        $artifact = $metric === 'radar'
            ? $this->buildRadarArtifact($sessions, $timezone)
            : $this->buildMetricArtifact($sessions, $metric, $chartType, $timezone);

        return [
            'artifact' => $artifact,
            'context' => $this->buildContext($artifact),
        ];
    }

    /**
     * Build a deterministic, concise narrative for the statistics artifact without calling a language model.
     *
     * @param  array<string, mixed>  $artifact
     */
    public function narrative(array $artifact): string
    {
        if (! empty($artifact['empty'])) {
            return (string) ($artifact['empty_message'] ?? 'Bạn chưa có phiên thuyết trình nào đã chấm xong. Hãy bắt đầu luyện tập để xem thống kê nhé!');
        }

        $lines = ['Dựa trên các phiên thuyết trình gần nhất của bạn:'];

        if (($artifact['chart_type'] ?? '') === 'radar') {
            $points = array_values(array_filter($artifact['data'] ?? [], 'is_array'));

            if ($points !== []) {
                usort($points, static fn (array $a, array $b): int => (float) ($a['average'] ?? 0) <=> (float) ($b['average'] ?? 0));
                $lowest = $points[0];
                $highest = $points[count($points) - 1];

                $lines[] = '- **Nổi bật nhất:** '.$highest['label'].' (trung bình '.$this->formatValue((float) $highest['average'], 'điểm').', gần nhất '.$this->formatValue((float) $highest['latest'], 'điểm').')';
                $lines[] = '- **Cần cải thiện nhất:** '.$lowest['label'].' (trung bình '.$this->formatValue((float) $lowest['average'], 'điểm').', gần nhất '.$this->formatValue((float) $lowest['latest'], 'điểm').')';
                $lines[] = '- **Gợi ý:** '.$this->tipForRadarCriterion((string) $lowest['label']);
            }
        } else {
            foreach (($artifact['summary'] ?? []) as $item) {
                if (is_array($item) && isset($item['label'], $item['value'])) {
                    $lines[] = '- **'.$item['label'].':** '.$item['value'];
                }
            }

            $lines[] = '- **Gợi ý:** '.$this->tipForMetric((string) ($artifact['metric'] ?? 'overall_score'));
        }

        $lines[] = 'Bạn có thể xem biểu đồ bên dưới; nếu muốn phân tích sâu hơn, hãy hỏi mình nhé!';

        return implode("\n", $lines);
    }

    private function tipForMetric(string $metric): string
    {
        return match ($metric) {
            'wpm' => 'Tốc độ nói lý tưởng khoảng 115-135 từ/phút; hãy luyện đọc to và ngắt nghỉ hợp lý.',
            'fillers' => 'Hãy nói chậm lại và ngắt câu rõ ràng để hạn chế từ đệm.',
            'eye_contact' => 'Tập nhìn vào camera hoặc người nghe khi trình bày để tăng giao tiếp mắt.',
            'posture' => 'Đứng thẳng, mở vai và giữ tư thế thoải mái khi trình bày.',
            'slide_coverage' => 'Luyện nói bám sát nội dung từng slide nhưng tránh đọc nguyên văn.',
            default => 'Luyện tập đều đặn và ưu tiên cải thiện chỉ số thấp nhất ở phiên gần nhất.',
        };
    }

    private function tipForRadarCriterion(string $label): string
    {
        return match ($label) {
            'Giao tiếp mắt' => 'Tập nhìn vào camera hoặc người nghe khi trình bày để tăng giao tiếp mắt.',
            'Tư thế' => 'Đứng thẳng, mở vai và giữ tư thế thoải mái khi trình bày.',
            'Độ phủ slide' => 'Luyện nói bám sát nội dung từng slide nhưng tránh đọc nguyên văn.',
            'Tốc độ nói' => 'Hướng tới tốc độ 115-135 từ/phút và ngắt nghỉ rõ ràng.',
            'Từ đệm' => 'Nói chậm lại và ngắt câu rõ ràng để hạn chế từ đệm.',
            default => 'Luyện tập đều đặn để cải thiện chỉ số này.',
        };
    }

    /**
     * @param  Collection<int, PresentationSession>  $sessions
     */
    private function buildMetricArtifact(Collection $sessions, string $metric, string $chartType, string $timezone): array
    {
        $definition = $this->metricDefinition($metric);
        $count = $sessions->count();
        $data = [];
        $values = [];

        foreach ($sessions as $session) {
            $localTime = ($session->created_at ?? now())->setTimezone($timezone);
            $raw = $this->rawValue($session, $metric);
            $value = $raw === null ? 0.0 : (float) $raw;
            $values[] = $value;
            $data[] = [
                'label' => $localTime->format('d/m'),
                'value' => round($value, 1),
                'session_id' => (string) $session->id,
                'session_title' => $session->title ?: 'Bài thuyết trình',
            ];
        }

        $average = array_sum($values) / max(1, count($values));
        $latest = $values[count($values) - 1];
        $delta = count($values) > 1 ? $latest - $values[count($values) - 2] : null;

        $summary = [
            ['label' => 'Trung bình', 'value' => $this->formatValue($average, $definition['unit'])],
            ['label' => 'Gần nhất', 'value' => $this->formatValue($latest, $definition['unit'])],
        ];

        if ($delta !== null) {
            $sign = $delta > 0 ? '+' : '';
            $summary[] = [
                'label' => 'So với phiên trước',
                'value' => $sign.$this->formatNumber($delta).' '.$definition['unit'],
            ];
        }

        $chartType = in_array($chartType, ['line', 'bar', 'table'], true) ? $chartType : 'line';

        return [
            'type' => 'presentation_stats',
            'chart_type' => $chartType,
            'metric' => $metric,
            'title' => $definition['title'].' ('.$count.' phiên gần nhất)',
            'subtitle' => 'Dữ liệu từ các phiên thuyết trình đã hoàn thành của bạn',
            'unit' => $definition['unit'],
            'x_key' => 'label',
            'series' => [[
                'key' => 'value',
                'label' => $definition['label'],
                'unit' => $definition['unit'],
            ]],
            'data' => $data,
            'summary' => $summary,
            'empty' => false,
            'lower_is_better' => $definition['lower_is_better'],
            'action' => [
                'label' => 'Xem báo cáo chi tiết',
                'url' => '/practice/review',
            ],
        ];
    }

    /**
     * @param  Collection<int, PresentationSession>  $sessions
     */
    private function buildRadarArtifact(Collection $sessions, string $timezone): array
    {
        $count = $sessions->count();
        $totals = ['eye_contact' => 0.0, 'posture' => 0.0, 'slide_coverage' => 0.0, 'speech_pace_score' => 0.0, 'fluency_score' => 0.0];

        foreach ($sessions as $session) {
            $scores = $this->toRadarScores($session);
            foreach ($totals as $key => $value) {
                $totals[$key] = $value + $scores[$key];
            }
        }

        $averageScores = array_map(static fn (float $value): float => round($value / max(1, $count), 1), $totals);
        $latestScores = $this->toRadarScores($sessions->last());
        $latestTime = ($sessions->last()->created_at ?? now())->setTimezone($timezone);

        $labels = [
            'eye_contact' => 'Giao tiếp mắt',
            'posture' => 'Tư thế',
            'slide_coverage' => 'Độ phủ slide',
            'speech_pace_score' => 'Tốc độ nói',
            'fluency_score' => 'Từ đệm',
        ];

        $data = [];
        foreach ($labels as $key => $label) {
            $data[] = [
                'label' => $label,
                'average' => $averageScores[$key],
                'latest' => $latestScores[$key],
            ];
        }

        return [
            'type' => 'presentation_stats',
            'chart_type' => 'radar',
            'metric' => 'radar',
            'title' => 'Biểu đồ năng lực thuyết trình ('.$count.' phiên)',
            'subtitle' => 'Trung bình các phiên so với phiên gần nhất '.$latestTime->format('d/m'),
            'unit' => 'điểm',
            'x_key' => 'label',
            'series' => [
                ['key' => 'average', 'label' => 'Trung bình', 'unit' => 'điểm'],
                ['key' => 'latest', 'label' => 'Gần nhất', 'unit' => 'điểm'],
            ],
            'data' => $data,
            'summary' => [],
            'empty' => false,
            'lower_is_better' => false,
            'action' => [
                'label' => 'Xem báo cáo chi tiết',
                'url' => '/practice/review',
            ],
        ];
    }

    private function emptyArtifact(string $metric, string $chartType): array
    {
        $definition = $this->metricDefinition($metric);

        return [
            'type' => 'presentation_stats',
            'chart_type' => $metric === 'radar' ? 'radar' : (in_array($chartType, ['line', 'bar', 'table'], true) ? $chartType : 'line'),
            'metric' => $metric,
            'title' => $definition['title'],
            'subtitle' => 'Bạn chưa có phiên thuyết trình nào đã hoàn thành',
            'unit' => $definition['unit'],
            'x_key' => 'label',
            'series' => [[
                'key' => 'value',
                'label' => $definition['label'],
                'unit' => $definition['unit'],
            ]],
            'data' => [],
            'summary' => [],
            'empty' => true,
            'lower_is_better' => $definition['lower_is_better'],
            'empty_message' => 'Bạn chưa có phiên thuyết trình nào đã chấm xong. Hãy bắt đầu luyện tập để xem thống kê nhé!',
            'action' => [
                'label' => 'Bắt đầu luyện thuyết trình',
                'url' => '/practice/setup',
            ],
        ];
    }

    /**
     * @return array{label: string, unit: string, title: string, lower_is_better: bool}
     */
    private function metricDefinition(string $metric): array
    {
        return match ($metric) {
            'wpm' => ['label' => 'Tốc độ nói', 'unit' => 'từ/phút', 'title' => 'Tốc độ nói khi thuyết trình', 'lower_is_better' => false],
            'fillers' => ['label' => 'Số từ đệm', 'unit' => 'từ', 'title' => 'Số từ đệm khi thuyết trình', 'lower_is_better' => true],
            'eye_contact' => ['label' => 'Giao tiếp mắt', 'unit' => '%', 'title' => 'Tỉ lệ giao tiếp mắt', 'lower_is_better' => false],
            'posture' => ['label' => 'Tư thế', 'unit' => 'điểm', 'title' => 'Điểm tư thế', 'lower_is_better' => false],
            'slide_coverage' => ['label' => 'Độ phủ slide', 'unit' => 'điểm', 'title' => 'Độ phủ nội dung slide', 'lower_is_better' => false],
            'radar' => ['label' => 'Năng lực thuyết trình', 'unit' => 'điểm', 'title' => 'Biểu đồ năng lực thuyết trình', 'lower_is_better' => false],
            default => ['label' => 'Điểm tổng', 'unit' => 'điểm', 'title' => 'Điểm thuyết trình', 'lower_is_better' => false],
        };
    }

    private function rawValue(PresentationSession $session, string $metric): int|float|null
    {
        return match ($metric) {
            'wpm' => $session->words_per_minute,
            'fillers' => $session->fillers_count,
            'eye_contact' => $session->eye_contact_percent,
            'posture' => $session->posture_score,
            'slide_coverage' => $session->slide_coverage_score,
            default => $session->overall_score,
        };
    }

    /**
     * @return array{eye_contact: float, posture: float, slide_coverage: float, speech_pace_score: float, fluency_score: float}
     */
    private function toRadarScores(PresentationSession $session): array
    {
        $eyeContact = (float) $session->eye_contact_percent;
        $posture = (float) $session->posture_score;
        $slideCoverage = (float) ($session->slide_coverage_score ?? 0);
        $wpm = (float) ($session->words_per_minute ?? 0);
        $fillers = (float) ($session->fillers_count ?? 0);

        if ($wpm <= 0) {
            $paceScore = 0.0;
        } elseif ($wpm >= 115 && $wpm <= 135) {
            $paceScore = 95.0;
        } else {
            $paceScore = max(30.0, min(90.0, round(100.0 - abs($wpm - 125.0) * 1.5, 1)));
        }

        $fluencyScore = max(20.0, min(100.0, round(100.0 - $fillers * 8.0, 1)));

        return [
            'eye_contact' => $this->clampPercentage($eyeContact),
            'posture' => $this->clampPercentage($posture),
            'slide_coverage' => $this->clampPercentage($slideCoverage),
            'speech_pace_score' => $paceScore,
            'fluency_score' => $fluencyScore,
        ];
    }

    private function clampPercentage(float $value): float
    {
        return max(0.0, min(100.0, round($value, 1)));
    }

    /**
     * Build a compact, exact-data context block for the language model.
     */
    private function buildContext(array $artifact): string
    {
        $lines = [
            'SỐ LIỆU THỐNG KÊ THUYẾT TRÌNH CỦA NGƯỜI HỌC (do hệ thống tính toán chính xác, hãy dùng đúng các số này, KHÔNG tự tính lại hoặc bịa thêm):',
            '- Tiêu đề: '.$artifact['title'],
            '- Loại biểu đồ: '.$artifact['chart_type'],
        ];

        if (! empty($artifact['summary'])) {
            foreach ($artifact['summary'] as $item) {
                $lines[] = '- '.$item['label'].': '.$item['value'];
            }
        }

        if (($artifact['chart_type'] ?? '') === 'radar') {
            foreach ($artifact['data'] as $point) {
                $lines[] = sprintf('- %s: trung bình %.1f/100, gần nhất %.1f/100', $point['label'], $point['average'], $point['latest']);
            }
        } else {
            $points = [];
            foreach (array_slice($artifact['data'], -10) as $point) {
                $points[] = $point['label'].': '.$this->formatNumber((float) $point['value']).' '.$artifact['unit'];
            }
            if ($points !== []) {
                $lines[] = '- Dữ liệu theo phiên: '.implode('; ', $points);
            }
        }

        if (! empty($artifact['lower_is_better'])) {
            $lines[] = '- Lưu ý: chỉ số này càng thấp càng tốt.';
        }

        return implode("\n", $lines);
    }

    private function formatValue(float $value, string $unit): string
    {
        return $this->formatNumber($value).' '.$unit;
    }

    private function formatNumber(float $value): string
    {
        $rounded = round($value, 1);

        if (floor($rounded) === $rounded) {
            return number_format($rounded, 0, ',', '.');
        }

        return rtrim(rtrim(number_format($rounded, 1, ',', '.'), '0'), ',');
    }
}
