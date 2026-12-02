import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compatibility, jaccard } from './compatibility.js';

test('jaccard: interseção sobre união, ignorando caixa e acentos', () => {
  const r = jaccard(['Caetano Veloso', 'Radiohead', 'Daft Punk'], ['radiohead', 'CAETANO VELOSO', 'Björk']);
  assert.equal(r.common_count, 2);
  assert.equal(r.union_count, 4);
  assert.equal(r.index, 0.5);
  assert.deepEqual(r.common, ['Caetano Veloso', 'Radiohead']);

  assert.equal(jaccard(['Björk'], ['bjork']).index, 1);
});

test('jaccard: conjuntos vazios dão 0', () => {
  assert.equal(jaccard([], []).index, 0);
});

test('compatibility: combina artistas (70%) e gêneros (30%)', () => {
  const r = compatibility(
    { artists: ['A', 'B'], genres: ['Rock'] },
    { artists: ['B', 'C'], genres: ['Rock'] },
  );
  // artistas 1/3, gêneros 1/1 -> 0.7/3 + 0.3 = 0.5333
  assert.equal(r.score, 53);
});

test('compatibility: sem gêneros, usa só artistas', () => {
  const r = compatibility({ artists: ['A'], genres: [] }, { artists: ['A'], genres: [] });
  assert.equal(r.score, 100);
});
