<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('user_gamification', function (Blueprint $table): void {
            $table->decimal('xp_multiplier', 3, 2)->default(1.00)->after('total_xp');
        });
    }

    public function down(): void
    {
        Schema::table('user_gamification', function (Blueprint $table): void {
            $table->dropColumn('xp_multiplier');
        });
    }
};
