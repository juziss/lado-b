<?php

namespace App\Providers;

use App\Services\DeezerClient;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\ServiceProvider;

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
    }
}
