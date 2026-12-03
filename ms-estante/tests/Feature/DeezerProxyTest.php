<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\Concerns\FakesDeezer;
use Tests\TestCase;

/** Proxy do Deezer: normaliza as respostas, guarda em cache e traduz os erros. */
class DeezerProxyTest extends TestCase
{
    use FakesDeezer, RefreshDatabase;

    public function test_busca_normaliza_os_albuns(): void
    {
        $this->fakeDeezer();
        [, $headers] = $this->userWithToken();

        $this->getJson('/api/deezer/search?q=daft+punk&limit=5', $headers)
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.id', self::ALBUM_ID)
            ->assertJsonPath('data.0.artist', 'Daft Punk')
            ->assertJsonPath('data.0.cover_big', 'https://cdn.example.test/discovery-500.jpg');

        Http::assertSent(fn (Request $r) => str_starts_with($r->url(), 'https://api.deezer.com/search/album')
            && $r['q'] === 'daft punk' && (int) $r['limit'] === 5);
    }

    public function test_busca_exige_termo(): void
    {
        [, $headers] = $this->userWithToken();

        $this->getJson('/api/deezer/search', $headers)->assertUnprocessable()->assertJsonValidationErrors(['q']);
    }

    public function test_album_traz_faixas_com_previa_e_fica_em_cache(): void
    {
        $this->fakeDeezer();
        [, $headers] = $this->userWithToken();

        $this->getJson('/api/deezer/albums/'.self::ALBUM_ID, $headers)
            ->assertOk()
            ->assertJsonPath('title', 'Discovery')
            ->assertJsonPath('genres', ['Electro', 'Dance'])
            ->assertJsonPath('tracks.0.preview', 'https://cdn.example.test/one-more-time.mp3')
            ->assertJsonPath('tracks.1.preview', null); // faixa sem prévia

        $this->getJson('/api/deezer/albums/'.self::ALBUM_ID, $headers)->assertOk();

        Http::assertSentCount(1); // a segunda leitura veio do cache
    }

    public function test_traduz_erros_do_deezer(): void
    {
        $this->fakeDeezer();
        [, $headers] = $this->userWithToken();

        $this->getJson('/api/deezer/albums/'.self::MISSING_ALBUM_ID, $headers)->assertNotFound();

        $this->fakeDeezerDown();
        $this->getJson('/api/deezer/albums/555', $headers)
            ->assertStatus(502)
            ->assertJsonPath('message', 'O Deezer não respondeu. Tente novamente em instantes.');
    }

    public function test_proxy_exige_login(): void
    {
        $this->getJson('/api/deezer/search?q=x')->assertUnauthorized();
    }
}
