import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeAsaasKey } from '../config.js';
import { isValidCnpj, isValidCpf, safeEqual, situacao, today } from './domain.js';

describe('situacao', () => {
  it('traduz os status do Asaas', () => {
    assert.equal(situacao('PENDING'), 'pendente');
    assert.equal(situacao('RECEIVED'), 'paga');
    assert.equal(situacao('CONFIRMED'), 'paga');
    assert.equal(situacao('RECEIVED_IN_CASH'), 'paga');
    assert.equal(situacao('OVERDUE'), 'vencida');
    assert.equal(situacao('REFUNDED'), 'estornada');
    assert.equal(situacao('DELETED'), 'cancelada');
    assert.equal(situacao('AWAITING_RISK_ANALYSIS'), 'em_analise');
  });
});

describe('CPF e CNPJ', () => {
  it('aceita documentos com dígitos verificadores certos, com ou sem máscara', () => {
    assert.equal(isValidCpf('529.982.247-25'), true);
    assert.equal(isValidCpf('52998224725'), true);
    assert.equal(isValidCnpj('11.222.333/0001-81'), true);
  });

  it('recusa dígito errado, tamanho errado e números repetidos', () => {
    assert.equal(isValidCpf('529.982.247-26'), false);
    assert.equal(isValidCpf('1234567890'), false);
    assert.equal(isValidCpf('111.111.111-11'), false);
    assert.equal(isValidCnpj('11.222.333/0001-82'), false);
    assert.equal(isValidCnpj('00000000000000'), false);
  });
});

describe('today', () => {
  it('usa o fuso informado (03:00 UTC ainda é o dia anterior em São Paulo)', () => {
    const instant = new Date('2026-12-07T02:30:00Z');
    assert.equal(today('America/Sao_Paulo', instant), '2026-12-06');
    assert.equal(today('UTC', instant), '2026-12-07');
  });
});

describe('normalizeAsaasKey', () => {
  it('devolve o "$" que o docker compose pode ter comido', () => {
    assert.equal(normalizeAsaasKey('aact_hmlg_abc'), '$aact_hmlg_abc');
    assert.equal(normalizeAsaasKey('$aact_hmlg_abc'), '$aact_hmlg_abc');
    assert.equal(normalizeAsaasKey(null), null);
  });
});

describe('safeEqual', () => {
  it('compara segredos', () => {
    assert.equal(safeEqual('abc', 'abc'), true);
    assert.equal(safeEqual('abc', 'abd'), false);
    assert.equal(safeEqual('abc', 'abcd'), false);
  });
});
