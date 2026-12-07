<?php

namespace App\Http\Controllers;

use App\Services\SupabaseStorage;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Throwable;

class HealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        try {
            DB::connection()->getPdo();
            DB::select('select 1');
            $database = 'ok';
        } catch (Throwable) {
            $database = 'down';
        }

        $ok = $database === 'ok';

        return response()->json([
            'status' => $ok ? 'ok' : 'degraded',
            'service' => 'ms-estante',
            'database' => $database,
            // Só diz se as chaves existem; não chama o Supabase a cada healthcheck.
            'supabase_storage' => app(SupabaseStorage::class)->isConfigured() ? 'configured' : 'not_configured',
            'time' => now()->toIso8601String(),
        ], $ok ? 200 : 503);
    }
}
