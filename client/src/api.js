// api.js - tutte le chiamate al server in un solo file
//
// Perché un file dedicato:
// - i componenti non conoscono gli URL: se cambia un indirizzo si modifica solo qui
// - gli errori vengono trasformati sempre nello stesso modo (un Error con un messaggio leggibile)

import { filtersToSearch } from './router.js';

const BASE_URL = '/api';
const SERVER_DOWN = 'Impossibile contattare il server. Controlla che sia avviato.';

// Funzione comune a tutte le chiamate
async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(BASE_URL + path, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    // fetch fallisce solo se il server non risponde 
    throw new Error(SERVER_DOWN);
  }

  // 204 = operazione riuscita senza contenuto (per esempio dopo una cancellazione)
  if (response.status === 204) return null;

  // in sviluppo, se il server è spento, Vite risponde con un errore senza JSON: data diventa null
  const data = await response.json().catch(() => null);
  if (!data) throw new Error(SERVER_DOWN);

  // 401 fuori dalle rotte di accesso = sessione scaduta: avviso App, che mostra di nuovo il login
  if (response.status === 401 && !path.startsWith('/auth')) {
    window.dispatchEvent(new Event('session-expired'));
  }

  // il server risponde con un error quando qualcosa non va
  if (!response.ok) throw new Error(data.error || 'Errore imprevisto');
  return data;
}

// --- accesso ---
// Il cookie della sessione lo gestisce il browser: qui non serve salvare niente

// Risponde { user: null } se nessuno ha fatto il login
export function getCurrentUser() {
  return request('/auth/me');
}

export function register(credentials) {
  return request('/auth/register', { method: 'POST', body: JSON.stringify(credentials) });
}

export function login(credentials) {
  return request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) });
}

export function logout() {
  return request('/auth/logout', { method: 'POST' });
}

// --- articoli ---

// Elenco articoli con filtri: aggiunge all'URL solo i filtri compilati
export function getArticles(filters) {
  return request(`/articles${filtersToSearch(filters)}`);
}

// Un articolo con le sue citazioni
export function getArticle(id) {
  return request(`/articles/${id}`);
}

export function createArticle(article) {
  return request('/articles', { method: 'POST', body: JSON.stringify(article) });
}

export function updateArticle(id, article) {
  return request(`/articles/${id}`, { method: 'PUT', body: JSON.stringify(article) });
}

export function deleteArticle(id) {
  return request(`/articles/${id}`, { method: 'DELETE' });
}

// --- citazioni ---

export function addCitation(articleId, citation) {
  return request(`/articles/${articleId}/citations`, {
    method: 'POST',
    body: JSON.stringify(citation),
  });
}

export function updateCitation(id, citation) {
  return request(`/citations/${id}`, { method: 'PUT', body: JSON.stringify(citation) });
}

export function deleteCitation(id) {
  return request(`/citations/${id}`, { method: 'DELETE' });
}
