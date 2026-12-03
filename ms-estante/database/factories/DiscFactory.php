<?php

namespace Database\Factories;

use App\Models\Disc;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Disc>
 */
class DiscFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'deezer_album_id' => fake()->unique()->numberBetween(1_000, 9_999_999),
            'title' => fake()->words(3, true),
            'artist' => fake()->name(),
            'genre' => fake()->randomElement(['MPB', 'Rock', 'Jazz', 'Electro']),
            'cover_url' => null,
            'rating' => null,
            'favorite' => false,
        ];
    }
}
