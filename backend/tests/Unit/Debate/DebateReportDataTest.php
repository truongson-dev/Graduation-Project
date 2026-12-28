<?php

use App\Data\Ai\DebateReportData;
use App\Support\DebateConfig;

it('normalizes structured debate report data and computes the criterion total', function () {
    $data = DebateReportData::fromStructured([
        'summary' => 'Tổng quan phiên tranh biện.',
        'criteria' => [
            'logic_structure' => ['score' => 30, 'comment' => 'Rất rõ ràng.'],
            'evidence' => ['score' => -4, 'comment' => 'Thiếu dẫn chứng.'],
            'rebuttal' => ['score' => 14.6, 'comment' => 'Phản biện ổn.'],
            'expression' => ['score' => 20, 'comment' => 'Diễn đạt tốt.'],
        ],
        'strengths' => ['A', 'B'],
        'improvements' => ['C', 'D'],
        'actionable_tips' => ['E', 'F'],
        'turn_comments' => [
            ['turn_index' => 1, 'quote' => 'Trích dẫn', 'highlight' => 'Điểm sáng.', 'suggestion' => 'Gợi ý.'],
        ],
        'fallacies' => [
            ['turn_index' => 3, 'type' => 'ngụy biện', 'quote' => 'Trích dẫn', 'explanation' => 'Giải thích.', 'fix' => 'Cách sửa.'],
        ],
        'rewrite_suggestion' => 'Viết lại mạnh hơn.',
        'time_management_comment' => 'Quản lý thời gian tốt.',
    ]);

    expect($data->criteria['logic_structure']['score'])->toBe(25)
        ->and($data->criteria['evidence']['score'])->toBe(0)
        ->and($data->criteria['rebuttal']['score'])->toBe(15)
        ->and($data->criteria['expression']['score'])->toBe(20)
        ->and($data->overallScore())->toBe(60)
        ->and($data->strengths)->toBe(['A', 'B'])
        ->and($data->turn_comments)->toHaveCount(1)
        ->and($data->fallacies[0]['type'])->toBe('ngụy biện');
});

it('rejects malformed structured debate report data', function () {
    expect(fn () => DebateReportData::fromStructured([]))
        ->toThrow(RuntimeException::class);

    expect(fn () => DebateReportData::fromStructured([
        'summary' => 'Thiếu tiêu chí',
        'criteria' => [],
    ]))->toThrow(RuntimeException::class);

    expect(fn () => DebateReportData::fromStructured([
        'summary' => 'Sai kiểu điểm',
        'criteria' => [
            'logic_structure' => ['score' => 'không phải số', 'comment' => 'x'],
            'evidence' => ['score' => 10, 'comment' => 'x'],
            'rebuttal' => ['score' => 10, 'comment' => 'x'],
            'expression' => ['score' => 10, 'comment' => 'x'],
        ],
    ]))->toThrow(RuntimeException::class);
});

it('assigns score bands at the configured boundaries', function () {
    expect(DebateConfig::bandForScore(0)['key'])->toBe('needs_foundation')
        ->and(DebateConfig::bandForScore(39)['key'])->toBe('needs_foundation')
        ->and(DebateConfig::bandForScore(40)['key'])->toBe('developing')
        ->and(DebateConfig::bandForScore(59)['key'])->toBe('developing')
        ->and(DebateConfig::bandForScore(60)['key'])->toBe('good')
        ->and(DebateConfig::bandForScore(74)['key'])->toBe('good')
        ->and(DebateConfig::bandForScore(75)['key'])->toBe('strong')
        ->and(DebateConfig::bandForScore(89)['key'])->toBe('strong')
        ->and(DebateConfig::bandForScore(90)['key'])->toBe('excellent')
        ->and(DebateConfig::bandForScore(100)['key'])->toBe('excellent')
        ->and(DebateConfig::bandForScore(100)['label'])->toBe('Xuất sắc');
});
