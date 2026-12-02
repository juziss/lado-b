<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/** Atualização parcial: nota, favorito e gênero são editáveis. */
class UpdateDiscRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('disc'));
    }

    public function rules(): array
    {
        return [
            'rating' => ['sometimes', 'nullable', 'integer', 'between:1,5'],
            'favorite' => ['sometimes', 'boolean'],
            'genre' => ['sometimes', 'nullable', 'string', 'max:100'],
        ];
    }
}
