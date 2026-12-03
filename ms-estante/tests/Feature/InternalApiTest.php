<?php

namespace Tests\Feature;

use App\Models\Disc;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** Rotas /api/internal/* (só para o ms-social): exigem o X-Internal-Token. */
class InternalApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.internal.token' => 'segredo-de-teste']);
    }

    public function test_sem_o_token_interno_da_403(): void
    {
        $user = User::factory()->create();

        $this->getJson('/api/internal/users?ids=1')->assertForbidden();
        $this->getJson("/api/internal/users/{$user->id}/taste", ['X-Internal-Token' => 'errado'])->assertForbidden();

        // token de usuário (Sanctum) não serve para as rotas internas
        [, $headers] = $this->userWithToken();
        $this->getJson('/api/internal/opinions?user_ids=1', $headers)->assertForbidden();
    }

    public function test_gosto_musical_para_a_compatibilidade(): void
    {
        $user = User::factory()->create(['name' => 'Ana']);
        Disc::factory()->for($user)->create(['artist' => 'Caetano Veloso', 'genre' => 'MPB']);
        Disc::factory()->for($user)->create(['artist' => 'Caetano Veloso', 'genre' => 'MPB']);
        Disc::factory()->for($user)->create(['artist' => 'Radiohead', 'genre' => 'Alternative']);

        $response = $this->getJson("/api/internal/users/{$user->id}/taste", ['X-Internal-Token' => 'segredo-de-teste'])
            ->assertOk()
            ->assertJson(['user_id' => $user->id, 'name' => 'Ana', 'discs_count' => 3]);

        // sem repetição; a ordem não importa para o cálculo
        $this->assertEqualsCanonicalizing(['Caetano Veloso', 'Radiohead'], $response->json('artists'));
        $this->assertEqualsCanonicalizing(['MPB', 'Alternative'], $response->json('genres'));
    }

    public function test_dados_basicos_de_varios_usuarios(): void
    {
        $a = User::factory()->create();
        $b = User::factory()->create();
        User::factory()->create();

        $this->getJson("/api/internal/users?ids={$a->id},{$b->id},999", ['X-Internal-Token' => 'segredo-de-teste'])
            ->assertOk()
            ->assertJsonCount(2, 'data');
    }
}
