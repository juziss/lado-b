<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreDiscRequest;
use App\Http\Requests\UpdateDiscRequest;
use App\Http\Resources\DiscResource;
use App\Models\Disc;
use App\Services\DeezerClient;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/** Discos da estante do usuário autenticado. */
class DiscController extends Controller
{
    private const SORTS = [
        'recent' => ['created_at', 'desc'],
        'rating' => ['rating', 'desc'],
        'title' => ['title', 'asc'],
        'artist' => ['artist', 'asc'],
    ];

    public function __construct(private readonly DeezerClient $deezer) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'genre' => ['nullable', 'string', 'max:100'],
            'favorite' => ['nullable', 'boolean'],
            'deezer_album_id' => ['nullable', 'integer'],
            'sort' => ['nullable', Rule::in(array_keys(self::SORTS))],
            'per_page' => ['nullable', 'integer', 'between:1,100'],
        ]);

        [$column, $direction] = self::SORTS[$request->input('sort', 'recent')];

        $discs = $request->user()->discs()
            ->search($request->input('search'))
            ->when($request->filled('genre'), fn ($q) => $q->where('genre', $request->input('genre')))
            ->when($request->has('favorite'), fn ($q) => $q->where('favorite', $request->boolean('favorite')))
            ->when($request->filled('deezer_album_id'), fn ($q) => $q->where('deezer_album_id', $request->integer('deezer_album_id')))
            ->withCount('opinions')
            ->orderBy($column, $direction)
            ->paginate($request->integer('per_page', 50));

        return DiscResource::collection($discs);
    }

    public function store(StoreDiscRequest $request): JsonResponse
    {
        $data = $request->validated();

        // Completa com o Deezer o que o cliente não mandou.
        if (empty($data['title']) || empty($data['artist']) || empty($data['genre']) || empty($data['cover_url'])) {
            $album = $this->deezer->album((int) $data['deezer_album_id']);

            $data['title'] ??= $album['title'];
            $data['artist'] ??= $album['artist'];
            $data['genre'] ??= $album['genres'][0] ?? null;
            $data['cover_url'] ??= $album['cover_big'] ?? $album['cover'];
        }

        $disc = $request->user()->discs()->create($data);

        return (new DiscResource($disc->refresh()))->response()->setStatusCode(201);
    }

    public function show(Disc $disc): DiscResource
    {
        return new DiscResource($disc->load('user')->loadCount('opinions'));
    }

    public function update(UpdateDiscRequest $request, Disc $disc): DiscResource
    {
        $disc->update($request->validated());

        return new DiscResource($disc);
    }

    public function destroy(Disc $disc): Response
    {
        Gate::authorize('delete', $disc);

        $disc->delete();

        return response()->noContent();
    }
}
