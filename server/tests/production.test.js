// production.test.js - test del server in produzione, quando serve anche il client compilato

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startTestServer } from './helpers.js';

let api;
let clientDir;
let siteUrl;

// Creo una cartella temporanea che fa le veci di client/dist
before(async () => {
  clientDir = mkdtempSync(join(tmpdir(), 'gestore-paper-'));
  writeFileSync(join(clientDir, 'index.html'), '<div id="root"></div>');
  api = await startTestServer({ clientDir });
  siteUrl = api.baseUrl.replace('/api', '');
});
after(async () => {
  await api.close();
  rmSync(clientDir, { recursive: true });
});

test('la pagina principale restituisce il client', async () => {
  const response = await fetch(siteUrl);

  assert.equal(response.status, 200);
  assert.match(await response.text(), /id="root"/);
});

test('aprendo direttamente un indirizzo del client si ottiene index.html', async () => {
  const response = await fetch(`${siteUrl}/articoli/3/citazioni`);

  assert.equal(response.status, 200);
  assert.match(await response.text(), /id="root"/);
});

test('una rotta API inesistente resta un 404 in JSON', async () => {
  const { status, body } = await api.call('GET', '/inesistente');

  assert.equal(status, 404);
  assert.equal(body.error, 'Risorsa non trovata');
});
