// routes/citations.js - rotte REST per le citazioni
//
// GET    /api/articles/:articleId/citations   citazioni di un articolo
// POST   /api/articles/:articleId/citations   aggiunge una citazione all'articolo
// PUT    /api/citations/:id                   modifica una citazione (i campi omessi restano invariati)
// DELETE /api/citations/:id                   cancella una citazione
//
// Perché le rotte "annidate" sotto l'articolo per leggere e creare:
// - l'URL dice subito a quale articolo appartiene la citazione
// Perché /api/citations/:id per modificare e cancellare:
// - basta l'id della citazione, non serve ripetere quello dell'articolo
//
// Le citazioni non hanno user_id: appartengono all'utente che possiede il loro articolo

import { Router } from 'express';
import { validateCitation } from '../../../shared/validation.js';
import { parseId } from './articles.js';

export function citationsRouter(db) {
  const router = Router();

  // L'articolo esiste ed è dell'utente collegato?
  function ownsArticle(id, userId) {
    return Boolean(db.prepare('SELECT id FROM articles WHERE id = ? AND user_id = ?').get(id, userId));
  }

  // Cerca una citazione solo tra quelle degli articoli dell'utente (JOIN con articles)
  function findCitation(id, userId) {
    return db
      .prepare(
        `SELECT c.* FROM citations c
         JOIN articles a ON a.id = c.article_id
         WHERE c.id = ? AND a.user_id = ?`
      )
      .get(id, userId);
  }

  // GET - citazioni di un articolo
  router.get('/articles/:articleId/citations', (req, res) => {
    const articleId = parseId(req.params.articleId);
    if (!articleId || !ownsArticle(articleId, req.user.id)) {
      return res.status(404).json({ error: 'Articolo non trovato' });
    }

    res.json(db.prepare('SELECT * FROM citations WHERE article_id = ? ORDER BY id').all(articleId));
  });

  // POST - nuova citazione collegata all'articolo
  router.post('/articles/:articleId/citations', (req, res) => {
    const articleId = parseId(req.params.articleId);
    // controllo l'articolo prima di inserire: messaggio chiaro invece di un errore SQL
    if (!articleId || !ownsArticle(articleId, req.user.id)) {
      return res.status(404).json({ error: 'Articolo non trovato' });
    }

    const { citation, errors } = validateCitation(req.body);
    if (errors.length > 0) return res.status(400).json({ error: errors.join('. ') });

    const result = db
      .prepare('INSERT INTO citations (article_id, text, doi) VALUES (?, ?, ?)')
      .run(articleId, citation.text, citation.doi);

    res.status(201).json(findCitation(Number(result.lastInsertRowid), req.user.id));
  });

  // PUT - modifica testo e DOI di una citazione
  router.put('/citations/:id', (req, res) => {
    const id = parseId(req.params.id);
    const current = id && findCitation(id, req.user.id);
    if (!current) return res.status(404).json({ error: 'Citazione non trovata' });

    // parto dai dati salvati e sovrascrivo solo i campi ricevuti:
    // prima, inviando soltanto il testo, il DOI già salvato veniva cancellato
    const { citation, errors } = validateCitation({ ...current, ...req.body });
    if (errors.length > 0) return res.status(400).json({ error: errors.join('. ') });

    db.prepare('UPDATE citations SET text = ?, doi = ? WHERE id = ?').run(citation.text, citation.doi, id);

    res.json(findCitation(id, req.user.id));
  });

  // DELETE - cancella una citazione
  router.delete('/citations/:id', (req, res) => {
    const id = parseId(req.params.id);
    const citation = id && findCitation(id, req.user.id);
    if (!citation) return res.status(404).json({ error: 'Citazione non trovata' });

    db.prepare('DELETE FROM citations WHERE id = ?').run(id);
    res.status(204).end();
  });

  return router;
}
