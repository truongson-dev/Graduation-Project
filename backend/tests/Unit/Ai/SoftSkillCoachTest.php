<?php

use App\Ai\Agents\SoftSkillCoach;
use Laravel\Ai\Attributes\CacheInstructions;
use Laravel\Ai\Gateway\TextGenerationOptions;

it('enables instruction caching for the coach agent', function () {
    $options = TextGenerationOptions::forAgent(new SoftSkillCoach);

    expect($options->cacheInstructions)->toBeInstanceOf(CacheInstructions::class);
});
