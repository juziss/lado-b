<?php

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use RuntimeException;

/** Falha ao falar com o Supabase Storage. Renderiza a si mesma como JSON. */
class SupabaseException extends RuntimeException
{
    public function __construct(string $message, private readonly int $status = 502)
    {
        parent::__construct($message);
    }

    public static function notConfigured(): self
    {
        return new self('Supabase Storage não configurado (SUPABASE_URL e SUPABASE_SERVICE_KEY).', 503);
    }

    public static function unavailable(string $detail = ''): self
    {
        return new self(trim('O Supabase Storage não respondeu. '.$detail), 502);
    }

    public function status(): int
    {
        return $this->status;
    }

    public function render(): JsonResponse
    {
        return response()->json(['message' => $this->getMessage()], $this->status);
    }
}
