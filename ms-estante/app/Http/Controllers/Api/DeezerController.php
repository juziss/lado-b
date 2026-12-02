<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\DeezerSearchRequest;
use App\Services\DeezerClient;
use Illuminate\Http\JsonResponse;

/** Proxy da API do Deezer (o navegador não pode chamá-la direto por causa do CORS). */
class DeezerController extends Controller
{
    public function __construct(private readonly DeezerClient $deezer) {}

    public function search(DeezerSearchRequest $request): JsonResponse
    {
        return response()->json($this->deezer->searchAlbums(
            $request->string('q')->trim()->value(),
            $request->integer('limit', 20),
            $request->integer('index', 0),
        ));
    }

    public function album(int $id): JsonResponse
    {
        return response()->json($this->deezer->album($id));
    }

    public function tracks(int $id): JsonResponse
    {
        return response()->json(['data' => $this->deezer->albumTracks($id)]);
    }
}
