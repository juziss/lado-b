<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Só o deezer_album_id é obrigatório: o que faltar (título, artista,
 * gênero, capa) o controller completa consultando o Deezer.
 */
class StoreDiscRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'deezer_album_id' => [
                'required', 'integer', 'min:1',
                Rule::unique('discs')->where('user_id', $this->user()->id),
            ],
            'title' => ['nullable', 'string', 'max:255'],
            'artist' => ['nullable', 'string', 'max:255'],
            'genre' => ['nullable', 'string', 'max:100'],
            'cover_url' => ['nullable', 'url', 'max:500'],
            'rating' => ['nullable', 'integer', 'between:1,5'],
            'favorite' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'deezer_album_id.unique' => 'Esse álbum já está na sua estante.',
        ];
    }
}
