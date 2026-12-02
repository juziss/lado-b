<?php

use App\Http\Controllers\HealthController;
use Illuminate\Support\Facades\Route;

Route::get('/', fn () => response()->json([
    'service' => 'ms-estante',
    'docs' => 'Veja o README na raiz do repositório.',
]));

Route::get('/health', HealthController::class);
