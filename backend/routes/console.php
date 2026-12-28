<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('presentation:check-stuck')->everyFiveMinutes()->withoutOverlapping();
Schedule::command('debate:close-stale')->everyFiveMinutes()->withoutOverlapping();
Schedule::command('debate:check-stuck')->everyFiveMinutes()->withoutOverlapping();
Schedule::command('tournament:settle-weekly')
    ->weeklyOn(1, '00:05')
    ->timezone((string) config('app.learning_timezone', 'Asia/Ho_Chi_Minh'))
    ->withoutOverlapping();
Schedule::command('sanctum:prune-expired --hours=24')->daily();
Schedule::command('auth:prune-expired')->daily();
Schedule::command('ai:prune-usage')->daily();
