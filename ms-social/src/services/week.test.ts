import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groupByWeek, normalizeWeek, shiftWeek, weekStart } from './week.js';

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

test('shiftWeek anda semanas inteiras e normaliza para a segunda', () => {
  assert.equal(shiftWeek('2026-11-30', 1), '2026-11-23');
  assert.equal(shiftWeek('2026-11-30', 5), '2026-10-26');
  assert.equal(shiftWeek('2026-12-03', 1), '2026-11-23'); // quinta vira a segunda da semana anterior
  assert.equal(shiftWeek('2026-11-30', -1), '2026-12-07');
  assert.equal(shiftWeek('2027-01-04', 1), '2026-12-28'); // virada de ano
});

test('groupByWeek agrupa da semana mais recente para a mais antiga', () => {
  const rows = [
    { id: 1, week_start: '2026-11-16' },
    { id: 2, week_start: '2026-11-23' },
    { id: 3, week_start: '2026-11-16' },
  ];
  assert.deepEqual(groupByWeek(rows), [
    { week_start: '2026-11-23', recommendations: [{ id: 2, week_start: '2026-11-23' }] },
    {
      week_start: '2026-11-16',
      recommendations: [
        { id: 1, week_start: '2026-11-16' },
        { id: 3, week_start: '2026-11-16' },
      ],
    },
  ]);
  assert.deepEqual(groupByWeek([]), []);
});
