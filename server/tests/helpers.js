// helpers.js - funzioni comuni ai test del server
//
// Perché un server vero su una porta casuale e fetch (invece di librerie come supertest):
// - si testano le rotte esattamente come le chiama il client
// - fetch e il test runner (node:test) sono già inclusi in Node: nessuna dipendenza in più

import { openDatabase } from '../src/db.js';
import { createApp } from '../src/app.js';

// Avvia l'app con un database in memoria, vuoto per ogni file di test
// - call: chiama l'API come utente già registrato (la maggior parte dei test ha bisogno del login)
// - newClient: crea un altro "browser" senza login, per i test sugli accessi
// - clientDir: serve solo al test che simula la produzione
export async function startTestServer({ clientDir } = {}) {
  const db = openDatabase(':memory:');
  const app = createApp(db, clientDir);

  // porta 0 = il sistema sceglie una porta libera (niente conflitti con il server vero)
  const server = await new Promise((resolve) => {
    const listening = app.listen(0, () => resolve(listening));
  });

  const baseUrl = `http://localhost:${server.address().port}/api`;

  // fetch in Node non conserva i cookie come fa il browser: li ricordo in una variabile
  function newClient() {
    let cookie = '';

    // Chiama l'API e restituisce stato, corpo JSON (null se la risposta è vuota) e cookie ricevuto
    return async function call(method, path, body) {
      const response = await fetch(baseUrl + path, {
        method,
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const setCookie = response.headers.get('set-cookie');
      if (setCookie) cookie = setCookie.split(';')[0];

      const text = await response.text();
      return { status: response.status, body: text ? JSON.parse(text) : null, setCookie };
    };
  }

  const call = newClient();
  await call('POST', '/auth/register', { username: 'tester', password: 'password-di-prova' });

  async function close() {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  }

  return { call, newClient, close, baseUrl, db };
}

// Articolo valido di partenza: ogni test cambia solo i campi che gli interessano
export function sampleArticle(changes = {}) {
  return {
    title: 'Un articolo di prova',
    authors: 'Rossi M., Bianchi L.',
    abstract: 'Abstract di prova.',
    publication_date: '2024-05-14',
    doi: '',
    ...changes,
  };
}
