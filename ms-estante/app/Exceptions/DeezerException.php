<?php

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use RuntimeException;

/** Falha ao consultar o Deezer. Renderiza a si mesma como JSON. */
class DeezerException extends RuntimeException
{
    public function __construct(string $message, private readonly int $status = 502)
    {
        parent::__construct($message);
    }

    public static function notFound(): self
    {
        return new self('Álbum não encontrado no Deezer.', 404);
    }

    public static function unavailable(): self
    {
        return new self('O Deezer não respondeu. Tente novamente em instantes.', 502);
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
