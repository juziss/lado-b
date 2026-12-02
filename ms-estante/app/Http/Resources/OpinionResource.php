<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Opinion */
class OpinionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'disc_id' => $this->disc_id,
            'text' => $this->text,
            'user' => new UserResource($this->whenLoaded('user')),
            'disc' => new DiscResource($this->whenLoaded('disc')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
