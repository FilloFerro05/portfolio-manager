// routes/articles.js - rotte REST per gli articoli
//
// GET    /api/articles          elenco, con filtri ?title= &author= &year=
// GET    /api/articles/:id      un articolo con le sue citazioni
// POST   /api/articles          crea un articolo
// PUT    /api/articles/:id      modifica un articolo (i campi omessi restano invariati)
// DELETE /api/articles/:id      cancella un articolo (e le sue citazioni)
//
// Tutte le query filtrano per user_id: ogni utente lavora solo sui propri articoli
// - l'articolo di un altro utente risponde 404, come se non esistesse
//
// Perché una funzione che riceve il database (articlesRouter(db)):
// - nei test posso passare un database in memoria, senza toccare quello vero

import { Router } from 'express';
import { isValidYear, validateArticle, YEAR_ERROR } from '../../../shared/validation.js';
import { isDuplicateError } from '../db.js';

// Converte l'id dell'URL in numero; restituisce null se non è un intero valido
export function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function articlesRouter(db) {
  const router = Router();

  // Query riusata più volte: articolo + numero di citazioni
  // - la sottoquery COUNT evita una seconda chiamata dal client per sapere quante citazioni ci sono
  const SELECT_ARTICLE = `
    SELECT a.*,
      (SELECT COUNT(*) FROM citations c WHERE c.article_id = a.id) AS citation_count
    FROM articles a`;

  function findArticle(id, userId) {
    return db.prepare(`${SELECT_ARTICLE} WHERE a.id = ? AND a.user_id = ?`).get(id, userId);
  }

  // GET /api/articles - elenco con ricerca e filtri
  router.get('/', (req, res) => {
    // String(): se un parametro manca diventa '' e viene semplicemente ignorato
    const title = String(req.query.title ?? '').trim();
    const author = String(req.query.author ?? '').trim();
    const year = String(req.query.year ?? '').trim();

    if (year && !isValidYear(year)) {
      return res.status(400).json({ error: YEAR_ERROR });
    }

    // Costruisco il WHERE solo con i filtri presenti
    // - i valori passano come parametri (?) e non dentro la stringa: niente SQL injection
    // - minuscolo su entrambi i lati: la ricerca ignora maiuscole e minuscole
    // - instr() e non LIKE: LIKE tratta % e _ come caratteri jolly, quindi cercando "100%"
    //   troverebbe anche "1000 pazienti"; instr() cerca il testo esattamente come è scritto
    const conditions = ['a.user_id = ?'];
    const params = [req.user.id];

    if (title) {
      conditions.push('instr(lowercase(a.title), ?) > 0');
      params.push(title.toLowerCase());
    }
    if (author) {
      conditions.push('instr(lowercase(a.authors), ?) > 0');
      params.push(author.toLowerCase());
    }
    if (year) {
      // le prime 4 lettere della data AAAA-MM-GG sono l'anno
      conditions.push('substr(a.publication_date, 1, 4) = ?');
      params.push(year);
    }

    const sql = `${SELECT_ARTICLE}
      WHERE ${conditions.join(' AND ')}
      ORDER BY a.publication_date DESC, a.id DESC`;

    // nessun risultato = array vuoto (non un errore): il client mostra un messaggio
    res.json(db.prepare(sql).all(...params));
  });

  // GET /api/articles/:id - dettaglio con le citazioni
  router.get('/:id', (req, res) => {
    const id = parseId(req.params.id);
    const article = id && findArticle(id, req.user.id);
    if (!article) return res.status(404).json({ error: 'Articolo non trovato' });

    const citations = db
      .prepare('SELECT * FROM citations WHERE article_id = ? ORDER BY id')
      .all(id);

    res.json({ ...article, citations });
  });

  // POST /api/articles - crea un articolo
  router.post('/', (req, res) => {
    const { article, errors } = validateArticle(req.body);
    if (errors.length > 0) return res.status(400).json({ error: errors.join('. ') });

    try {
      const result = db
        .prepare(
          `INSERT INTO articles (user_id, title, authors, abstract, publication_date, doi)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .run(
          req.user.id,
          article.title,
          article.authors,
          article.abstract,
          article.publication_date,
          article.doi
        );

      // 201 Created + l'articolo salvato
      res.status(201).json(findArticle(Number(result.lastInsertRowid), req.user.id));
    } catch (error) {
      if (isDuplicateError(error)) {
        return res.status(409).json({ error: 'Esiste già un articolo con questo DOI' });
      }
      throw error; // errore imprevisto
    }
  });

  // PUT /api/articles/:id - modifica un articolo
  router.put('/:id', (req, res) => {
    const id = parseId(req.params.id);
    const current = id && findArticle(id, req.user.id);
    if (!current) return res.status(404).json({ error: 'Articolo non trovato' });

    // parto dai dati salvati e sovrascrivo solo i campi ricevuti:
    // un campo omesso resta com'era, un DOI inviato vuoto viene invece cancellato
    const { article, errors } = validateArticle({ ...current, ...req.body });
    if (errors.length > 0) return res.status(400).json({ error: errors.join('. ') });

    try {
      db.prepare(
        `UPDATE articles
         SET title = ?, authors = ?, abstract = ?, publication_date = ?, doi = ?
         WHERE id = ?`
      ).run(article.title, article.authors, article.abstract, article.publication_date, article.doi, id);

      res.json(findArticle(id, req.user.id));
    } catch (error) {
      if (isDuplicateError(error)) {
        return res.status(409).json({ error: 'Esiste già un articolo con questo DOI' });
      }
      throw error;
    }
  });

  // DELETE /api/articles/:id - le citazioni spariscono grazie a ON DELETE CASCADE
  router.delete('/:id', (req, res) => {
    const id = parseId(req.params.id);
    const article = id && findArticle(id, req.user.id);
    if (!article) return res.status(404).json({ error: 'Articolo non trovato' });

    db.prepare('DELETE FROM articles WHERE id = ?').run(id);
    // 204 No Content: operazione riuscita, non c'è niente da restituire
    res.status(204).end();
  });

  return router;
}
