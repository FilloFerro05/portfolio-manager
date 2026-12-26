# Documentazione tecnica

Architettura del progetto, modello dei dati, API, sicurezza e motivazioni delle scelte. Per installare e avviare l'applicazione vedi la [guida alla configurazione](GUIDA_CONFIGURAZIONE.md).

## 1. Architettura

```text
Browser (React)  ──/api──►  Express  ──►  SQLite
      │                        │
      └── shared/validation.js ┘   stesse regole da entrambe le parti
```

- **In sviluppo** ci sono due server: Vite (porta 5173) serve il client e inoltra le chiamate `/api` a Express (porta 3001).
- **In produzione** c'è solo Express, che risponde alle API e serve anche il client compilato.

In entrambi i casi il browser vede un solo indirizzo: non serve configurare CORS e il cookie di sessione funziona senza impostazioni particolari.

## 2. Modello dei dati

```text
users 1 ──► N articles 1 ──► N citations
users 1 ──► N sessions
```

| Tabella | Colonne |
|---|---|
| `users` | `id`, `username` (unico, senza distinzione tra maiuscole e minuscole), `password_hash` |
| `sessions` | `token_hash`, `user_id`, `expires_at` |
| `articles` | `id`, `user_id`, `title`, `authors`, `abstract`, `publication_date` (AAAA-MM-GG), `doi` (facoltativo) |
| `citations` | `id`, `article_id`, `text`, `doi` (facoltativo) |

- **Citazioni in una tabella separata**: si aggiungono, modificano ed eliminano una per una, senza riscrivere l'articolo.
- **`ON DELETE CASCADE`**: eliminando un articolo il database elimina anche le sue citazioni.
- **DOI unico per utente** (`UNIQUE (user_id, doi)`): lo stesso utente non può salvare due volte un articolo, ma due coautori possono averlo entrambi.

## 3. API REST

Tutte le rotte, tranne quelle di accesso, richiedono il login.

| Metodo | Indirizzo | Descrizione |
|---|---|---|
| POST | `/api/auth/register` | Crea un utente e lo collega |
| POST | `/api/auth/login` | Accesso |
| POST | `/api/auth/logout` | Uscita |
| GET | `/api/auth/me` | Utente collegato, oppure `{ "user": null }` |
| GET | `/api/articles?title=&author=&year=` | Elenco; i filtri sono facoltativi e combinabili |
| GET | `/api/articles/:id` | Un articolo con le sue citazioni |
| POST | `/api/articles` | Crea un articolo |
| PUT | `/api/articles/:id` | Modifica un articolo |
| DELETE | `/api/articles/:id` | Elimina un articolo e le sue citazioni |
| GET | `/api/articles/:id/citations` | Citazioni di un articolo |
| POST | `/api/articles/:id/citations` | Aggiunge una citazione |
| PUT | `/api/citations/:id` | Modifica una citazione |
| DELETE | `/api/citations/:id` | Elimina una citazione |

Esempio di articolo:

```json
{
  "title": "Analisi delle citazioni nei progetti open source",
  "authors": "Bianchi L., Conti F.",
  "abstract": "Testo dell'abstract",
  "publication_date": "2023-11-02",
  "doi": "10.5555/esempio.2023.042"
}
```

**Modifiche parziali.** Con PUT i campi omessi restano invariati; un DOI inviato vuoto viene invece cancellato.

**Errori.** Il corpo è sempre `{ "error": "messaggio" }`.

| Codice | Significato |
|---|---|
| 400 | Dati non validi |
| 401 | Login mancante, scaduto o non corretto |
| 404 | Risorsa inesistente, oppure di un altro utente |
| 409 | DOI o nome utente già usato |

## 4. Autenticazione e sicurezza

1. Alla registrazione la password viene trasformata con **scrypt** e un salt casuale: nel database c'è solo l'hash.
2. Al login il server crea una sessione di 7 giorni e manda un codice casuale in un cookie.
3. A ogni richiesta il middleware `requireLogin` cerca la sessione e ricava l'utente.
4. Il logout elimina la sessione: il vecchio cookie smette subito di funzionare.

| Protezione | Come |
|---|---|
| Lettura del cookie da JavaScript | `httpOnly` |
| Richieste di modifica da altri siti (CSRF) | `sameSite: lax` |
| Cookie intercettato in rete | `secure` quando `NODE_ENV=production` |
| Furto del file del database | Password e codici di sessione salvati solo come hash |
| SQL injection | Query con parametri `?` |
| Accesso ai dati di altri utenti | Ogni query filtra per utente; la risposta è 404, che non rivela se l'articolo esiste |

`requireLogin` è applicato una sola volta in `app.js` a tutto ciò che segue le rotte di accesso, così una nuova rotta è protetta senza doverselo ricordare.

## 5. Front-end

### Indirizzi

| Indirizzo | Schermata |
|---|---|
| `/?title=&author=&year=` | Elenco, con eventuali filtri |
| `/articoli/nuovo` | Nuovo articolo |
| `/articoli/:id/modifica` | Modifica |
| `/articoli/:id/citazioni` | Citazioni |

La navigazione è in `router.js` e usa le funzioni del browser (History API). Con quattro indirizzi non serviva una libreria; con più schermate la scelta naturale sarebbe React Router.

### Caricamento dei dati

Ogni schermata carica i propri dati quando si apre. Di conseguenza funziona anche aprendo direttamente il suo indirizzo, e l'elenco mostra sempre il risultato reale dei filtri. Il costo è una richiesta in più quando si torna all'elenco.

- Dopo un **inserimento** si torna all'elenco senza filtri, così il nuovo articolo è visibile.
- Dopo una **modifica** si torna all'elenco con i filtri di prima: se l'articolo non li rispetta più, non compare.

### Validazione

Le regole sono in `shared/validation.js`. Il client le usa per mostrare subito gli errori; il server le ripete perché le API si possono chiamare anche senza l'interfaccia.

## 6. Ricerca

La ricerca usa `instr()` e non `LIKE`: con `LIKE` i caratteri `%` e `_` sono jolly, quindi cercando `100%` si troverebbe anche "1000 pazienti". Il confronto avviene in minuscolo con una piccola funzione JavaScript registrata nel database, perché la `LOWER` di SQLite non converte le lettere accentate.

## 7. Test

| Componente | File | Test |
|---|---|---|
| Form articolo | `client/src/tests/ArticleForm.test.jsx` | 7 |
| Ricerca e filtri | `client/src/tests/SearchBar.test.jsx` | 6 |
| Navigazione e indirizzi | `client/src/tests/Navigation.test.jsx` | 13 |
| Citazioni | `client/src/tests/CitationsPanel.test.jsx` | 9 |
| Accesso | `client/src/tests/Auth.test.jsx` | 7 |
| API articoli | `server/tests/articles.test.js` | 11 |
| API ricerca | `server/tests/search.test.js` | 10 |
| API citazioni | `server/tests/citations.test.js` | 9 |
| API accesso e separazione dei dati | `server/tests/auth.test.js` | 11 |
| Server in produzione | `server/tests/production.test.js` | 3 |

I test del server avviano l'API con un database in memoria e non toccano i dati salvati. In quelli del client il server è simulato, quindi funzionano anche a server spento.

## 8. Possibili sviluppi

- Limite ai tentativi di accesso (per esempio con `express-rate-limit`)
- Recupero della password via e-mail
- Pagina pubblica in sola lettura per mostrare il portfolio
- Compilazione automatica dei campi a partire dal DOI
- Paginazione dell'elenco
