// auth.test.js - test di registrazione, accesso e protezione dei dati

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, sampleArticle } from './helpers.js';

const MARIO = { username: 'mario', password: 'password-mario' };

let api;
before(async () => {
  api = await startTestServer();
  await api.newClient()('POST', '/auth/register', MARIO);
});
after(async () => { await api.close(); });

test('la registrazione crea l\'utente e lo collega subito', async () => {
  const call = api.newClient();
  const { status, body, setCookie } = await call('POST', '/auth/register', {
    username: 'anna',
    password: 'password-anna',
  });
  const me = await call('GET', '/auth/me');

  assert.equal(status, 201);
  assert.equal(body.user.username, 'anna');
  assert.equal(body.user.password_hash, undefined);
  assert.match(setCookie, /HttpOnly/);
  assert.equal(me.body.user.username, 'anna');
});

test('rifiuta nome utente e password troppo corti (400)', async () => {
  const { status, body } = await api.newClient()('POST', '/auth/register', { username: 'ab', password: '123' });

  assert.equal(status, 400);
  assert.match(body.error, /nome utente/);
  assert.match(body.error, /password/);
});

test('rifiuta un nome utente già in uso, anche con maiuscole diverse (409)', async () => {
  const { status } = await api.newClient()('POST', '/auth/register', { ...MARIO, username: 'MARIO' });

  assert.equal(status, 409);
});

test('la password non viene salvata in chiaro nel database', () => {
  const user = api.db.prepare('SELECT * FROM users WHERE username = ?').get(MARIO.username);

  assert.ok(!user.password_hash.includes(MARIO.password));
});

test('login con password giusta: 200, con password sbagliata: 401', async () => {
  const right = await api.newClient()('POST', '/auth/login', MARIO);
  const wrong = await api.newClient()('POST', '/auth/login', { ...MARIO, password: 'sbagliata' });

  assert.equal(right.status, 200);
  assert.equal(wrong.status, 401);
});

test('utente inesistente e password sbagliata danno lo stesso messaggio', async () => {
  const unknown = await api.newClient()('POST', '/auth/login', { username: 'nessuno', password: 'qualsiasi' });
  const wrong = await api.newClient()('POST', '/auth/login', { ...MARIO, password: 'sbagliata' });

  assert.equal(unknown.status, 401);
  assert.equal(unknown.body.error, wrong.body.error);
});

test('senza login tutte le rotte dei dati rispondono 401', async () => {
  const call = api.newClient();

  assert.equal((await call('GET', '/articles')).status, 401);
  assert.equal((await call('POST', '/articles', sampleArticle())).status, 401);
  assert.equal((await call('GET', '/articles/1/citations')).status, 401);
  assert.equal((await call('DELETE', '/citations/1')).status, 401);
});

test('dopo il logout la sessione non funziona più, nemmeno riusando il vecchio cookie', async () => {
  const call = api.newClient();
  const login = await call('POST', '/auth/login', MARIO);
  const oldCookie = login.setCookie.split(';')[0];

  const logout = await call('POST', '/auth/logout');
  const response = await fetch(`${api.baseUrl}/articles`, { headers: { Cookie: oldCookie } });

  assert.equal(logout.status, 204);
  assert.equal(response.status, 401);
});

test('una sessione scaduta non è più valida', async () => {
  const call = api.newClient();
  await call('POST', '/auth/login', MARIO);
  api.db.prepare('UPDATE sessions SET expires_at = ? WHERE user_id = (SELECT id FROM users WHERE username = ?)')
    .run(Date.now() - 1000, MARIO.username);

  assert.equal((await call('GET', '/articles')).status, 401);
});

test('un utente non vede e non modifica gli articoli e le citazioni di un altro', async () => {
  const article = await api.call('POST', '/articles', sampleArticle());
  const citation = await api.call('POST', `/articles/${article.body.id}/citations`, { text: 'Privata' });

  const mario = api.newClient();
  await mario('POST', '/auth/login', MARIO);
  const articlePath = `/articles/${article.body.id}`;
  const citationPath = `/citations/${citation.body.id}`;

  assert.deepEqual((await mario('GET', '/articles')).body, []);
  assert.equal((await mario('GET', articlePath)).status, 404);
  assert.equal((await mario('PUT', articlePath, sampleArticle())).status, 404);
  assert.equal((await mario('DELETE', articlePath)).status, 404);
  assert.equal((await mario('GET', `${articlePath}/citations`)).status, 404);
  assert.equal((await mario('POST', `${articlePath}/citations`, { text: 'Intruso' })).status, 404);
  assert.equal((await mario('PUT', citationPath, { text: 'Intruso' })).status, 404);
  assert.equal((await mario('DELETE', citationPath)).status, 404);

  // il proprietario ritrova tutto come prima
  assert.equal((await api.call('GET', articlePath)).body.citations[0].text, 'Privata');
});

test('due utenti possono salvare lo stesso DOI nel proprio portfolio', async () => {
  const mario = api.newClient();
  await mario('POST', '/auth/login', MARIO);

  const first = await api.call('POST', '/articles', sampleArticle({ doi: '10.1234/coautori' }));
  const second = await mario('POST', '/articles', sampleArticle({ doi: '10.1234/coautori' }));

  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
});
