<?php

namespace Tests\Feature;

use App\Models\Disc;
use App\Models\Opinion;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** CRUD de opiniões: só sobre discos da própria estante, só o autor edita e apaga. */
class OpinionTest extends TestCase
{
    use RefreshDatabase;

    public function test_publica_opiniao_sobre_disco_da_propria_estante(): void
    {
        [$user, $headers] = $this->userWithToken();
        $disc = Disc::factory()->for($user)->create(['title' => 'Transa']);

        $this->postJson('/api/opinions', ['disc_id' => $disc->id, 'text' => 'Disco de exílio que soa como liberdade.'], $headers)
            ->assertCreated()
            ->assertJsonPath('user_id', $user->id)
            ->assertJsonPath('disc.title', 'Transa')
            ->assertJsonPath('text', 'Disco de exílio que soa como liberdade.');

        $this->assertDatabaseHas('opinions', ['user_id' => $user->id, 'disc_id' => $disc->id]);
    }

    public function test_nao_publica_sobre_disco_de_outra_pessoa(): void
    {
        $otherDisc = Disc::factory()->create();
        [, $headers] = $this->userWithToken();

        $this->postJson('/api/opinions', ['disc_id' => $otherDisc->id, 'text' => 'Opinião intrusa.'], $headers)
            ->assertUnprocessable()
            ->assertJsonPath('errors.disc_id.0', 'O disco precisa estar na sua estante.');

        $this->assertSame(0, Opinion::count());
    }

    public function test_valida_o_texto(): void
    {
        [$user, $headers] = $this->userWithToken();
        $disc = Disc::factory()->for($user)->create();

        $this->postJson('/api/opinions', ['disc_id' => $disc->id, 'text' => 'x'], $headers)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['text']);
        $this->postJson('/api/opinions', ['disc_id' => $disc->id, 'text' => str_repeat('a', 2001)], $headers)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['text']);
        $this->postJson('/api/opinions', [], $headers)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['disc_id', 'text']);
    }

    public function test_lista_opinioes_de_todo_mundo_sobre_um_album(): void
    {
        $mine = Disc::factory()->create(['deezer_album_id' => 302127]);
        $theirs = Disc::factory()->create(['deezer_album_id' => 302127]);
        Opinion::factory()->for($mine)->create();
        Opinion::factory()->for($theirs)->create();
        Opinion::factory()->create(); // outro álbum

        [, $headers] = $this->userWithToken();

        $this->getJson('/api/opinions?deezer_album_id=302127', $headers)->assertOk()->assertJsonCount(2, 'data');
        $this->getJson("/api/opinions?disc_id={$mine->id}", $headers)->assertOk()->assertJsonCount(1, 'data');
        $this->getJson("/api/opinions?user_id={$theirs->user_id}", $headers)->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_sem_filtro_lista_as_proprias_opinioes(): void
    {
        [$user, $headers] = $this->userWithToken();
        Opinion::factory()->for(Disc::factory()->for($user))->count(2)->create();
        Opinion::factory()->count(3)->create();

        $this->getJson('/api/opinions', $headers)->assertOk()->assertJsonCount(2, 'data');
    }

    public function test_autor_edita_e_apaga_a_propria_opiniao(): void
    {
        [$user, $headers] = $this->userWithToken();
        $opinion = Opinion::factory()->for(Disc::factory()->for($user))->create(['text' => 'Primeira impressão.']);

        $this->patchJson("/api/opinions/{$opinion->id}", ['text' => 'Ouvi de novo hoje.'], $headers)
            ->assertOk()
            ->assertJsonPath('text', 'Ouvi de novo hoje.');
        $this->assertDatabaseHas('opinions', ['id' => $opinion->id, 'text' => 'Ouvi de novo hoje.']);

        $this->deleteJson("/api/opinions/{$opinion->id}", [], $headers)->assertNoContent();
        $this->assertModelMissing($opinion);
    }

    public function test_nao_edita_nem_apaga_opiniao_de_outra_pessoa(): void
    {
        $opinion = Opinion::factory()->create(['text' => 'Original.']);
        [, $headers] = $this->userWithToken();

        $this->patchJson("/api/opinions/{$opinion->id}", ['text' => 'Alterada por outra pessoa.'], $headers)->assertForbidden();
        $this->deleteJson("/api/opinions/{$opinion->id}", [], $headers)->assertForbidden();

        $this->assertDatabaseHas('opinions', ['id' => $opinion->id, 'text' => 'Original.']);
    }

    public function test_opiniao_inexistente_da_404(): void
    {
        [, $headers] = $this->userWithToken();

        $this->getJson('/api/opinions/999', $headers)->assertNotFound();
        $this->patchJson('/api/opinions/999', ['text' => 'Nada aqui.'], $headers)->assertNotFound();
    }
}
