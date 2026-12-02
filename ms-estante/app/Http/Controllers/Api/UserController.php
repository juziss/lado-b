<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\DiscResource;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/** Perfis públicos: usado para achar amigos e ver a estante deles. */
class UserController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate(['search' => ['nullable', 'string', 'max:100']]);

        $users = User::query()
            ->whereKeyNot($request->user()->id)
            ->when($request->input('search'), fn ($q, $term) => $q->where('name', 'like', "%{$term}%"))
            ->withCount('discs')
            ->orderBy('name')
            ->paginate(20);

        return UserResource::collection($users);
    }

    public function show(User $user): UserResource
    {
        return new UserResource($user->loadCount(['discs', 'opinions']));
    }

    public function discs(User $user): AnonymousResourceCollection
    {
        return DiscResource::collection(
            $user->discs()->withCount('opinions')->latest()->paginate(50)
        );
    }
}
