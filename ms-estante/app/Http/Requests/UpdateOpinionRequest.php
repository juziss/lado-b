<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateOpinionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('opinion'));
    }

    public function rules(): array
    {
        return [
            'text' => ['required', 'string', 'min:2', 'max:2000'],
        ];
    }
}
