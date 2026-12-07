<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\User */
class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $isMe = $request->user()?->id === $this->id;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->when($isMe, $this->email),
            'avatar_url' => $this->avatar_url,
            'discs_count' => $this->whenCounted('discs'),
            'opinions_count' => $this->whenCounted('opinions'),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
