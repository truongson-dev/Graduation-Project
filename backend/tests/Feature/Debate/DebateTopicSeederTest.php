<?php

use App\Models\DebateTopic;
use App\Support\CommunityTextHelper;
use Database\Seeders\DebateTopicSeeder;

it('seeds a balanced bilingual bank of debate topics idempotently', function () {
    $this->seed(DebateTopicSeeder::class);

    $topics = DebateTopic::query()->get();

    expect($topics->count())->toBeGreaterThanOrEqual(30)
        ->and($topics->where('language', 'vi')->count())->toBeGreaterThanOrEqual(15)
        ->and($topics->where('language', 'en')->count())->toBeGreaterThanOrEqual(15);

    foreach (['vi', 'en'] as $language) {
        $languageTopics = $topics->where('language', $language);

        expect($languageTopics->pluck('difficulty')->unique()->sort()->values()->all())
            ->toBe(['easy', 'hard', 'medium'])
            ->and($languageTopics->every(fn (DebateTopic $topic): bool => filled($topic->category)))
            ->toBeTrue();

        $normalizedTitles = $languageTopics
            ->map(fn (DebateTopic $topic): string => CommunityTextHelper::normalizeForSearch($topic->title));

        expect($normalizedTitles->unique()->count())->toBe($normalizedTitles->count());
    }

    $this->seed(DebateTopicSeeder::class);

    expect(DebateTopic::query()->count())->toBe($topics->count());
});
