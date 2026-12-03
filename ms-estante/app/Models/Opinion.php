<?php

namespace App\Models;

use Database\Factories\OpinionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['disc_id', 'text'])]
class Opinion extends Model
{
    /** @use HasFactory<OpinionFactory> */
    use HasFactory;

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return BelongsTo<Disc, $this> */
    public function disc(): BelongsTo
    {
        return $this->belongsTo(Disc::class);
    }
}
