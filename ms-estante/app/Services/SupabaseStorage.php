<?php

namespace App\Services;

use App\Exceptions\SupabaseException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;

/**
 * Cliente da API REST do Supabase Storage (https://supabase.com/docs/reference/api).
 *
 * Usa a chave secreta (service_role / sb_secret_...) só aqui no servidor: o navegador
 * nunca vê essa chave. Os arquivos ficam num bucket público, então a URL devolvida
 * pode ir direto para um <img>.
 *
 *   POST   {url}/storage/v1/bucket                    cria o bucket (uma vez)
 *   POST   {url}/storage/v1/object/{bucket}/{path}    envia o arquivo
 *   DELETE {url}/storage/v1/object/{bucket}/{path}    apaga o arquivo
 *   GET    {url}/storage/v1/object/public/{bucket}/{path}  leitura pública (sem chave)
 */
class SupabaseStorage
{
    public function __construct(
        private readonly ?string $url,
        private readonly ?string $serviceKey,
        private readonly string $bucket,
        private readonly int $timeoutSeconds = 15,
    ) {}

    public function isConfigured(): bool
    {
        return filled($this->url) && filled($this->serviceKey);
    }

    public function bucket(): string
    {
        return $this->bucket;
    }

    /** Envia (ou substitui) um arquivo e devolve a URL pública. */
    public function upload(string $path, string $contents, string $mimeType): string
    {
        $response = $this->send(fn () => $this->putObject($path, $contents, $mimeType));

        // Primeira vez: o bucket ainda não existe. Cria e tenta de novo.
        if ($this->isBucketMissing($response)) {
            $this->createBucket();
            $response = $this->send(fn () => $this->putObject($path, $contents, $mimeType));
        }

        if ($response->failed()) {
            throw SupabaseException::unavailable($this->errorDetail($response));
        }

        return $this->publicUrl($path);
    }

    /** Apaga um arquivo. Arquivo que já não existe não é erro. */
    public function delete(string $path): void
    {
        $response = $this->send(fn () => $this->client()->delete($this->objectUrl($path)));

        if ($response->failed() && $response->status() !== 404 && ! $this->isBucketMissing($response)) {
            throw SupabaseException::unavailable($this->errorDetail($response));
        }
    }

    public function publicUrl(string $path): string
    {
        return rtrim((string) $this->url, '/')."/storage/v1/object/public/{$this->bucket}/".ltrim($path, '/');
    }

    /** Caminho do arquivo dentro do bucket a partir da URL pública (ou null se não for deste bucket). */
    public function pathFromPublicUrl(?string $publicUrl): ?string
    {
        $prefix = $this->publicUrl('');

        return $publicUrl && str_starts_with($publicUrl, $prefix) ? substr($publicUrl, strlen($prefix)) : null;
    }

    private function putObject(string $path, string $contents, string $mimeType): Response
    {
        return $this->client()
            ->withHeaders(['x-upsert' => 'true', 'cache-control' => '3600'])
            ->withBody($contents, $mimeType)
            ->post($this->objectUrl($path));
    }

    private function createBucket(): void
    {
        $response = $this->send(fn () => $this->client()->post($this->storageUrl('bucket'), [
            'id' => $this->bucket,
            'name' => $this->bucket,
            'public' => true,
            'file_size_limit' => 2 * 1024 * 1024,
            'allowed_mime_types' => ['image/jpeg', 'image/png', 'image/webp'],
        ]));

        // 409 = já existe (outra requisição criou antes): tudo bem.
        if ($response->failed() && $response->status() !== 409 && ! str_contains($response->body(), 'already exists')) {
            throw SupabaseException::unavailable('Não foi possível criar o bucket "'.$this->bucket.'". '.$this->errorDetail($response));
        }
    }

    private function client(): PendingRequest
    {
        if (! $this->isConfigured()) {
            throw SupabaseException::notConfigured();
        }

        // "apikey" + "Authorization" iguais funcionam tanto com a chave antiga (JWT service_role)
        // quanto com as chaves novas (sb_secret_...).
        return Http::acceptJson()
            ->timeout($this->timeoutSeconds)
            ->withHeaders(['apikey' => $this->serviceKey])
            ->withToken((string) $this->serviceKey);
    }

    /** @param callable(): Response $request */
    private function send(callable $request): Response
    {
        try {
            return $request();
        } catch (ConnectionException) {
            throw SupabaseException::unavailable();
        }
    }

    private function isBucketMissing(Response $response): bool
    {
        // O Storage responde 400/404 com {"error":"Bucket not found"} ou {"message":"Bucket not found"}
        return in_array($response->status(), [400, 404], true)
            && str_contains(strtolower($response->body()), 'bucket not found');
    }

    private function errorDetail(Response $response): string
    {
        $message = $response->json('message') ?? $response->json('error') ?? '';

        return is_string($message) && $message !== '' ? "({$response->status()}: {$message})" : "(HTTP {$response->status()})";
    }

    private function objectUrl(string $path): string
    {
        return $this->storageUrl("object/{$this->bucket}/".ltrim($path, '/'));
    }

    private function storageUrl(string $suffix): string
    {
        return rtrim((string) $this->url, '/').'/storage/v1/'.$suffix;
    }
}
