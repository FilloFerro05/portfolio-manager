// seed.js - crea un utente demo con alcuni articoli di esempio (comando: npm run seed)
//
// Perché: dopo l'installazione si vede subito l'app con dei dati, senza inserirli a mano
// - articoli e autori sono inventati; il prefisso DOI 10.5555 è riservato agli esempi
// - se l'utente demo esiste già non fa nulla, così non crea doppioni
// - la password è pubblica: questo comando serve solo per provare l'app sul proprio computer

import { DB_FILE, openDatabase } from './db.js';
import { hashPassword } from './auth.js';

const DEMO_USER = { username: 'demo', password: 'demo1234' };

const db = openDatabase(DB_FILE);

const existingUser = db.prepare('SELECT id FROM users WHERE username = ?').get(DEMO_USER.username);

if (existingUser) {
  console.log(`L'utente "${DEMO_USER.username}" esiste già: nessun dato inserito.`);
} else {
  const { lastInsertRowid: userId } = db
    .prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)')
    .run(DEMO_USER.username, await hashPassword(DEMO_USER.password));

  const examples = [
    {
      title: 'Reti neurali leggere per il monitoraggio della qualità dell’aria',
      authors: 'Rossi M., Bianchi L.',
      abstract: 'Proponiamo un modello compatto per stimare il particolato urbano da sensori a basso costo.',
      publication_date: '2024-05-14',
      doi: '10.5555/esempio.2024.001',
      citations: [
        { text: 'Verdi A. (2022). Sensori a basso costo in città. Rivista di Ambiente, 12(3).', doi: '10.5555/esempio.2022.017' },
        { text: 'Neri P., Gallo S. (2023). Modelli compatti per dispositivi embedded.', doi: null },
      ],
    },
    {
      title: 'Analisi delle citazioni nei progetti open source',
      authors: 'Bianchi L., Conti F.',
      abstract: 'Studiamo come i progetti software citano gli articoli scientifici che implementano.',
      publication_date: '2023-11-02',
      doi: '10.5555/esempio.2023.042',
      citations: [
        { text: 'Romano G. (2021). Software e letteratura scientifica. Atti del convegno SIS.', doi: null },
      ],
    },
    {
      title: 'Didattica della statistica con dati reali',
      authors: 'Esposito C.',
      abstract: 'Un percorso di laboratorio basato su dataset pubblici per corsi introduttivi.',
      publication_date: '2022-03-21',
      doi: null,
      citations: [],
    },
  ];

  const insertArticle = db.prepare(
    'INSERT INTO articles (user_id, title, authors, abstract, publication_date, doi) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const insertCitation = db.prepare('INSERT INTO citations (article_id, text, doi) VALUES (?, ?, ?)');

  for (const example of examples) {
    const result = insertArticle.run(
      userId,
      example.title,
      example.authors,
      example.abstract,
      example.publication_date,
      example.doi
    );
    for (const citation of example.citations) {
      insertCitation.run(Number(result.lastInsertRowid), citation.text, citation.doi);
    }
  }

  console.log(`Inseriti ${examples.length} articoli di esempio.`);
  console.log(`Accedi con nome utente "${DEMO_USER.username}" e password "${DEMO_USER.password}".`);
}
