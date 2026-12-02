<?php

namespace App\Services;

use App\Exceptions\DeezerException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

/**
 * Cliente da API pública do Deezer (https://api.deezer.com).
 *
 * A API não libera CORS para o navegador, então o frontend passa por aqui.
 * As respostas são normalizadas (só os campos que usamos) e ficam em cache curto.
 */
class DeezerClient
{
    /** Código que o Deezer devolve, com HTTP 200, quando o recurso não existe. */
    private const ERROR_NO_DATA = 800;

    public function __construct(
        private readonly string $baseUrl,
        private readonly int $cacheSeconds,
        private readonly int $timeoutSeconds = 8,
    ) {}

    /** @return array{total:int, data:list<array<string,mixed>>} */
    public function searchAlbums(string $query, int $limit = 20, int $index = 0): array
    {
        $payload = $this->get('search/album', ['q' => $query, 'limit' => $limit, 'index' => $index]);

        return [
            'total' => (int) ($payload['total'] ?? 0),
            'data' => array_map($this->mapAlbumSummary(...), $payload['data'] ?? []),
        ];
    }

    /** @return array<string,mixed> */
    public function album(int $id): array
    {
        $album = $this->get("album/{$id}");

        return [
            ...$this->mapAlbumSummary($album),
            'genres' => array_column($album['genres']['data'] ?? [], 'name'),
            'release_date' => $album['release_date'] ?? null,
            'label' => $album['label'] ?? null,
            'duration' => $album['duration'] ?? null,
            'tracks' => array_map($this->mapTrack(...), $album['tracks']['data'] ?? []),
        ];
    }

    /** @return list<array<string,mixed>> */
    public function albumTracks(int $id): array
    {
        $payload = $this->get("album/{$id}/tracks", ['limit' => 100]);

        return array_map($this->mapTrack(...), $payload['data'] ?? []);
    }

    /** @return array<string,mixed> */
    private function get(string $path, array $query = []): array
    {
        $key = 'deezer:'.md5($path.'?'.http_build_query($query));

        // Falhas lançam exceção dentro do closure e, por isso, não vão para o cache.
        return Cache::remember($key, $this->cacheSeconds, function () use ($path, $query) {
            try {
                $response = Http::baseUrl($this->baseUrl)
                    ->acceptJson()
                    ->timeout($this->timeoutSeconds)
                    ->retry(2, 200, throw: false)
                    ->get($path, $query)
                    ->throw();
            } catch (ConnectionException|RequestException) {
                throw DeezerException::unavailable();
            }

            $json = $response->json();

            if (! is_array($json)) {
                throw DeezerException::unavailable();
            }

            if (isset($json['error'])) {
                throw ($json['error']['code'] ?? null) === self::ERROR_NO_DATA
                    ? DeezerException::notFound()
                    : DeezerException::unavailable();
            }

            return $json;
        });
    }

    /** @return array<string,mixed> */
    private function mapAlbumSummary(array $album): array
    {
        return [
            'id' => $album['id'] ?? null,
            'title' => $album['title'] ?? null,
            'artist' => $album['artist']['name'] ?? null,
            'artist_id' => $album['artist']['id'] ?? null,
            'cover' => $album['cover_medium'] ?? null,
            'cover_big' => $album['cover_big'] ?? $album['cover_xl'] ?? null,
            'nb_tracks' => $album['nb_tracks'] ?? null,
            'record_type' => $album['record_type'] ?? null,
            'explicit' => (bool) ($album['explicit_lyrics'] ?? false),
        ];
    }

    /** @return array<string,mixed> */
    private function mapTrack(array $track): array
    {
        return [
            'id' => $track['id'] ?? null,
            'title' => $track['title'] ?? null,
            'duration' => $track['duration'] ?? null,
            'track_position' => $track['track_position'] ?? null,
            'preview' => $track['preview'] ?: null, // MP3 de 30s
            'artist' => $track['artist']['name'] ?? null,
        ];
    }
}
