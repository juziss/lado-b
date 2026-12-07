<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'deezer' => [
        'url' => env('DEEZER_API_URL', 'https://api.deezer.com'),
        'cache_seconds' => (int) env('DEEZER_CACHE_SECONDS', 600),
    ],

    // Supabase Storage: fotos de perfil (avatares). A chave secreta fica só no servidor.
    'supabase' => [
        // Aceita também a URL copiada da tela "Data API" (que termina em /rest/v1/).
        'url' => ($url = env('SUPABASE_URL')) ? preg_replace('#/rest/v1/?$#', '', rtrim($url, '/')) : null,
        'service_key' => env('SUPABASE_SERVICE_KEY'),
        'bucket' => env('SUPABASE_AVATAR_BUCKET', 'avatars'),
    ],

    // Segredo compartilhado com o ms-social para as rotas /api/internal/*
    'internal' => [
        'token' => env('INTERNAL_API_TOKEN'),
    ],

];
