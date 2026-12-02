<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('discs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('deezer_album_id');
            $table->string('title');
            $table->string('artist');
            $table->string('genre')->nullable();
            $table->string('cover_url', 500)->nullable();
            $table->unsignedTinyInteger('rating')->nullable();
            $table->boolean('favorite')->default(false);
            $table->timestamps();

            $table->unique(['user_id', 'deezer_album_id']);
            $table->index('deezer_album_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('discs');
    }
};
