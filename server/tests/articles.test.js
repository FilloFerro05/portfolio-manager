// articles.test.js - test delle operazioni CRUD sugli articoli
// Ogni test descrive un'azione e il risultato atteso, inclusi i casi limite.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, sampleArticle } from './helpers.js';

let api;
before(async () => { api = await startTestServer(); });
after(async () => { await api.close(); });

test('crea un articolo valido e restituisce 201 con id e 0 citazioni', async () => {
  const { status, body } = await api.call('POST', '/articles', sampleArticle({ doi: '10.1234/crea' }));

  assert.equal(status, 201);
  assert.ok(body.id);
  assert.equal(body.title, 'Un articolo di prova');
  assert.equal(body.citation_count, 0);
});

test('rifiuta un articolo con titolo vuoto (400)', async () => {
  const { status, body } = await api.call('POST', '/articles', sampleArticle({ title: '   ' }));

  assert.equal(status, 400);
  assert.match(body.error, /titolo/);
});

test('rifiuta un articolo senza abstract (400)', async () => {
  const { status, body } = await api.call('POST', '/articles', sampleArticle({ abstract: '' }));

  assert.equal(status, 400);
  assert.match(body.error, /abstract/);
});

test('rifiuta una data inesistente e un DOI non valido (400)', async () => {
  const { status, body } = await api.call(
    'POST',
    '/articles',
    sampleArticle({ publication_date: '2024-02-30', doi: 'non-un-doi' })
  );

  assert.equal(status, 400);
  assert.match(body.error, /data/);
  assert.match(body.error, /DOI/);
});

test('rifiuta un secondo articolo con lo stesso DOI (409)', async () => {
  await api.call('POST', '/articles', sampleArticle({ doi: '10.1234/doppio' }));
  const { status } = await api.call('POST', '/articles', sampleArticle({ doi: '10.1234/doppio' }));

  assert.equal(status, 409);
});

test('legge un articolo per id con l\'elenco delle citazioni', async () => {
  const created = await api.call('POST', '/articles', sampleArticle());
  const { status, body } = await api.call('GET', `/articles/${created.body.id}`);

  assert.equal(status, 200);
  assert.equal(body.id, created.body.id);
  assert.deepEqual(body.citations, []);
});

test('modifica un articolo esistente', async () => {
  const created = await api.call('POST', '/articles', sampleArticle());
  const { status, body } = await api.call(
    'PUT',
    `/articles/${created.body.id}`,
    sampleArticle({ title: 'Titolo modificato' })
  );

  assert.equal(status, 200);
  assert.equal(body.title, 'Titolo modificato');
});

test('modificando solo il titolo gli altri campi restano invariati', async () => {
  const created = await api.call('POST', '/articles', sampleArticle({ doi: '10.1234/parziale' }));
  const { status, body } = await api.call('PUT', `/articles/${created.body.id}`, { title: 'Solo il titolo' });

  assert.equal(status, 200);
  assert.equal(body.title, 'Solo il titolo');
  assert.equal(body.doi, '10.1234/parziale');
  assert.equal(body.abstract, 'Abstract di prova.');
});

test('modificare o leggere un articolo inesistente restituisce 404', async () => {
  const update = await api.call('PUT', '/articles/9999', sampleArticle());
  const read = await api.call('GET', '/articles/abc');

  assert.equal(update.status, 404);
  assert.equal(read.status, 404);
});

test('cancella un articolo: 204, poi non si trova più', async () => {
  const created = await api.call('POST', '/articles', sampleArticle());
  const removed = await api.call('DELETE', `/articles/${created.body.id}`);
  const read = await api.call('GET', `/articles/${created.body.id}`);

  assert.equal(removed.status, 204);
  assert.equal(read.status, 404);
});

test('un corpo JSON non valido restituisce 400 e il server continua a rispondere', async () => {
  const response = await fetch(`${api.baseUrl}/articles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{ titolo senza virgolette }',
  });
  const next = await api.call('GET', '/articles');

  assert.equal(response.status, 400);
  assert.equal(next.status, 200);
});
