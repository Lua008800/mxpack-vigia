const test = require('node:test');
const assert = require('node:assert');
const { avaliar } = require('./monitor');

test('avisa so apos duas falhas seguidas e uma vez por problema', () => {
  let e = {};
  let r = avaliar(e, [{ id: 'a', ok: false }]);
  assert.equal(r.problemas.length, 0);
  r = avaliar(r.estado, [{ id: 'a', ok: false }]);
  assert.equal(r.problemas.length, 1);
  r = avaliar(r.estado, [{ id: 'a', ok: false }]);
  assert.equal(r.problemas.length, 0);
});

test('avisa quando volta ao normal', () => {
  let r = avaliar({ a: { falhas: 2, avisado: true } }, [{ id: 'a', ok: true }]);
  assert.equal(r.recuperados.length, 1);
  assert.equal(r.estado.a.avisado, false);
});
