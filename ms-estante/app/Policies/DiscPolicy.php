<?php

namespace App\Policies;

use App\Models\Disc;
use App\Models\User;

class DiscPolicy
{
    public function update(User $user, Disc $disc): bool
    {
        return $disc->user_id === $user->id;
    }

    public function delete(User $user, Disc $disc): bool
    {
        return $disc->user_id === $user->id;
    }
}
