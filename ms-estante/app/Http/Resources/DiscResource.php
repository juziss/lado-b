<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Disc */
class DiscResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'deezer_album_id' => $this->deezer_album_id,
            'title' => $this->title,
            'artist' => $this->artist,
            'genre' => $this->genre,
            'cover_url' => $this->cover_url,
            'rating' => $this->rating,
            'favorite' => $this->favorite,
            'opinions_count' => $this->whenCounted('opinions'),
            'user' => new UserResource($this->whenLoaded('user')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
