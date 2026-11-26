import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureRandomUUID } from './auth.js';

test('ensureRandomUUID : polyfill si absent (contexte non sécurisé, ex. IP LAN en http)', () => {
  const fake = {}; // simule un crypto sans randomUUID
  ensureRandomUUID(fake);
  assert.equal(typeof fake.randomUUID, 'function');
  assert.match(
    fake.randomUUID(),
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
});

test('ensureRandomUUID : ne touche pas une implémentation existante', () => {
  const real = { randomUUID: () => 'déjà-là' };
  ensureRandomUUID(real);
  assert.equal(real.randomUUID(), 'déjà-là');
});
