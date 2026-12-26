# 📚 Gestore di Portfolio Accademico

Applicazione web **full-stack** con cui un ricercatore gestisce i propri articoli scientifici: li inserisce, li cerca e collega a ciascuno le sue citazioni. Front-end in **React**, API REST in **Node.js + Express**, database **SQLite** e accesso con account personale.

![Elenco degli articoli con ricerca e filtri](docs/img/elenco.png)

---

## Il problema

Molti ricercatori gestiscono ancora i propri articoli a mano, tra fogli di calcolo, cartelle e profili sparsi su piattaforme diverse. Trovare una pubblicazione o ricostruire le citazioni di un lavoro diventa lento, e la presentazione del portfolio risulta poco curata.

Questo progetto raccoglie tutto in **un unico strumento**, utilizzabile sia da computer sia da smartphone.

## Come funziona

1. **Accesso**: ogni utente si registra e vede solo il proprio portfolio.
2. **Articoli**: inserimento, modifica ed eliminazione con titolo, autori, abstract, data di pubblicazione e DOI.
3. **Citazioni**: ogni articolo ha un pannello in cui consultarle, aggiungerle, modificarle ed eliminarle.
4. **Ricerca**: filtri per titolo, autore e anno, combinabili tra loro. I filtri restano nell'indirizzo della pagina, quindi una ricerca si può salvare nei preferiti.
5. **Layout responsive**: più colonne su desktop, una sola su smartphone.

| Citazioni | Smartphone |
|---|---|
| ![Pannello delle citazioni in modifica](docs/img/citazioni.png) | ![Elenco degli articoli su smartphone](docs/img/smartphone.png) |

### Perché SQLite

È un vero database SQL, ma è già incluso in Node: non c'è nessun servizio da installare e tutti i dati stanno in un solo file. Per un portfolio personale è la soluzione più semplice; in cambio richiede Node 22.13 o successivo.

### Perché le sessioni e non i token JWT

Con le sessioni salvate nel database, il logout cancella davvero l'accesso. Il codice di sessione viaggia in un cookie `httpOnly`, che il codice JavaScript della pagina non può leggere, e non servono librerie aggiuntive.

## Risultati

- **86 test automatici**: 44 sulle API e 42 sui componenti React, compresi i casi limite (campi vuoti, ricerche senza risultati, sessione scaduta, server spento).
- **Dati separati per utente**: i test verificano che un utente non possa leggere, modificare o eliminare articoli e citazioni di un altro.
- **Elenco sempre coerente**: dopo ogni salvataggio viene richiesto di nuovo al server, quindi rispetta i filtri attivi.
- **Validazione scritta una volta sola**: client e server usano le stesse regole, nella cartella `shared`.

## Stack

- **Front-end**: React 19, Vite, CSS (Grid e Flexbox)
- **Back-end**: Node.js, Express 5
- **Database**: SQLite (`node:sqlite`)
- **Sicurezza**: `scrypt` per le password e cookie di sessione, con il modulo `node:crypto`
- **Test**: Vitest e Testing Library (client), `node:test` (server)

## Struttura

```text
gestore-portfolio-paper/
├── client/                     # front-end React
│   ├── src/
│   │   ├── App.jsx             # accesso e scelta della schermata
│   │   ├── router.js           # collega gli indirizzi alle schermate
│   │   ├── api.js              # tutte le chiamate al server
│   │   ├── App.css             # stile e layout responsive
│   │   ├── components/         # schermate, form ed elenco
│   │   └── tests/              # test dei componenti
│   └── vite.config.js
├── server/                     # back-end Express
│   ├── src/
│   │   ├── index.js            # avvio del server
│   │   ├── app.js              # rotte e gestione degli errori
│   │   ├── auth.js             # password, sessioni e controllo degli accessi
│   │   ├── db.js               # database e tabelle
│   │   ├── seed.js             # utente demo con dati di esempio
│   │   └── routes/             # accesso, articoli, citazioni
│   └── tests/                  # test delle API
├── shared/
│   └── validation.js           # regole di validazione comuni a client e server
├── docs/
│   ├── DOCUMENTAZIONE_TECNICA.md
│   ├── GUIDA_CONFIGURAZIONE.md
│   └── img/
├── .gitignore
├── .nvmrc
└── README.md
```

## Come avviarlo

Serve **Node.js 22.13 o successivo** ([nodejs.org](https://nodejs.org)).

```bash
git clone https://github.com/FilloFerro05/gestore-portfolio-paper.git
cd gestore-portfolio-paper
```

**Terminale 1 - server**

```bash
cd server
npm install
npm run seed
npm start
```

**Terminale 2 - client**

```bash
cd client
npm install
npm run dev
```

Apri **http://localhost:5173** ed entra con l'utente di prova creato da `npm run seed`: nome utente `demo`, password `demo1234`. In alternativa crea un nuovo account.

Per eseguire i test: `npm test` dentro `server` e dentro `client`.

## Documentazione

- [Documentazione tecnica](docs/DOCUMENTAZIONE_TECNICA.md): architettura, dati, API, sicurezza, scelte progettuali e test.
- [Guida alla configurazione](docs/GUIDA_CONFIGURAZIONE.md): installazione, variabili d'ambiente, messa in produzione e problemi comuni.

## Limiti noti

- **Nessun limite ai tentativi di accesso**: prima di pubblicare l'app su Internet andrebbe aggiunto.
- **Nessun recupero della password**: richiederebbe l'invio di e-mail.
- **Gli autori sono un testo unico**, non profili separati.
- **Nessuna paginazione**: con migliaia di articoli l'elenco andrebbe diviso in pagine.
- **Un solo file di database**: adatto a un singolo server; per usarne più di uno servirebbe un database come PostgreSQL.

---

Progetto realizzato da **Filippo** · GitHub: [@FilloFerro05](https://github.com/FilloFerro05)
