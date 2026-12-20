import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PixService, PixError, DEMO_LIMIT, INITIAL_BALANCE } from '../../src/pix.ts';
const key = 'destino@example.test';
test('CT-01 | débito exato em centavos', () => {
  const pix = new PixService();
  assert.equal(pix.send(key, 1234, 'a').transfer.status, 'COMPLETED');
  assert.equal(pix.balance, INITIAL_BALANCE - 1234);
});
test('CT-02 | limite inclusivo e rejeição acima do limite', () => {
  const pix = new PixService();
  pix.send(key, DEMO_LIMIT, 'a');
  assert.throws(() => pix.send(key, DEMO_LIMIT + 1, 'b'), {code:'LIMIT_EXCEEDED'});
  assert.equal(pix.balance, INITIAL_BALANCE - DEMO_LIMIT);
});
test('CT-03 | saldo insuficiente não altera extrato', () => {
  const pix = new PixService();
  pix.send(key, 100000, 'a'); pix.send(key, 100000, 'b');
  assert.throws(() => pix.send(key, 50001, 'c'), {code:'INSUFFICIENT_FUNDS'});
  assert.equal(pix.balance, 50000); assert.equal(pix.list().length, 2);
});
test('CT-04 | idempotência preserva saldo e identificador', () => {
  const pix = new PixService();
  const first = pix.send(key, 1000, 'a'); const second = pix.send(key, 1000, 'a');
  assert.equal(second.replay, true); assert.deepEqual(second.transfer, first.transfer);
  assert.equal(pix.balance, INITIAL_BALANCE - 1000);
});
test('CT-05 | conflito de idempotência', () => {
  const pix = new PixService(); pix.send(key, 1000, 'a');
  assert.throws(() => pix.send(key, 2000, 'a'), {code:'IDEMPOTENCY_CONFLICT'});
});
test('CT-06 | devolução única restaura saldo', () => {
  const pix = new PixService(); const id = pix.send(key, 1000, 'a').transfer.id;
  assert.equal(pix.refund(id).status, 'REFUNDED'); assert.equal(pix.balance, INITIAL_BALANCE);
  assert.throws(() => pix.refund(id), {code:'ALREADY_REFUNDED'});
  assert.equal(pix.balance, INITIAL_BALANCE);
});
test('CT-07 | entradas inválidas', () => {
  const pix = new PixService();
  for (const amount of [0, -1, 1.5, '100', NaN]) {
    assert.throws(() => pix.send(key, amount, 'a'), PixError);
  }
  assert.throws(() => pix.send('missing@example.test', 100, 'a'), {code:'KEY_NOT_FOUND'});
  assert.throws(() => pix.send(key, 100, undefined), {code:'INVALID_IDEMPOTENCY_KEY'});
  assert.equal(pix.balance, INITIAL_BALANCE);
});
