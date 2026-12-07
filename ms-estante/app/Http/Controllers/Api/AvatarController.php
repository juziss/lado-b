<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Services\SupabaseStorage;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Foto de perfil do usuário logado, guardada no Supabase Storage.
 *
 *   POST   /api/me/avatar   (multipart, campo "avatar": jpg/png/webp até 2 MB)
 *   DELETE /api/me/avatar
 */
class AvatarController extends Controller
{
    public function __construct(private readonly SupabaseStorage $storage) {}

    public function store(Request $request): UserResource
    {
        $request->validate([
            'avatar' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ], [
            'avatar.mimes' => 'A foto precisa ser JPG, PNG ou WebP.',
            'avatar.max' => 'A foto pode ter no máximo 2 MB.',
        ]);

        $user = $request->user();
        $file = $request->file('avatar');
        $previous = $this->storage->pathFromPublicUrl($user->avatar_url);

        // Nome novo a cada envio: evita que o navegador/CDN mostre a foto antiga do cache.
        $path = "users/{$user->id}/".Str::uuid().'.'.($file->guessExtension() ?? 'jpg');
        $url = $this->storage->upload($path, $file->getContent(), $file->getMimeType() ?? 'image/jpeg');

        $user->forceFill(['avatar_url' => $url])->save();

        if ($previous) {
            rescue(fn () => $this->storage->delete($previous), report: false);
        }

        return new UserResource($user->loadCount(['discs', 'opinions']));
    }

    public function destroy(Request $request): UserResource
    {
        $user = $request->user();

        if ($path = $this->storage->pathFromPublicUrl($user->avatar_url)) {
            $this->storage->delete($path);
        }

        $user->forceFill(['avatar_url' => null])->save();

        return new UserResource($user->loadCount(['discs', 'opinions']));
    }
}
