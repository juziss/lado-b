<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Protege as rotas /api/internal/*, usadas só pelo ms-social.
 * Exige o cabeçalho X-Internal-Token igual a INTERNAL_API_TOKEN.
 * (O gateway também bloqueia esse prefixo para quem vem de fora.)
 */
class EnsureInternalToken
{
    public function handle(Request $request, Closure $next): Response
    {
        $expected = (string) config('services.internal.token');
        $given = (string) $request->header('X-Internal-Token');

        if ($expected === '' || ! hash_equals($expected, $given)) {
            return response()->json(['message' => 'Acesso interno negado.'], 403);
        }

        return $next($request);
    }
}
