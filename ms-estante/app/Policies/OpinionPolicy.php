<?php

namespace App\Policies;

use App\Models\Opinion;
use App\Models\User;

class OpinionPolicy
{
    public function update(User $user, Opinion $opinion): bool
    {
        return $opinion->user_id === $user->id;
    }

    public function delete(User $user, Opinion $opinion): bool
    {
        return $opinion->user_id === $user->id;
    }
}
