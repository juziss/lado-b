<?php

use App\Models\User;
use Illuminate\Support\Facades\Artisan;

/*
| Remove os usuários criados pelos testes de ponta a ponta (e2e.*@ladob.test).
| Discos e opiniões saem junto (cascade). Chamado ao fim da suíte do Playwright.
*/
Artisan::command('e2e:limpar', function () {
    $ids = User::where('email', 'like', 'e2e.%@ladob.test')->pluck('id');
    User::whereKey($ids)->delete();
    $this->info("Usuários de teste removidos: {$ids->count()}");
    $this->line('ids='.$ids->implode(','));
})->purpose('Remove os usuários criados pelos testes e2e');
