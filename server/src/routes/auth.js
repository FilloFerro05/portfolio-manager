// routes/auth.js - rotte per registrazione e accesso
//
// POST   /api/auth/register   crea un utente e lo collega subito
// POST   /api/auth/login      accesso con nome utente e password
// POST   /api/auth/logout     chiude la sessione
// GET    /api/auth/me         utente collegato, oppure null

import { Router } from 'express';
import { validateCredentials } from '../../../shared/validation.js';
import { isDuplicateError } from '../db.js';
import { checkPassword, endSession, findCurrentUser, hashPassword, startSession } from '../auth.js';

export function authRouter(db) {
  const router = Router();

  // async: il calcolo dell'hash è lento, così il server nel frattempo risponde agli altri
  router.post('/register', async (req, res) => {
    const { credentials, errors } = validateCredentials(req.body);
    if (errors.length > 0) return res.status(400).json({ error: errors.join('. ') });

    const passwordHash = await hashPassword(credentials.password);

    try {
      const result = db
        .prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)')
        .run(credentials.username, passwordHash);

      const user = { id: Number(result.lastInsertRowid), username: credentials.username };
      startSession(db, res, user.id);
      res.status(201).json({ user });
    } catch (error) {
      if (isDuplicateError(error)) {
        return res.status(409).json({ error: 'Questo nome utente è già in uso' });
      }
      throw error; // errore imprevisto
    }
  });

  router.post('/login', async (req, res) => {
    const username = String(req.body?.username ?? '').trim();
    const password = String(req.body?.password ?? '');

    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    const isCorrect = user ? await checkPassword(password, user.password_hash) : false;

    // stesso messaggio nei due casi: non dico se a essere sbagliato è il nome o la password
    if (!isCorrect) {
      return res.status(401).json({ error: 'Nome utente o password non corretti' });
    }

    startSession(db, res, user.id);
    res.json({ user: { id: user.id, username: user.username } });
  });

  router.post('/logout', (req, res) => {
    endSession(db, req, res);
    res.status(204).end();
  });

  // Il client la chiama all'avvio per sapere se c'è già una sessione aperta
  router.get('/me', (req, res) => {
    res.json({ user: findCurrentUser(db, req) });
  });

  return router;
}
