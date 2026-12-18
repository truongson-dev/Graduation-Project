<?php

namespace App\Console\Commands;

use App\Services\Ai\Rag\KnowledgeIndexer;
use Illuminate\Console\Command;

class IndexKnowledgeBaseCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'rag:index {--fresh : Xoá toàn bộ chỉ mục cũ trước khi đánh chỉ mục lại}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Đánh chỉ mục nội dung khóa học đã xuất bản và FAQ vào kho tri thức RAG';

    /**
     * Execute the console command.
     */
    public function handle(KnowledgeIndexer $indexer): int
    {
        $stats = $indexer->indexAll((bool) $this->option('fresh'));

        $this->info("Đã đánh chỉ mục {$stats['sources']} nguồn, lưu {$stats['chunks']} đoạn tri thức.");

        if ($stats['embedding_failed']) {
            $this->warn('Không tạo được embedding cho một số đoạn; đã lưu để tìm kiếm bằng từ khoá.');
        } else {
            $this->line("Số đoạn được tạo embedding mới: {$stats['embedded']}.");
        }

        return self::SUCCESS;
    }
}
