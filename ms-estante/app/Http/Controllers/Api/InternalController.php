<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\OpinionResource;
use App\Models\Opinion;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Rotas de serviço para serviço, consumidas pelo ms-social.
 * Protegidas pelo middleware "internal" (cabeçalho X-Internal-Token).
 */
class InternalController extends Controller
{
    /** Artistas e gêneros da estante, base do cálculo de compatibilidade. */
    public function taste(User $user): JsonResponse
    {
        $discs = $user->discs()->get(['artist', 'genre']);

        return response()->json([
            'user_id' => $user->id,
            'name' => $user->name,
            'discs_count' => $discs->count(),
            'artists' => $discs->pluck('artist')->filter()->unique()->values(),
            'genres' => $discs->pluck('genre')->filter()->unique()->values(),
        ]);
    }

    /** Dados básicos de vários usuários de uma vez: ?ids=1,2,3 */
    public function users(Request $request): JsonResponse
    {
        $ids = $this->parseIds($request->input('ids'));

        return response()->json([
            'data' => User::whereKey($ids)->get(['id', 'name', 'avatar_url']),
        ]);
    }

    /** Opiniões mais recentes de um conjunto de usuários (o feed): ?user_ids=1,2&limit=30 */
    public function opinions(Request $request): AnonymousResourceCollection
    {
        $request->validate(['limit' => ['nullable', 'integer', 'between:1,100']]);

        $opinions = Opinion::query()
            ->with(['user', 'disc'])
            ->whereIn('user_id', $this->parseIds($request->input('user_ids')))
            ->latest()
            ->limit($request->integer('limit', 30))
            ->get();

        return OpinionResource::collection($opinions);
    }

    /** @return list<int> */
    private function parseIds(?string $raw): array
    {
        return collect(explode(',', (string) $raw))
            ->map(fn ($id) => (int) trim($id))
            ->filter(fn ($id) => $id > 0)
            ->unique()
            ->take(200)
            ->values()
            ->all();
    }
}
