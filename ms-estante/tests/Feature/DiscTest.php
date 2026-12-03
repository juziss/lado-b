<?php

namespace Tests\Feature;

use App\Models\Disc;
use App\Models\Opinion;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\Concerns\FakesDeezer;
use Tests\TestCase;

/** CRUD da estante: só o dono altera, um álbum por usuário, dados completados pelo Deezer. */
class DiscTest extends TestCase
{
    use FakesDeezer, RefreshDatabase;

    public function test_adicionar_disco_completa_os_dados_pelo_deezer(): void
    {
        $this->fakeDeezer();
        [$user, $headers] = $this->userWithToken();

        $response = $this->postJson('/api/discs', ['deezer_album_id' => self::ALBUM_ID, 'rating' => 4], $headers);

        $response->assertCreated()->assertJson([
            'user_id' => $user->id,
            'deezer_album_id' => self::ALBUM_ID,
            'title' => 'Discovery',
            'artist' => 'Daft Punk',
            'genre' => 'Electro',
            'cover_url' => 'https://cdn.example.test/discovery-500.jpg',
            'rating' => 4,
            'favorite' => false,
        ]);
        $this->assertDatabaseHas('discs', ['user_id' => $user->id, 'deezer_album_id' => self::ALBUM_ID]);
        Http::assertSent(fn (Request $r) => $r->url() === 'https://api.deezer.com/album/'.self::ALBUM_ID);
    }

    public function test_dados_completos_no_corpo_dispensam_o_deezer(): void
    {
        Http::fake(); // qualquer chamada seria registrada
        [, $headers] = $this->userWithToken();

        $this->postJson('/api/discs', [
            'deezer_album_id' => 123,
            'title' => 'Transa',
            'artist' => 'Caetano Veloso',
            'genre' => 'MPB',
            'cover_url' => 'https://cdn.example.test/transa.jpg',
        ], $headers)->assertCreated()->assertJsonPath('title', 'Transa');

        Http::assertNothingSent();
    }

    public function test_nao_aceita_o_mesmo_album_duas_vezes_na_estante(): void
    {
        $this->fakeDeezer();
        [$user, $headers] = $this->userWithToken();
        Disc::factory()->for($user)->create(['deezer_album_id' => self::ALBUM_ID]);

        $this->postJson('/api/discs', ['deezer_album_id' => self::ALBUM_ID], $headers)
            ->assertUnprocessable()
            ->assertJsonPath('errors.deezer_album_id.0', 'Esse álbum já está na sua estante.');

        $this->assertSame(1, $user->discs()->count());
    }

    public function test_outra_pessoa_pode_ter_o_mesmo_album(): void
    {
        $this->fakeDeezer();
        Disc::factory()->create(['deezer_album_id' => self::ALBUM_ID]); // de outro usuário
        [, $headers] = $this->userWithToken();

        $this->postJson('/api/discs', ['deezer_album_id' => self::ALBUM_ID], $headers)->assertCreated();
        $this->assertSame(2, Disc::where('deezer_album_id', self::ALBUM_ID)->count());
    }

    public function test_album_inexistente_no_deezer_da_404_e_deezer_fora_do_ar_da_502(): void
    {
        $this->fakeDeezer();
        [, $headers] = $this->userWithToken();

        $this->postJson('/api/discs', ['deezer_album_id' => self::MISSING_ALBUM_ID], $headers)
            ->assertNotFound()
            ->assertJsonPath('message', 'Álbum não encontrado no Deezer.');

        $this->fakeDeezerDown();
        $this->postJson('/api/discs', ['deezer_album_id' => 777], $headers)->assertStatus(502);

        $this->assertSame(0, Disc::count());
    }

    public function test_valida_os_campos_ao_adicionar(): void
    {
        [, $headers] = $this->userWithToken();

        $this->postJson('/api/discs', [], $headers)->assertUnprocessable()->assertJsonValidationErrors(['deezer_album_id']);
        $this->postJson('/api/discs', ['deezer_album_id' => 'abc', 'rating' => 9], $headers)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['deezer_album_id', 'rating']);
    }

    public function test_lista_so_os_discos_do_proprio_usuario_com_filtros(): void
    {
        [$user, $headers] = $this->userWithToken();
        Disc::factory()->for($user)->create(['title' => 'Transa', 'favorite' => true, 'rating' => 5]);
        Disc::factory()->for($user)->create(['title' => 'Discovery', 'favorite' => false, 'rating' => 3]);
        Disc::factory()->count(3)->create(); // de outras pessoas

        $this->getJson('/api/discs', $headers)->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/discs?favorite=1', $headers)->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.title', 'Transa');
        $this->getJson('/api/discs?search=disco', $headers)->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.title', 'Discovery');
        $this->getJson('/api/discs?sort=rating', $headers)->assertOk()->assertJsonPath('data.0.title', 'Transa');
        $this->getJson('/api/discs?sort=invalido', $headers)->assertUnprocessable();
    }

    public function test_dono_atualiza_nota_favorito_e_genero(): void
    {
        [$user, $headers] = $this->userWithToken();
        $disc = Disc::factory()->for($user)->create(['rating' => null, 'favorite' => false, 'genre' => 'Electro']);

        $this->patchJson("/api/discs/{$disc->id}", ['rating' => 5, 'favorite' => true, 'genre' => 'French House'], $headers)
            ->assertOk()
            ->assertJson(['rating' => 5, 'favorite' => true, 'genre' => 'French House']);

        // nota pode ser limpa
        $this->patchJson("/api/discs/{$disc->id}", ['rating' => null], $headers)->assertOk()->assertJsonPath('rating', null);

        $this->patchJson("/api/discs/{$disc->id}", ['rating' => 6], $headers)->assertUnprocessable();
    }

    public function test_nao_altera_nem_remove_disco_de_outra_pessoa(): void
    {
        $other = Disc::factory()->create(['rating' => 2, 'favorite' => false]);
        [, $headers] = $this->userWithToken();

        $this->patchJson("/api/discs/{$other->id}", ['rating' => 5], $headers)->assertForbidden();
        $this->deleteJson("/api/discs/{$other->id}", [], $headers)->assertForbidden();

        $this->assertDatabaseHas('discs', ['id' => $other->id, 'rating' => 2]);
    }

    public function test_dono_remove_o_disco_e_as_opinioes_dele(): void
    {
        [$user, $headers] = $this->userWithToken();
        $disc = Disc::factory()->for($user)->create();
        Opinion::factory()->for($disc)->create();

        $this->deleteJson("/api/discs/{$disc->id}", [], $headers)->assertNoContent();

        $this->assertModelMissing($disc);
        $this->assertSame(0, Opinion::count());
        $this->deleteJson("/api/discs/{$disc->id}", [], $headers)->assertNotFound();
    }

    public function test_perfil_publico_mostra_a_estante_de_outra_pessoa(): void
    {
        $other = User::factory()->create();
        Disc::factory()->for($other)->count(2)->create();
        [, $headers] = $this->userWithToken();

        $this->getJson("/api/users/{$other->id}/discs", $headers)->assertOk()->assertJsonCount(2, 'data');
        $this->getJson("/api/users/{$other->id}", $headers)
            ->assertOk()
            ->assertJsonPath('discs_count', 2)
            ->assertJsonMissingPath('email'); // e-mail só aparece para o próprio usuário
    }
}
