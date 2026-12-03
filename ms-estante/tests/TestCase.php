<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Http;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Qualquer chamada HTTP sem resposta falsa faz o teste falhar (nada de Deezer real).
        Http::preventStrayRequests();
    }

    /** Cria um usuário com token Sanctum e devolve [usuário, cabeçalhos]. */
    protected function userWithToken(array $attributes = []): array
    {
        $user = User::factory()->create($attributes);
        $token = $user->createToken('test')->plainTextToken;

        return [$user, ['Authorization' => "Bearer {$token}", 'Accept' => 'application/json']];
    }
}
