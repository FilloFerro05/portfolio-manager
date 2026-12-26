// search.test.js - test della ricerca e dei filtri (GET /api/articles?title=&author=&year=)

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, sampleArticle } from './helpers.js';

let api;

// Tre articoli noti, così ogni test sa quanti risultati aspettarsi
before(async () => {
  api = await startTestServer();
  await api.call('POST', '/articles', sampleArticle({
    title: 'Reti neurali per la qualità dell\'aria', authors: 'Rossi M., Bianchi L.', publication_date: '2024-05-14',
  }));
  await api.call('POST', '/articles', sampleArticle({
    title: 'Citazioni nel software open source', authors: 'Bianchi L., Conti F.', publication_date: '2023-11-02',
  }));
  await api.call('POST', '/articles', sampleArticle({
    title: 'Didattica della statistica', authors: 'Esposito C.', publication_date: '2022-03-21',
  }));
});
after(async () => { await api.close(); });

test('senza filtri restituisce tutti gli articoli, dal più recente', async () => {
  const { status, body } = await api.call('GET', '/articles');

  assert.equal(status, 200);
  assert.equal(body.length, 3);
  assert.equal(body[0].publication_date, '2024-05-14');
});

test('cerca per parte del titolo ignorando maiuscole e minuscole', async () => {
  const { body } = await api.call('GET', '/articles?title=RETI');

  assert.equal(body.length, 1);
  assert.match(body[0].title, /Reti neurali/);
});

test('filtra per autore', async () => {
  const { body } = await api.call('GET', '/articles?author=bianchi');

  assert.equal(body.length, 2);
});

test('filtra per anno di pubblicazione', async () => {
  const { body } = await api.call('GET', '/articles?year=2023');

  assert.equal(body.length, 1);
  assert.equal(body[0].publication_date.slice(0, 4), '2023');
});

test('combina più filtri (autore e anno)', async () => {
  const { body } = await api.call('GET', '/articles?author=bianchi&year=2024');

  assert.equal(body.length, 1);
  assert.match(body[0].title, /Reti neurali/);
});

test('una ricerca senza risultati restituisce un array vuoto, non un errore', async () => {
  const { status, body } = await api.call('GET', '/articles?title=inesistente');

  assert.equal(status, 200);
  assert.deepEqual(body, []);
});

test('i parametri vuoti vengono ignorati', async () => {
  const { body } = await api.call('GET', '/articles?title=&author=%20&year=');

  assert.equal(body.length, 3);
});

test('i caratteri % e _ vengono cercati come testo normale', async () => {
  const percent = await api.call('GET', `/articles?title=${encodeURIComponent('%')}`);
  const underscore = await api.call('GET', '/articles?title=_');

  // con LIKE e i caratteri jolly questi due filtri troverebbero tutti gli articoli
  assert.equal(percent.body.length, 0);
  assert.equal(underscore.body.length, 0);
});

test('ignora maiuscole e minuscole anche nelle lettere accentate', async () => {
  const { body } = await api.call('GET', `/articles?title=${encodeURIComponent('QUALITÀ')}`);

  assert.equal(body.length, 1);
});

test('un anno non valido restituisce 400', async () => {
  const { status } = await api.call('GET', '/articles?year=24');

  assert.equal(status, 400);
});
