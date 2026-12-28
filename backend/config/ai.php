<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Default AI Provider Names
    |--------------------------------------------------------------------------
    |
    | Here you may specify which of the AI providers below should be the
    | default for AI operations when no explicit provider is provided
    | for the operation. This should be any provider defined below.
    |
    */

    'default' => env('AI_PROVIDER', 'gemini'),
    'default_for_images' => 'gemini',
    'default_for_audio' => 'openai',
    'default_for_transcription' => 'openai',
    'default_for_embeddings' => 'openai',
    'default_for_reranking' => 'cohere',
    'default_for_classification' => env('AI_CLASSIFICATION_PROVIDER', 'gemini-decisions'),

    /*
    |--------------------------------------------------------------------------
    | Preflight Guardrail
    |--------------------------------------------------------------------------
    |
    | Fast non-generative classification gate used to detect prompt injection,
    | spam, and out-of-scope inputs before invoking generative agents.
    |
    */

    'preflight' => [
        'enabled' => (bool) env('AI_PREFLIGHT_ENABLED', true),
        'provider' => env('AI_PREFLIGHT_PROVIDER', 'gemini-decisions'),
        'timeout' => (int) env('AI_PREFLIGHT_TIMEOUT', 3),
        'injection_threshold' => (float) env('AI_PREFLIGHT_INJECTION_THRESHOLD', 0.85),
    ],

    /*
    |--------------------------------------------------------------------------
    | Chat Safety & Limits
    |--------------------------------------------------------------------------
    |
    | Operational guardrails for the learner assistant: kill switch, input/output
    | size caps, history trimming, and the internal marker used to detect
    | system instruction leakage in generated output.
    |
    */

    'chat' => [
        'provider' => env('AI_CHAT_PROVIDER'),
        'enabled' => (bool) env('AI_CHAT_ENABLED', true),
        'stats_template_enabled' => (bool) env('AI_CHAT_STATS_TEMPLATE_ENABLED', true),
        'max_input_chars' => (int) env('AI_CHAT_MAX_INPUT_CHARS', 2000),
        'max_output_tokens' => (int) env('AI_CHAT_MAX_OUTPUT_TOKENS', 500),
        'max_history_messages' => (int) env('AI_CHAT_MAX_HISTORY_MESSAGES', 6),
        'fallback_model' => env('AI_CHAT_FALLBACK_MODEL', 'gemini-3.5-flash-lite'),
        'fallbacks' => [
            'openai' => env('OPENAI_CHAT_FALLBACK_MODEL'),
            'anthropic' => env('ANTHROPIC_CHAT_FALLBACK_MODEL'),
            'deepseek' => env('DEEPSEEK_CHAT_FALLBACK_MODEL'),
        ],
        'canary' => env('AI_CHAT_CANARY', 'SKS-CANARY-7f3a9c1e'),
        'response_cache' => [
            'enabled' => (bool) env('AI_CHAT_RESPONSE_CACHE_ENABLED', true),
            'ttl' => (int) env('AI_CHAT_RESPONSE_CACHE_TTL', 60 * 60 * 24 * 7),
            'version' => (int) env('AI_CHAT_RESPONSE_CACHE_VERSION', 1),
            'store' => env('AI_CHAT_RESPONSE_CACHE_STORE'),
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Debate Practice
    |--------------------------------------------------------------------------
    |
    | AI opponent and judge configuration for one-on-one debate sessions.
    |
    */

    'debate' => [
        'enabled' => (bool) env('AI_DEBATE_ENABLED', true),
        'provider' => env('AI_DEBATE_PROVIDER'),
        'model' => env('AI_DEBATE_MODEL'),
        'fallback_model' => env('AI_DEBATE_FALLBACK_MODEL', 'gemini-3.5-flash-lite'),
        'opponent_max_output_tokens' => (int) env('AI_DEBATE_OPPONENT_MAX_OUTPUT_TOKENS', 450),
        'opponent_timeout_seconds' => (int) env('AI_DEBATE_OPPONENT_TIMEOUT_SECONDS', 120),
        'max_history_messages' => (int) env('AI_DEBATE_MAX_HISTORY_MESSAGES', 6),
        'fallbacks' => [
            'openai' => env('OPENAI_DEBATE_FALLBACK_MODEL'),
            'anthropic' => env('ANTHROPIC_DEBATE_FALLBACK_MODEL'),
            'deepseek' => env('DEEPSEEK_DEBATE_FALLBACK_MODEL'),
        ],
        'judge_provider' => env('AI_DEBATE_JUDGE_PROVIDER'),
        'judge_model' => env('AI_DEBATE_JUDGE_MODEL'),
        'judge_timeout_seconds' => (int) env('AI_DEBATE_JUDGE_TIMEOUT_SECONDS', 180),
        'prompt_version' => env('AI_DEBATE_PROMPT_VERSION', 'debate-v1'),
        'rubric_version' => env('AI_DEBATE_RUBRIC_VERSION', 'debate-rubric-v1'),
    ],

    'conversations' => [
        'generate_title' => false,
    ],

    /*
    |--------------------------------------------------------------------------
    | Retrieval Augmented Generation (RAG)
    |--------------------------------------------------------------------------
    |
    | Embedding provider/model are intentionally optional and read from the
    | environment so they can be chosen later. When the provider is not
    | configured the retriever falls back to keyword search only.
    |
    */

    'rag' => [
        'enabled' => (bool) env('AI_RAG_ENABLED', true),
        'auto_index' => (bool) env('AI_RAG_AUTO_INDEX', true),
        'embedding' => [
            'provider' => env('AI_RAG_EMBEDDING_PROVIDER'),
            'model' => env('AI_RAG_EMBEDDING_MODEL'),
            'dimensions' => (int) env('AI_RAG_EMBEDDING_DIMENSIONS', 1536),
            'timeout' => (int) env('AI_RAG_EMBEDDING_TIMEOUT', 15),
            'batch_size' => (int) env('AI_RAG_EMBEDDING_BATCH_SIZE', 20),
        ],
        'chunk_size' => (int) env('AI_RAG_CHUNK_SIZE', 1200),
        'chunk_overlap' => (int) env('AI_RAG_CHUNK_OVERLAP', 150),
        'top_k' => (int) env('AI_RAG_TOP_K', 3),
        'min_similarity' => (float) env('AI_RAG_MIN_SIMILARITY', 0.35),
        'keyword_threshold' => (float) env('AI_RAG_KEYWORD_THRESHOLD', 0.3),
        'relative_score_threshold' => (float) env('AI_RAG_RELATIVE_SCORE_THRESHOLD', 0.6),
        'max_context_chars' => (int) env('AI_RAG_MAX_CONTEXT_CHARS', 3500),
        'max_per_source' => (int) env('AI_RAG_MAX_PER_SOURCE', 1),
        'stats_max_sessions' => (int) env('AI_RAG_STATS_MAX_SESSIONS', 30),
    ],

    /*
    |--------------------------------------------------------------------------
    | Caching
    |--------------------------------------------------------------------------
    |
    | Below you may configure caching strategies for AI related operations
    | such as embedding generation. You are free to adjust these values
    | based on your application's available caching stores and needs.
    |
    */

    'caching' => [
        'embeddings' => [
            'cache' => (bool) env('AI_CACHE_EMBEDDINGS', true),
            'store' => env('CACHE_STORE', 'database'),
            'individually' => true,
            'seconds' => (int) env('AI_CACHE_EMBEDDINGS_SECONDS', 60 * 60 * 24 * 30),
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Usage & Cost Tracking
    |--------------------------------------------------------------------------
    |
    | USD prices per 1M tokens used to estimate the cost of each AI call in
    | the "ai_usage" log entry. Update these when provider pricing changes.
    |
    */

    'usage' => [
        'retention_days' => (int) env('AI_USAGE_RETENTION_DAYS', 90),
        'audio_tokens_per_second' => (int) env('AI_USAGE_AUDIO_TOKENS_PER_SECOND', 32),
        'pricing' => [
            'gemini' => [
                'gemini-3.5-flash-lite' => ['input' => 0.30, 'output' => 2.50, 'cache_read' => 0.03],
                'gemini-3.1-flash-lite' => ['input' => 0.25, 'output' => 1.50, 'cache_read' => 0.025],
                'gemini-4-hydrogen' => ['input' => 1.50, 'output' => 7.50, 'cache_read' => 0.15],
                'gemini-decision-2' => ['input' => 0.10, 'output' => 0.0, 'cache_read' => 0.01],
                'gemini-embedding-2' => ['input' => 0.20, 'output' => 0.0],
            ],
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | AI Providers
    |--------------------------------------------------------------------------
    |
    | Below are each of your AI providers defined for this application. Each
    | represents an AI provider and API key combination which can be used
    | to perform tasks like text, image, and audio creation via agents.
    |
    */

    'providers' => [
        'anthropic' => [
            'driver' => 'anthropic',
            'key' => env('ANTHROPIC_API_KEY'),
            'url' => env('ANTHROPIC_URL', 'https://api.anthropic.com/v1'),
            'models' => [
                'text' => [
                    'default' => env('ANTHROPIC_TEXT_MODEL', 'claude-haiku-5-5'),
                    'cheapest' => env('ANTHROPIC_CHEAPEST_MODEL', 'claude-haiku-5-5'),
                ],
            ],
        ],

        'azure' => [
            'driver' => 'azure',
            'key' => env('AZURE_OPENAI_API_KEY'),
            'url' => env('AZURE_OPENAI_URL'),
            'api_version' => env('AZURE_OPENAI_API_VERSION', '2025-04-01-preview'),
            'deployment' => env('AZURE_OPENAI_DEPLOYMENT', 'gpt-6-sol'),
            'embedding_deployment' => env('AZURE_OPENAI_EMBEDDING_DEPLOYMENT', 'text-embedding-3-small'),
            'image_deployment' => env('AZURE_OPENAI_IMAGE_DEPLOYMENT', 'gpt-image-2.5-flare'),
            'store' => env('AZURE_OPENAI_STORE', true),
        ],

        'bedrock' => [
            'driver' => 'bedrock',
            'region' => env('AWS_BEDROCK_REGION', 'us-east-1'),
            'key' => env('AWS_BEARER_TOKEN_BEDROCK'),
            'access_key_id' => env('AWS_ACCESS_KEY_ID'),
            'secret_access_key' => env('AWS_SECRET_ACCESS_KEY'),
            'session_token' => env('AWS_SESSION_TOKEN'),
            'use_default_credential_provider' => env('AWS_USE_DEFAULT_CREDENTIALS', true),
            'assume_role' => [
                'arn' => env('AWS_BEDROCK_ASSUME_ROLE_ARN'),
                'session_name' => env('AWS_BEDROCK_ASSUME_ROLE_SESSION_NAME'),
                'duration_seconds' => env('AWS_BEDROCK_ASSUME_ROLE_DURATION_SECONDS'),
                'external_id' => env('AWS_BEDROCK_ASSUME_ROLE_EXTERNAL_ID'),
            ],
        ],

        'cohere' => [
            'driver' => 'cohere',
            'key' => env('COHERE_API_KEY'),
        ],

        'deepseek' => [
            'driver' => 'deepseek',
            'key' => env('DEEPSEEK_API_KEY'),
            'models' => [
                'text' => [
                    'default' => env('DEEPSEEK_TEXT_MODEL', 'deepseek-flash'),
                    'cheapest' => env('DEEPSEEK_CHEAPEST_MODEL', 'deepseek-flash'),
                ],
            ],
        ],

        'eleven' => [
            'driver' => 'eleven',
            'key' => env('ELEVENLABS_API_KEY'),
        ],

        'gemini' => [
            'driver' => 'gemini',
            'key' => env('GEMINI_API_KEY'),
            'url' => env('GEMINI_URL', 'https://generativelanguage.googleapis.com/v1beta/'),
            'models' => [
                'text' => [
                    'default' => env('GEMINI_TEXT_MODEL', 'gemini-3.1-flash-lite'),
                    'cheapest' => env('GEMINI_CHEAPEST_MODEL', 'gemini-3.1-flash-lite'),
                ],
            ],
        ],

        'gemini-decisions' => [
            'driver' => 'gemini-decisions',
            'key' => env('GEMINI_DECISIONS_API_KEY'),
            'url' => env('GEMINI_URL', 'https://generativelanguage.googleapis.com/v1beta/'),
            'models' => [
                'classification' => [
                    'default' => env('GEMINI_DECISION_MODEL', 'gemini-decision-2'),
                ],
            ],
        ],

        'groq' => [
            'driver' => 'groq',
            'key' => env('GROQ_API_KEY'),
        ],

        'jina' => [
            'driver' => 'jina',
            'key' => env('JINA_API_KEY'),
        ],

        'mistral' => [
            'driver' => 'mistral',
            'key' => env('MISTRAL_API_KEY'),
        ],

        'ollama' => [
            'driver' => 'ollama',
            'key' => env('OLLAMA_API_KEY', ''),
            'url' => env('OLLAMA_URL', 'http://localhost:11434'),
        ],

        'openai' => [
            'driver' => 'openai',
            'key' => env('OPENAI_API_KEY'),
            'url' => env('OPENAI_URL', 'https://api.openai.com/v1'),
            'store' => env('OPENAI_STORE', false),
            'models' => [
                'text' => [
                    'default' => env('OPENAI_TEXT_MODEL', 'gpt-6-luna'),
                    'cheapest' => env('OPENAI_CHEAPEST_MODEL', 'gpt-6-luna'),
                ],
            ],
        ],

        'openai-compatible' => [
            'driver' => 'openai-compatible',
            'url' => env('OPENAI_COMPATIBLE_URL'),
            'key' => env('OPENAI_COMPATIBLE_API_KEY'),
        ],

        'openrouter' => [
            'driver' => 'openrouter',
            'key' => env('OPENROUTER_API_KEY'),
        ],

        'typesafe' => [
            'driver' => 'typesafe',
            'key' => env('TYPESAFE_API_KEY'),
        ],

        'voyageai' => [
            'driver' => 'voyageai',
            'key' => env('VOYAGEAI_API_KEY'),
        ],

        'xai' => [
            'driver' => 'xai',
            'key' => env('XAI_API_KEY'),
        ],
    ],

];
