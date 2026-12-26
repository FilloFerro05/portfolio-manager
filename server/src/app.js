// app.js - crea l'applicazione Express e collega le rotte
//
// Perché app.js è separato da index.js:
// - app.js costruisce l'app, index.js la avvia sulla porta 3001
// - i test usano createApp() con un database in memoria, senza avviare il server vero

import express from 'express';
import { requireLogin } from './auth.js';
import { authRouter } from './routes/auth.js';
import { articlesRouter } from './routes/articles.js';
import { citationsRouter } from './routes/citations.js';

// clientDir: cartella con il client compilato, usata solo in produzione (vedi index.js)
export function createApp(db, clientDir = null) {
  const app = express();

  // Middleware: trasforma il corpo JSON delle richieste in req.body
  app.use(express.json());

  // Rotte dell'API
  // - l'ordine conta: le rotte di accesso sono libere, tutto quello che viene dopo
  //   requireLogin richiede il login. Così non rischio di dimenticarlo in una singola rotta
  app.use('/api/auth', authRouter(db));
  app.use('/api', requireLogin(db));
  app.use('/api/articles', articlesRouter(db));
  app.use('/api', citationsRouter(db));

  // In produzione Express serve anche il client: un solo server e un solo indirizzo
  if (clientDir) {
    app.use(express.static(clientDir));

    // Indirizzi come /articoli/3/citazioni esistono solo in React:
    // rispondo sempre con index.html e sarà il client a mostrare la schermata giusta
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
      res.sendFile('index.html', { root: clientDir });
    });
  }

  // Nessuna rotta ha risposto: risorsa inesistente
  app.use((req, res) => {
    res.status(404).json({ error: 'Risorsa non trovata' });
  });

  // Middleware degli errori: un unico punto per tutti gli errori
  // - Express lo riconosce perché ha 4 parametri (err, req, res, next)
  // - JSON non valido nel corpo -> 400; qualsiasi altro errore -> 500
  // - non mandiamo al client i dettagli tecnici dell'errore, li scrivo solo nel terminale
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Il corpo della richiesta non è un JSON valido' });
    }
    console.error(err);
    res.status(500).json({ error: 'Errore interno del server' });
  });

  return app;
}
