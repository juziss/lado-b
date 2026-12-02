<?php

namespace Database\Seeders;

use App\Models\User;
use App\Services\DeezerClient;
use Illuminate\Database\Seeder;
use Throwable;

/**
 * Usuários de exemplo (senha "password" para todos) com discos e opiniões.
 *
 * Os IDs/capas dos álbuns são resolvidos no Deezer na hora do seed. Se o Deezer
 * não responder, o disco entra com um ID provisório e sem capa.
 *
 * A ordem de criação importa: o ms-social semeia "quem segue quem" assumindo
 * Ana = 1, Bruno = 2, Carla = 3 num banco recém-criado.
 */
class DemoSeeder extends Seeder
{
    public const FIRST_EMAIL = 'ana@ladob.test';

    private const USERS = [
        ['name' => 'Ana Lima', 'email' => 'ana@ladob.test', 'discs' => [
            ['Caetano Veloso', 'Transa', 'MPB', 5, true, 'Disco de exílio que soa como liberdade. Ouço de ponta a ponta.'],
            ['Elis Regina', 'Elis & Tom', 'MPB', 5, true, null],
            ['Os Mutantes', 'Os Mutantes', 'Rock', 4, false, 'Psicodelia brasileira no auge da criatividade.'],
            ['Radiohead', 'OK Computer', 'Alternative', 4, false, null],
            ['Daft Punk', 'Discovery', 'Electro', 3, false, null],
        ]],
        ['name' => 'Bruno Souza', 'email' => 'bruno@ladob.test', 'discs' => [
            ['Radiohead', 'In Rainbows', 'Alternative', 5, true, 'O Radiohead mais humano. Reckoner é perfeita.'],
            ['Daft Punk', 'Random Access Memories', 'Electro', 4, false, null],
            ['Arctic Monkeys', 'AM', 'Rock', 4, true, null],
            ['Os Mutantes', 'Os Mutantes', 'Rock', 5, false, 'Melhor estreia do rock brasileiro, sem discussão.'],
        ]],
        ['name' => 'Carla Mendes', 'email' => 'carla@ladob.test', 'discs' => [
            ['Milton Nascimento', 'Clube da Esquina', 'MPB', 5, true, 'Cada faixa é uma paisagem de Minas.'],
            ['Elis Regina', 'Elis & Tom', 'MPB', 4, false, null],
            ['Caetano Veloso', 'Transa', 'MPB', 4, false, null],
            ['Kendrick Lamar', 'To Pimp a Butterfly', 'Rap/Hip Hop', 5, true, 'Jazz, funk e poesia. Um disco-manifesto.'],
        ]],
    ];

    public function __construct(private readonly DeezerClient $deezer) {}

    public function run(): void
    {
        foreach (self::USERS as $data) {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => 'password',
            ]);

            foreach ($data['discs'] as [$artist, $title, $genre, $rating, $favorite, $opinion]) {
                $album = $this->resolveAlbum($artist, $title, $genre);

                $disc = $user->discs()->create([
                    ...$album,
                    'rating' => $rating,
                    'favorite' => $favorite,
                ]);

                if ($opinion) {
                    $user->opinions()->create(['disc_id' => $disc->id, 'text' => $opinion]);
                }
            }

            $this->command?->info("Usuário de exemplo: {$data['email']} / password");
        }
    }

    /** @return array{deezer_album_id:int, title:string, artist:string, genre:string, cover_url:?string} */
    private function resolveAlbum(string $artist, string $title, string $genre): array
    {
        $fallback = [
            // ID provisório e estável, fora da faixa usada pelo Deezer.
            'deezer_album_id' => 9_000_000_000 + crc32("{$artist}|{$title}") % 1_000_000,
            'title' => $title,
            'artist' => $artist,
            'genre' => $genre,
            'cover_url' => null,
        ];

        try {
            $result = $this->deezer->searchAlbums("{$artist} {$title}", 10);
            $found = $this->bestMatch($result['data'], $artist, $title);

            if (! $found) {
                return $fallback;
            }

            $details = $this->deezer->album((int) $found['id']);

            return [
                'deezer_album_id' => (int) $found['id'],
                'title' => $found['title'],
                'artist' => $found['artist'],
                'genre' => $details['genres'][0] ?? $genre,
                'cover_url' => $found['cover_big'] ?? $found['cover'],
            ];
        } catch (Throwable $e) {
            $this->command?->warn("Deezer indisponível para {$artist} - {$title}: {$e->getMessage()}");

            return $fallback;
        }
    }

    /** Prefere o resultado do mesmo artista cujo título começa igual; senão, nenhum. */
    private function bestMatch(array $albums, string $artist, string $title): ?array
    {
        $norm = fn (?string $s) => mb_strtolower(trim(preg_replace('/[^\p{L}\p{N} ]+/u', ' ', (string) $s)));

        $sameArtist = array_filter($albums, fn ($a) => $norm($a['artist']) === $norm($artist));

        foreach ($sameArtist as $album) {
            if (str_starts_with($norm($album['title']), $norm($title))) {
                return $album;
            }
        }

        return null;
    }
}
