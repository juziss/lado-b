<?php

namespace App\Models;

use Database\Factories\DiscFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Um disco na estante de um usuário. O álbum em si vem do Deezer;
 * guardamos uma cópia dos dados básicos para não depender da API a cada leitura.
 */
#[Fillable(['deezer_album_id', 'title', 'artist', 'genre', 'cover_url', 'rating', 'favorite'])]
class Disc extends Model
{
    /** @use HasFactory<DiscFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            'deezer_album_id' => 'integer',
            'rating' => 'integer',
            'favorite' => 'boolean',
        ];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return HasMany<Opinion, $this> */
    public function opinions(): HasMany
    {
        return $this->hasMany(Opinion::class);
    }

    /** Busca simples por título ou artista. */
    public function scopeSearch(Builder $query, ?string $term): Builder
    {
        if (! $term) {
            return $query;
        }

        return $query->where(fn (Builder $q) => $q
            ->where('title', 'like', "%{$term}%")
            ->orWhere('artist', 'like', "%{$term}%"));
    }
}
