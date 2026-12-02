import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeWeek, weekStart } from './week.js';

test('weekStart devolve a segunda-feira', () => {
  // 2026-12-02 é quarta-feira
  assert.equal(weekStart(new Date('2026-12-02T15:00:00Z'), 'UTC'), '2026-11-30');
  // domingo pertence à semana que começou na segunda anterior
  assert.equal(weekStart(new Date('2026-12-06T15:00:00Z'), 'UTC'), '2026-11-30');
  // segunda é o próprio dia
  assert.equal(weekStart(new Date('2026-11-30T00:30:00Z'), 'UTC'), '2026-11-30');
});

test('weekStart respeita o fuso', () => {
  // 02:00 UTC de segunda ainda é domingo em São Paulo (UTC-3)
  assert.equal(weekStart(new Date('2026-12-07T02:00:00Z'), 'America/Sao_Paulo'), '2026-11-30');
});

test('normalizeWeek', () => {
  assert.equal(normalizeWeek('2026-12-03'), '2026-11-30');
});
