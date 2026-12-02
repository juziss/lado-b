<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreOpinionRequest;
use App\Http\Requests\UpdateOpinionRequest;
use App\Http\Resources\OpinionResource;
use App\Models\Opinion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class OpinionController extends Controller
{
    /**
     * Filtros: disc_id, user_id ou deezer_album_id (opiniões de todo mundo sobre um álbum).
     * Sem filtro, lista as opiniões do próprio usuário.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate([
            'disc_id' => ['nullable', 'integer'],
            'user_id' => ['nullable', 'integer'],
            'deezer_album_id' => ['nullable', 'integer'],
        ]);

        $hasFilter = $request->hasAny(['disc_id', 'user_id', 'deezer_album_id']);

        $opinions = Opinion::query()
            ->with(['user', 'disc'])
            ->when($request->filled('disc_id'), fn ($q) => $q->where('disc_id', $request->integer('disc_id')))
            ->when($request->filled('user_id'), fn ($q) => $q->where('user_id', $request->integer('user_id')))
            ->when($request->filled('deezer_album_id'), fn ($q) => $q->whereRelation(
                'disc', 'deezer_album_id', $request->integer('deezer_album_id')
            ))
            ->when(! $hasFilter, fn ($q) => $q->where('user_id', $request->user()->id))
            ->latest()
            ->paginate(30);

        return OpinionResource::collection($opinions);
    }

    public function store(StoreOpinionRequest $request): JsonResponse
    {
        $opinion = $request->user()->opinions()->create($request->validated());

        return (new OpinionResource($opinion->load(['user', 'disc'])))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Opinion $opinion): OpinionResource
    {
        return new OpinionResource($opinion->load(['user', 'disc']));
    }

    public function update(UpdateOpinionRequest $request, Opinion $opinion): OpinionResource
    {
        $opinion->update($request->validated());

        return new OpinionResource($opinion->load(['user', 'disc']));
    }

    public function destroy(Opinion $opinion): Response
    {
        Gate::authorize('delete', $opinion);

        $opinion->delete();

        return response()->noContent();
    }
}
