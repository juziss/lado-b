<?php

namespace Database\Factories;

use App\Models\Disc;
use App\Models\Opinion;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Opinião sobre um disco. Por padrão, o autor é o dono do disco
 * (a API só permite opinar sobre discos da própria estante).
 *
 * @extends Factory<Opinion>
 */
class OpinionFactory extends Factory
{
    public function definition(): array
    {
        return [
            'disc_id' => Disc::factory(),
            'user_id' => fn (array $attributes) => Disc::find($attributes['disc_id'])->user_id,
            'text' => fake()->sentence(),
        ];
    }
}
