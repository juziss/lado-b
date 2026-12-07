<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/** Foto de perfil enviada ao Supabase Storage (API falsa com Http::fake). */
class AvatarTest extends TestCase
{
    use RefreshDatabase;

    private const SUPABASE = 'https://projeto-teste.supabase.co';

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.supabase.url' => self::SUPABASE,
            'services.supabase.service_key' => 'chave-secreta-de-teste',
            'services.supabase.bucket' => 'avatars',
        ]);
        $this->app->forgetInstance(\App\Services\SupabaseStorage::class);
    }

    public function test_envia_a_foto_para_o_supabase_e_salva_a_url_publica(): void
    {
        Http::fake([self::SUPABASE.'/storage/v1/object/avatars/*' => Http::response(['Key' => 'avatars/x'], 200)]);
        [$user, $headers] = $this->userWithToken();

        $response = $this->post('/api/me/avatar', [
            'avatar' => UploadedFile::fake()->create('eu.png', 50, 'image/png'),
        ], $headers);

        $response->assertOk();
        $url = $response->json('avatar_url');
        $this->assertStringStartsWith(self::SUPABASE."/storage/v1/object/public/avatars/users/{$user->id}/", $url);
        $this->assertStringEndsWith('.png', $url);
        $this->assertSame($url, $user->fresh()->avatar_url);

        Http::assertSent(fn (Request $r) => $r->method() === 'POST'
            && str_starts_with($r->url(), self::SUPABASE."/storage/v1/object/avatars/users/{$user->id}/")
            && $r->hasHeader('apikey', 'chave-secreta-de-teste')
            && $r->hasHeader('Authorization', 'Bearer chave-secreta-de-teste')
            && $r->hasHeader('x-upsert', 'true'));
    }

    public function test_cria_o_bucket_na_primeira_vez(): void
    {
        Http::fake([
            self::SUPABASE.'/storage/v1/object/avatars/*' => Http::sequence()
                ->push(['statusCode' => '404', 'error' => 'Bucket not found', 'message' => 'Bucket not found'], 400)
                ->push(['Key' => 'ok'], 200),
            self::SUPABASE.'/storage/v1/bucket' => Http::response(['name' => 'avatars'], 200),
        ]);
        [, $headers] = $this->userWithToken();

        $this->post('/api/me/avatar', ['avatar' => UploadedFile::fake()->create('eu.jpg', 50, 'image/jpeg')], $headers)
            ->assertOk();

        Http::assertSent(fn (Request $r) => $r->url() === self::SUPABASE.'/storage/v1/bucket' && $r['public'] === true);
        Http::assertSentCount(3);
    }

    public function test_trocar_a_foto_apaga_a_anterior(): void
    {
        Http::fake(['*' => Http::response([], 200)]);
        $old = self::SUPABASE.'/storage/v1/object/public/avatars/users/1/antiga.png';
        [, $headers] = $this->userWithToken(['avatar_url' => $old]);

        $this->post('/api/me/avatar', ['avatar' => UploadedFile::fake()->create('nova.png', 50, 'image/png')], $headers)
            ->assertOk();

        Http::assertSent(fn (Request $r) => $r->method() === 'DELETE'
            && $r->url() === self::SUPABASE.'/storage/v1/object/avatars/users/1/antiga.png');
    }

    public function test_remover_a_foto(): void
    {
        Http::fake(['*' => Http::response([], 200)]);
        [$user, $headers] = $this->userWithToken([
            'avatar_url' => self::SUPABASE.'/storage/v1/object/public/avatars/users/1/x.png',
        ]);

        $this->deleteJson('/api/me/avatar', [], $headers)->assertOk()->assertJsonPath('avatar_url', null);
        $this->assertNull($user->fresh()->avatar_url);
    }

    public function test_valida_tipo_e_tamanho(): void
    {
        [, $headers] = $this->userWithToken();

        $this->post('/api/me/avatar', ['avatar' => UploadedFile::fake()->create('a.pdf', 10, 'application/pdf')], $headers)
            ->assertUnprocessable()->assertJsonValidationErrors(['avatar']);

        $this->post('/api/me/avatar', ['avatar' => UploadedFile::fake()->create('a.png', 3000, 'image/png')], $headers)
            ->assertUnprocessable()->assertJsonValidationErrors(['avatar']);

        Http::assertNothingSent();
    }

    public function test_sem_supabase_configurado_responde_503(): void
    {
        config(['services.supabase.url' => null]);
        $this->app->forgetInstance(\App\Services\SupabaseStorage::class);
        [, $headers] = $this->userWithToken();

        $this->post('/api/me/avatar', ['avatar' => UploadedFile::fake()->create('a.png', 10, 'image/png')], $headers)
            ->assertStatus(503);
    }

    public function test_perfil_publico_mostra_o_avatar(): void
    {
        $other = User::factory()->create(['avatar_url' => 'https://x.supabase.co/a.png']);
        [, $headers] = $this->userWithToken();

        $this->getJson("/api/users/{$other->id}", $headers)->assertOk()->assertJsonPath('avatar_url', 'https://x.supabase.co/a.png');
    }
}
