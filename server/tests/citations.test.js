// citations.test.js - test delle citazioni e del legame con gli articoli

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, sampleArticle } from './helpers.js';

let api;
before(async () => { api = await startTestServer(); });
after(async () => { await api.close(); });

// Crea un articolo nuovo per ogni test: i test restano indipendenti tra loro
async function createArticle() {
  const { body } = await api.call('POST', '/articles', sampleArticle());
  return body.id;
}

test('aggiunge una citazione a un articolo (201)', async () => {
  const articleId = await createArticle();
  const { status, body } = await api.call('POST', `/articles/${articleId}/citations`, {
    text: 'Verdi A. (2022). Un lavoro citato.',
    doi: '10.5555/citato',
  });

  assert.equal(status, 201);
  assert.equal(body.article_id, articleId);
  assert.equal(body.doi, '10.5555/citato');
});

test('elenca le citazioni di un articolo e aggiorna il conteggio nell\'elenco', async () => {
  const articleId = await createArticle();
  await api.call('POST', `/articles/${articleId}/citations`, { text: 'Prima citazione' });
  await api.call('POST', `/articles/${articleId}/citations`, { text: 'Seconda citazione' });

  const citations = await api.call('GET', `/articles/${articleId}/citations`);
  const articles = await api.call('GET', '/articles');
  const article = articles.body.find((item) => item.id === articleId);

  assert.equal(citations.body.length, 2);
  assert.equal(article.citation_count, 2);
});

test('rifiuta una citazione senza testo (400)', async () => {
  const articleId = await createArticle();
  const { status } = await api.call('POST', `/articles/${articleId}/citations`, { text: '' });

  assert.equal(status, 400);
});

test('rifiuta una citazione per un articolo inesistente (404)', async () => {
  const { status } = await api.call('POST', '/articles/9999/citations', { text: 'Testo' });

  assert.equal(status, 404);
});

test('modifica una citazione', async () => {
  const articleId = await createArticle();
  const created = await api.call('POST', `/articles/${articleId}/citations`, { text: 'Testo vecchio' });
  const { status, body } = await api.call('PUT', `/citations/${created.body.id}`, { text: 'Testo nuovo' });

  assert.equal(status, 200);
  assert.equal(body.text, 'Testo nuovo');
});

test('modificando solo il testo il DOI della citazione resta invariato', async () => {
  const articleId = await createArticle();
  const created = await api.call('POST', `/articles/${articleId}/citations`, {
    text: 'Testo vecchio',
    doi: '10.5555/resta',
  });
  const { body } = await api.call('PUT', `/citations/${created.body.id}`, { text: 'Testo nuovo' });

  assert.equal(body.text, 'Testo nuovo');
  assert.equal(body.doi, '10.5555/resta');
});

test('inviando un DOI vuoto il DOI della citazione viene cancellato', async () => {
  const articleId = await createArticle();
  const created = await api.call('POST', `/articles/${articleId}/citations`, {
    text: 'Testo',
    doi: '10.5555/da-togliere',
  });
  const { body } = await api.call('PUT', `/citations/${created.body.id}`, { doi: '' });

  assert.equal(body.text, 'Testo');
  assert.equal(body.doi, null);
});

test('cancella una citazione: 204, poi una seconda cancellazione dà 404', async () => {
  const articleId = await createArticle();
  const created = await api.call('POST', `/articles/${articleId}/citations`, { text: 'Da cancellare' });

  const first = await api.call('DELETE', `/citations/${created.body.id}`);
  const second = await api.call('DELETE', `/citations/${created.body.id}`);

  assert.equal(first.status, 204);
  assert.equal(second.status, 404);
});

test('cancellando un articolo si cancellano anche le sue citazioni', async () => {
  const articleId = await createArticle();
  const created = await api.call('POST', `/articles/${articleId}/citations`, { text: 'Citazione' });

  await api.call('DELETE', `/articles/${articleId}`);
  const { status } = await api.call('PUT', `/citations/${created.body.id}`, { text: 'Ancora qui?' });

  assert.equal(status, 404);
});
