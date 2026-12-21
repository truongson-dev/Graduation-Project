<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('ai_usage_logs', function (Blueprint $table): void {
            $table->id();
            $table->string('request_id', 36)->nullable();
            $table->string('feature', 40);
            $table->string('component', 48);
            $table->string('provider', 32)->nullable();
            $table->string('model', 96)->nullable();
            $table->string('status', 16)->default('success');
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedBigInteger('input_tokens')->default(0);
            $table->unsignedBigInteger('output_tokens')->default(0);
            $table->unsignedBigInteger('cache_read_input_tokens')->default(0);
            $table->unsignedBigInteger('cache_write_input_tokens')->default(0);
            $table->unsignedBigInteger('reasoning_tokens')->default(0);
            $table->decimal('estimated_cost_usd', 14, 8)->nullable();
            $table->unsignedInteger('latency_ms')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index('request_id');
            $table->index('created_at');
            $table->index(['feature', 'created_at']);
            $table->index(['component', 'created_at']);
            $table->index(['user_id', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ai_usage_logs');
    }
};
