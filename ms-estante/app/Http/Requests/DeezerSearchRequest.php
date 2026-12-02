<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class DeezerSearchRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'q' => ['required', 'string', 'min:1', 'max:200'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:50'],
            'index' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
