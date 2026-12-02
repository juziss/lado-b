<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Só dá para opinar sobre um disco que está na própria estante. */
class StoreOpinionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'disc_id' => [
                'required', 'integer',
                Rule::exists('discs', 'id')->where('user_id', $this->user()->id),
            ],
            'text' => ['required', 'string', 'min:2', 'max:2000'],
        ];
    }

    public function messages(): array
    {
        return [
            'disc_id.exists' => 'O disco precisa estar na sua estante.',
        ];
    }
}
