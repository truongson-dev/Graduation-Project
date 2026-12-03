<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('presentation:check-stuck')->everyFiveMinutes()->withoutOverlapping();
Schedule::command('tournament:settle-weekly')
    ->weeklyOn(1, '00:05')
    ->timezone((string) config('app.learning_timezone', 'Asia/Ho_Chi_Minh'))
    ->withoutOverlapping();
Schedule::command('sanctum:prune-expired --hours=24')->daily();
Schedule::command('auth:prune-expired')->daily();
