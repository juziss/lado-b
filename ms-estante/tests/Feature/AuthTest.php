<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** Cadastro, login, logout e /auth/me (tokens Sanctum). */
class AuthTest extends TestCase
{
    use RefreshDatabase;

    private const VALID = [
        'name' => 'Ana Lima',
        'email' => 'ana@ladob.test',
        'password' => 'senha1234',
        'password_confirmation' => 'senha1234',
    ];

    public function test_cadastro_cria_usuario_e_devolve_token(): void
    {
        $response = $this->postJson('/api/auth/register', self::VALID);

        $response->assertCreated()
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonPath('user.name', 'Ana Lima')
            ->assertJsonMissingPath('user.password');
        $this->assertNotEmpty($response->json('token'));

        $user = User::firstWhere('email', 'ana@ladob.test');
        $this->assertNotNull($user);
        $this->assertNotSame('senha1234', $user->password, 'a senha deve ser guardada com hash');

        // o token devolvido já funciona (e o /me mostra o próprio e-mail)
        $this->getJson('/api/auth/me', ['Authorization' => 'Bearer '.$response->json('token')])
            ->assertOk()
            ->assertJsonPath('id', $user->id)
            ->assertJsonPath('email', 'ana@ladob.test');
    }

    public function test_cadastro_valida_campos(): void
    {
        $this->postJson('/api/auth/register', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'email', 'password']);

        $this->postJson('/api/auth/register', [...self::VALID, 'password_confirmation' => 'outra-senha'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);

        $this->postJson('/api/auth/register', [...self::VALID, 'password' => 'curta', 'password_confirmation' => 'curta'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);
    }

    public function test_cadastro_recusa_email_repetido(): void
    {
        User::factory()->create(['email' => 'ana@ladob.test']);

        $this->postJson('/api/auth/register', self::VALID)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        $this->assertSame(1, User::where('email', 'ana@ladob.test')->count());
    }

    public function test_login_com_senha_certa_devolve_token(): void
    {
        $user = User::factory()->create(['email' => 'bruno@ladob.test', 'password' => 'senha1234']);

        $response = $this->postJson('/api/auth/login', ['email' => 'bruno@ladob.test', 'password' => 'senha1234']);

        $response->assertOk()->assertJsonPath('user.id', $user->id);
        $this->assertNotEmpty($response->json('token'));
        $this->assertSame(1, $user->tokens()->count());
    }

    public function test_login_com_senha_errada_ou_email_inexistente_falha(): void
    {
        User::factory()->create(['email' => 'bruno@ladob.test', 'password' => 'senha1234']);

        $this->postJson('/api/auth/login', ['email' => 'bruno@ladob.test', 'password' => 'errada123'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'E-mail ou senha inválidos.');

        // mesma mensagem para e-mail que não existe (não revela quem tem conta)
        $this->postJson('/api/auth/login', ['email' => 'ninguem@ladob.test', 'password' => 'senha1234'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'E-mail ou senha inválidos.');
    }

    public function test_logout_revoga_o_token_atual(): void
    {
        [$user, $headers] = $this->userWithToken();

        $this->postJson('/api/auth/logout', [], $headers)->assertNoContent();
        $this->assertSame(0, $user->tokens()->count());

        // sem o cache do guard entre requisições, o mesmo token passa a dar 401
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/auth/me', $headers)->assertUnauthorized();
    }

    public function test_rotas_protegidas_exigem_token(): void
    {
        $this->getJson('/api/auth/me')->assertUnauthorized();
        $this->getJson('/api/discs')->assertUnauthorized();
        $this->postJson('/api/opinions', [])->assertUnauthorized();
        $this->getJson('/api/auth/me', ['Authorization' => 'Bearer token-invalido'])->assertUnauthorized();
    }

    public function test_me_traz_contagens_e_o_proprio_email(): void
    {
        [$user, $headers] = $this->userWithToken(['name' => 'Carla']);

        $this->getJson('/api/auth/me', $headers)
            ->assertOk()
            ->assertJson(['id' => $user->id, 'name' => 'Carla', 'email' => $user->email, 'discs_count' => 0, 'opinions_count' => 0]);
    }
}
