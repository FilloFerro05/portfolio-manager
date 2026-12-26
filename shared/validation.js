// validation.js - regole di validazione usate sia dal client sia dal server
//
// Perché un file condiviso:
// - prima le stesse regole erano scritte due volte e potevano diventare diverse
// - il client le usa per avvisare subito l'utente, senza aspettare la risposta del server
// - il server le usa perché non deve fidarsi del client: le API si possono chiamare anche senza l'interfaccia

const DOI_PATTERN = /^10\.\d{4,9}\/\S+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const YEAR_PATTERN = /^\d{4}$/;
const USERNAME_PATTERN = /^[A-Za-z0-9._-]{3,30}$/;

const DOI_ERROR = 'Il DOI non è valido (esempio: 10.1234/abcd)';
export const YEAR_ERROR = "L'anno deve essere di 4 cifre (esempio: 2024)";

// Restituisce il testo senza spazi iniziali e finali ('' se il valore non è una stringa)
function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Controlla che la data esista davvero (per esempio 2024-02-30 non esiste)
function isValidDate(value) {
  if (!DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function isValidYear(value) {
  return YEAR_PATTERN.test(value);
}

// Controlla un articolo e restituisce:
// - article: i dati puliti, pronti per il database
// - errors: l'elenco dei problemi (vuoto se è tutto corretto)
export function validateArticle(data = {}) {
  const article = {
    title: clean(data.title),
    authors: clean(data.authors),
    abstract: clean(data.abstract),
    publication_date: clean(data.publication_date),
    // un DOI vuoto diventa null, così non entra in conflitto con il vincolo UNIQUE
    doi: clean(data.doi) || null,
  };

  const errors = [];
  if (!article.title) errors.push('Il titolo è obbligatorio');
  if (!article.authors) errors.push('Inserisci almeno un autore');
  if (!article.abstract) errors.push("L'abstract è obbligatorio");
  if (!isValidDate(article.publication_date)) {
    errors.push('Inserisci una data di pubblicazione valida');
  }
  if (article.doi && !DOI_PATTERN.test(article.doi)) errors.push(DOI_ERROR);

  return { article, errors };
}

// Schema per le citazioni: testo obbligatorio, DOI facoltativo
export function validateCitation(data = {}) {
  const citation = {
    text: clean(data.text),
    doi: clean(data.doi) || null,
  };

  const errors = [];
  if (!citation.text) errors.push('Il testo della citazione è obbligatorio');
  if (citation.doi && !DOI_PATTERN.test(citation.doi)) errors.push(DOI_ERROR);

  return { citation, errors };
}

// Controlla i dati di registrazione
// - la password non viene ripulita con trim: gli spazi possono farne parte
export function validateCredentials(data = {}) {
  const credentials = {
    username: clean(data.username),
    password: typeof data.password === 'string' ? data.password : '',
  };

  const errors = [];
  if (!USERNAME_PATTERN.test(credentials.username)) {
    errors.push('Il nome utente deve avere da 3 a 30 caratteri (lettere, numeri, punto, trattino)');
  }
  if (credentials.password.length < 8 || credentials.password.length > 100) {
    errors.push('La password deve avere da 8 a 100 caratteri');
  }

  return { credentials, errors };
}
