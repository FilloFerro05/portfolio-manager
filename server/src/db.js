// db.js - apertura del database e creazione delle tabelle
//
// Perché SQLite (modulo node:sqlite):
// - è già incluso in Node dalla versione 22.13
// - è un vero database SQL, ma non serve avviare un server a parte
// - salva tutto in un solo file (data/gestore-paper.db), facile da copiare o cancellare
//
// Come sono collegati i dati:
// - utente -> articoli -> citazioni, ognuno nella sua tabella con una chiave esterna
// - perché le citazioni sono separate e non un array dentro l'articolo: si possono
//   aggiungere, modificare e cancellare una per una, senza riscrivere l'articolo
// - ON DELETE CASCADE: se cancello un articolo, il database cancella da solo anche le sue citazioni

import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Percorso del database: si può cambiare con la variabile d'ambiente DB_FILE
export const DB_FILE =
  process.env.DB_FILE || fileURLToPath(new URL('../data/gestore-paper.db', import.meta.url));

export function openDatabase(file) {
  // ':memory:' = database temporaneo, usato nei test
  if (file !== ':memory:') {
    // crea la cartella data/
    mkdirSync(dirname(file), { recursive: true });
  }

  const db = new DatabaseSync(file);

  // SQLite controlla le chiavi esterne solo se glielo chiediamo
  db.exec('PRAGMA foreign_keys = ON');

  // Funzione usata nelle ricerche: la LOWER di SQLite non converte le lettere accentate (À, È)
  db.function('lowercase', (text) => text.toLowerCase());

  // IF NOT EXISTS: le tabelle vengono create solo al primo avvio
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      authors TEXT NOT NULL,
      abstract TEXT NOT NULL,
      publication_date TEXT NOT NULL,
      doi TEXT,
      UNIQUE (user_id, doi)
    );

    CREATE TABLE IF NOT EXISTS citations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
      text TEXT NOT NULL,
      doi TEXT
    );
  `);

  return db;
}

// Riconosce l'errore di SQLite quando un valore unico (DOI o nome utente) è già presente
export function isDuplicateError(error) {
  return String(error.message).includes('UNIQUE constraint failed');
}

// Note sulle colonne:
// - username: COLLATE NOCASE = "Mario" e "mario" sono lo stesso utente
// - authors: un testo unico ("Rossi M., Bianchi L."), semplice da inserire e da cercare
// - publication_date: testo AAAA-MM-GG, si ordina correttamente anche come stringa
// - doi: facoltativo; UNIQUE (user_id, doi) impedisce allo stesso utente di salvare due volte
//   un articolo, ma due coautori possono averlo entrambi nel proprio portfolio
