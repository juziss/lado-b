<?php

namespace App\Providers;

use App\Services\DeezerClient;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(DeezerClient::class, fn () => new DeezerClient(
            baseUrl: config('services.deezer.url'),
            cacheSeconds: (int) config('services.deezer.cache_seconds'),
        ));
    }

    public function boot(): void
    {
        JsonResource::withoutWrapping();

        // Login: 10 tentativas por minuto para cada e-mail + IP. Assim, várias pessoas
        // na mesma rede (ex.: sala de aula) não dividem o mesmo limite.
        RateLimiter::for('login', fn (Request $request) => Limit::perMinute(10)->by(
            Str::lower((string) $request->input('email')).'|'.$request->ip()
        ));

        // Cadastro: 20 por minuto por IP.
        RateLimiter::for('register', fn (Request $request) => Limit::perMinute(20)->by($request->ip()));
    }
}
