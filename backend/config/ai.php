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
        'enabled' => (bool) env('AI_CHAT_ENABLED', true),
        'max_input_chars' => (int) env('AI_CHAT_MAX_INPUT_CHARS', 2000),
        'max_output_tokens' => (int) env('AI_CHAT_MAX_OUTPUT_TOKENS', 1500),
        'max_history_messages' => (int) env('AI_CHAT_MAX_HISTORY_MESSAGES', 12),
        'fallback_model' => env('AI_CHAT_FALLBACK_MODEL', 'gemini-4-hydrogen'),
        'canary' => env('AI_CHAT_CANARY', 'SKS-CANARY-7f3a9c1e'),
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
        'top_k' => (int) env('AI_RAG_TOP_K', 5),
        'min_similarity' => (float) env('AI_RAG_MIN_SIMILARITY', 0.35),
        'keyword_threshold' => (float) env('AI_RAG_KEYWORD_THRESHOLD', 0.3),
        'max_context_chars' => (int) env('AI_RAG_MAX_CONTEXT_CHARS', 6000),
        'max_per_source' => (int) env('AI_RAG_MAX_PER_SOURCE', 2),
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
            'cache' => false,
            'store' => env('CACHE_STORE', 'database'),
            'individually' => true,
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
                    'default' => env('GEMINI_TEXT_MODEL', 'gemini-3.5-flash-lite'),
                    'cheapest' => env('GEMINI_CHEAPEST_MODEL', 'gemini-3.5-flash-lite'),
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
            'store' => env('OPENAI_STORE', true),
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
