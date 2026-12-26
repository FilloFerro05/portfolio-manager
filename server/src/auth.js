// auth.js - password, sessioni e controllo degli accessi
//
// Come funziona:
// 1. al login il server crea una sessione e manda al browser un cookie con un codice casuale
// 2. il browser rimanda il cookie a ogni richiesta, senza bisogno di codice nel client
// 3. requireLogin cerca la sessione nel database e scopre quale utente sta chiamando
//
// Perché le sessioni nel database e non un token JWT:
// - con il logout la sessione viene cancellata e il codice smette subito di funzionare
// - non serve gestire una chiave segreta né aggiungere una libreria

import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);

const COOKIE_NAME = 'session';
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 giorni in millisecondi

// --- password ---
// Nel database non salviamo mai la password, ma un hash da cui non si può risalire al testo
// - scrypt è lento apposta: rende molto costoso provare milioni di password
// - salt: un testo casuale diverso per ogni utente, così due password uguali hanno hash diversi

const HASH_LENGTH = 64;
const HASH_OPTIONS = { N: 16384, r: 8, p: 5 };

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = await scryptAsync(password, salt, HASH_LENGTH, HASH_OPTIONS);
  return `${salt}:${hash.toString('hex')}`;
}

export async function checkPassword(password, savedHash) {
  const [salt, hash] = savedHash.split(':');
  const candidate = await scryptAsync(password, salt, HASH_LENGTH, HASH_OPTIONS);
  // timingSafeEqual: il confronto dura sempre uguale e non dà indizi sulla password
  return timingSafeEqual(candidate, Buffer.from(hash, 'hex'));
}

// --- sessioni ---

// Nel database va solo l'hash del codice: chi leggesse il file non potrebbe usare le sessioni
function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function cookieOptions() {
  return {
    httpOnly: true, // il cookie non si può leggere da JavaScript
    sameSite: 'lax', // il browser non lo manda con le modifiche richieste da altri siti
    secure: process.env.NODE_ENV === 'production', // online viaggia solo su HTTPS
  };
}

function readToken(req) {
  // il browser manda i cookie in una sola riga: "nome1=valore1; nome2=valore2"
  const cookies = (req.headers.cookie ?? '').split('; ');
  const cookie = cookies.find((item) => item.startsWith(`${COOKIE_NAME}=`));
  return cookie ? cookie.slice(COOKIE_NAME.length + 1) : null;
}

export function startSession(db, res, userId) {
  // approfitto del login per cancellare le sessioni scadute
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());

  const token = randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(
    hashToken(token),
    userId,
    Date.now() + SESSION_DURATION
  );
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(), maxAge: SESSION_DURATION });
}

export function endSession(db, req, res) {
  const token = readToken(req);
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
  res.clearCookie(COOKIE_NAME, cookieOptions());
}

// Restituisce l'utente collegato ({ id, username }) oppure null
export function findCurrentUser(db, req) {
  const token = readToken(req);
  if (!token) return null;

  const user = db
    .prepare(
      `SELECT u.id, u.username
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`
    )
    .get(hashToken(token), Date.now());
  return user ?? null;
}

// Middleware: blocca chi non ha fatto il login (401), altrimenti salva l'utente in req.user
export function requireLogin(db) {
  return (req, res, next) => {
    const user = findCurrentUser(db, req);
    if (!user) return res.status(401).json({ error: 'Devi accedere per continuare' });
    req.user = user;
    next();
  };
}
