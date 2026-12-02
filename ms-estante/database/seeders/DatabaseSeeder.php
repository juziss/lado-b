<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Idempotente: roda a cada subida do container, mas só semeia o banco vazio.
     */
    public function run(): void
    {
        if (User::where('email', DemoSeeder::FIRST_EMAIL)->exists()) {
            $this->command?->info('Dados de exemplo já existem, nada a fazer.');

            return;
        }

        $this->call(DemoSeeder::class);
    }
}
