# Guida alla configurazione

Come installare, configurare e pubblicare l'applicazione.

## Requisiti

- **Node.js 22.13 o successivo**, che include npm. È la prima versione in cui il modulo `node:sqlite` si usa senza opzioni speciali.

```bash
node --version
```

Con una versione più vecchia `npm install` nella cartella `server` si ferma e indica la versione richiesta. Chi usa `nvm` può eseguire `nvm install` nella cartella principale: la versione è scritta in `.nvmrc`.

## Installazione

Client e server sono due progetti distinti, ciascuno con le proprie dipendenze. La cartella `shared` non ha dipendenze.

```bash
cd server
npm install

cd ../client
npm install
```

## Database

Non c'è niente da configurare: al primo avvio il server crea il file `server/data/gestore-paper.db`.

Per avere un utente di prova con tre articoli di esempio:

```bash
cd server
npm run seed
```

Crea l'utente `demo` con password `demo1234`. Se esiste già, il comando non modifica nulla.

Per ricominciare da zero, ferma il server ed elimina la cartella `server/data`.

## Avvio in sviluppo

| Terminale | Cartella | Comando |
|---|---|---|
| 1 | `server` | `npm start` (oppure `npm run dev`, che si riavvia a ogni modifica) |
| 2 | `client` | `npm run dev` |

L'applicazione è su **http://localhost:5173**.

## Variabili d'ambiente del server

Sono tutte facoltative.

| Variabile | Predefinito | A cosa serve |
|---|---|---|
| `PORT` | `3001` | Porta del server |
| `DB_FILE` | `server/data/gestore-paper.db` | Percorso del file del database |
| `NODE_ENV` | - | Con `production` il cookie di sessione viaggia solo su HTTPS |

Se cambi `PORT` in sviluppo, aggiorna anche il proxy in `client/vite.config.js`.

## Test

```bash
cd server
npm test

cd ../client
npm test
```

## Messa in produzione

In produzione basta il server Express, che serve anche il client compilato.

**1. Compila il client**

```bash
cd client
npm ci
npm run build
```

Il risultato è nella cartella `client/dist`. In questo passaggio non impostare `NODE_ENV=production`: npm salterebbe Vite, che serve per compilare.

**2. Installa e avvia il server**

```bash
cd ../server
npm ci

# macOS / Linux
NODE_ENV=production npm start

# Windows (PowerShell)
$env:NODE_ENV="production"; npm start
```

L'applicazione completa è su `http://localhost:3001`: puoi provarla così anche sul tuo computer. Server e client vanno pubblicati insieme alla cartella `shared`, usata da entrambi.

**3. Aggiungi HTTPS**

Con `NODE_ENV=production` il login online funziona solo su HTTPS. Molti servizi di hosting lo forniscono già. Su un proprio server si può mettere davanti a Express un programma come [Caddy](https://caddyserver.com), che gestisce il certificato da solo:

```text
portfolio.esempio.it {
    reverse_proxy localhost:3001
}
```

**4. Controlla prima di pubblicare**

- [ ] Il disco è **permanente**: alcuni hosting gratuiti cancellano i file a ogni riavvio, e con loro il database. In quel caso imposta `DB_FILE` su un disco persistente.
- [ ] Non hai eseguito `npm run seed`: la password dell'utente demo è pubblica.
- [ ] Hai previsto una copia di sicurezza: ferma il server e copia il file `.db`.
- [ ] Hai aggiunto un limite ai tentativi di accesso, che il progetto non include.
- [ ] Un programma riavvia il server se si ferma (l'hosting stesso, `systemd` o `pm2`).

## Problemi comuni

| Problema | Soluzione |
|---|---|
| `EBADENGINE` durante `npm install` | Node è troppo vecchio: installa la versione LTS da nodejs.org |
| "Impossibile contattare il server" | Avvia il server nel primo terminale, poi premi "Riprova" |
| `EADDRINUSE` all'avvio | La porta è già occupata, spesso da un altro terminale con il server aperto: chiudilo o cambia `PORT` |
| Il login riesce ma si torna subito alla schermata di accesso | `NODE_ENV=production` senza HTTPS: il browser scarta il cookie |
| `npm` bloccato in PowerShell per i criteri di esecuzione | Usa il Prompt dei comandi (`cmd`) al posto di PowerShell |
