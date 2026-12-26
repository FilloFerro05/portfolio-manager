// index.js - punto di avvio del server
//
// - apre il database (file data/gestore-paper.db, creato al primo avvio)
// - crea l'app Express e la mette in ascolto sulla porta 3001
// - porta e file del database si possono cambiare con le variabili PORT e DB_FILE

import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DB_FILE, openDatabase } from './db.js';
import { createApp } from './app.js';

const PORT = process.env.PORT || 3001;

// Il client compilato (npm run build) esiste solo in produzione:
// in sviluppo questa cartella manca e il client lo serve Vite
const CLIENT_DIR = fileURLToPath(new URL('../../client/dist', import.meta.url));

const db = openDatabase(DB_FILE);
const app = createApp(db, existsSync(CLIENT_DIR) ? CLIENT_DIR : null);

app.listen(PORT, (error) => {
  // per esempio se la porta è già occupata da un altro programma
  if (error) throw error;
  console.log(`Server in ascolto su http://localhost:${PORT}`);
  console.log(`Database: ${DB_FILE}`);
});

/*
 * CONCLUSIONE - server
 *
 * Cosa fa:
 * - espone un'API REST per creare, leggere, modificare e cancellare articoli e citazioni
 * - permette di cercare gli articoli per titolo, autore e anno (GET /api/articles?title=...)
 * - gestisce registrazione e accesso: ogni utente vede e modifica solo il proprio portfolio
 * - salva i dati in SQLite, con le citazioni in una tabella collegata agli articoli
 *
 * Scelte principali che ho fatto:
 * - Express 5: gli errori delle rotte arrivano da soli al middleware degli errori
 * - SQLite integrato in Node: nessun database da installare o avviare
 * - sessioni con cookie httpOnly: il codice di accesso non è leggibile da JavaScript
 * - regole di validazione in shared/, le stesse usate dai form del client
 * - app.js separato da index.js, così i test usano un database in memoria
 *
 * Limiti e punti critici:
 * - nessun limite ai tentativi di login: online andrebbe aggiunto (per esempio con express-rate-limit)
 * - non c'è il recupero della password, perché richiederebbe l'invio di e-mail
 * - gli autori sono un unico testo: non si possono gestire profili autore separati
 * - nessuna paginazione: con migliaia di articoli l'elenco andrebbe diviso in pagine
 */
