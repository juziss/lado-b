<?php

namespace Tests\Concerns;

use Illuminate\Support\Facades\Http;

/**
 * Respostas falsas da API do Deezer, no formato real dela. Nenhum teste
 * chama a API de verdade: o TestCase liga Http::preventStrayRequests().
 */
trait FakesDeezer
{
    protected const ALBUM_ID = 302127;

    protected const MISSING_ALBUM_ID = 404404;

    /** Álbum "Discovery" como o Deezer devolve em GET /album/{id}. */
    protected function deezerAlbum(): array
    {
        return [
            'id' => self::ALBUM_ID,
            'title' => 'Discovery',
            'cover_medium' => 'https://cdn.example.test/discovery-250.jpg',
            'cover_big' => 'https://cdn.example.test/discovery-500.jpg',
            'nb_tracks' => 2,
            'record_type' => 'album',
            'explicit_lyrics' => false,
            'release_date' => '2001-03-07',
            'label' => 'Parlophone',
            'duration' => 3610,
            'artist' => ['id' => 27, 'name' => 'Daft Punk'],
            'genres' => ['data' => [['id' => 106, 'name' => 'Electro'], ['id' => 113, 'name' => 'Dance']]],
            'tracks' => ['data' => [
                ['id' => 3135553, 'title' => 'One More Time', 'duration' => 320, 'track_position' => 1,
                    'preview' => 'https://cdn.example.test/one-more-time.mp3', 'artist' => ['name' => 'Daft Punk']],
                ['id' => 3135554, 'title' => 'Aerodynamic', 'duration' => 212, 'track_position' => 2,
                    'preview' => '', 'artist' => ['name' => 'Daft Punk']],
            ]],
        ];
    }

    /** Liga as respostas falsas: álbum existente, álbum inexistente e busca. */
    protected function fakeDeezer(): void
    {
        Http::fake([
            'api.deezer.com/album/'.self::ALBUM_ID => Http::response($this->deezerAlbum()),
            // o Deezer responde 200 com um corpo de erro quando o álbum não existe
            'api.deezer.com/album/'.self::MISSING_ALBUM_ID => Http::response([
                'error' => ['type' => 'DataException', 'message' => 'no data', 'code' => 800],
            ]),
            'api.deezer.com/search/album*' => Http::response([
                'total' => 1,
                'data' => [collect($this->deezerAlbum())->except(['genres', 'tracks', 'label'])->all()],
            ]),
        ]);
    }

    /** Deezer fora do ar (erro 500 em qualquer chamada). */
    protected function fakeDeezerDown(): void
    {
        Http::fake(['api.deezer.com/*' => Http::response('Internal Server Error', 500)]);
    }
}
