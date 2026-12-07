<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\AvatarController;
use App\Http\Controllers\Api\DeezerController;
use App\Http\Controllers\Api\DiscController;
use App\Http\Controllers\Api\InternalController;
use App\Http\Controllers\Api\OpinionController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\HealthController;
use Illuminate\Support\Facades\Route;

/*
| Todas as rotas abaixo ficam sob /api.
| Pelo gateway: /api/estante/... -> ms-estante /api/...
*/

Route::get('/health', HealthController::class);

// ---------- Autenticação ----------
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:register');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);
    });
});

// ---------- Rotas autenticadas ----------
Route::middleware('auth:sanctum')->group(function () {
    // Deezer (proxy com cache)
    Route::prefix('deezer')->middleware('throttle:60,1')->group(function () {
        Route::get('/search', [DeezerController::class, 'search']);
        Route::get('/albums/{id}', [DeezerController::class, 'album'])->whereNumber('id');
        Route::get('/albums/{id}/tracks', [DeezerController::class, 'tracks'])->whereNumber('id');
    });

    // Estante e opiniões
    Route::apiResource('discs', DiscController::class);
    Route::apiResource('opinions', OpinionController::class);

    // Foto de perfil (Supabase Storage)
    Route::post('/me/avatar', [AvatarController::class, 'store'])->middleware('throttle:10,1');
    Route::delete('/me/avatar', [AvatarController::class, 'destroy']);

    // Perfis públicos
    Route::get('/users', [UserController::class, 'index']);
    Route::get('/users/{user}', [UserController::class, 'show']);
    Route::get('/users/{user}/discs', [UserController::class, 'discs']);
});

// ---------- Uso interno (ms-social). Bloqueado no gateway. ----------
Route::prefix('internal')->middleware('internal')->group(function () {
    Route::get('/users', [InternalController::class, 'users']);
    Route::get('/users/{user}/taste', [InternalController::class, 'taste']);
    Route::get('/opinions', [InternalController::class, 'opinions']);
});
