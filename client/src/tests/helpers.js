// helpers.js - dati e funzioni comuni ai test del client

// Simula la risposta di fetch: i componenti usano solo ok, status e json()
export function jsonResponse(body, status = 200) {
  return {
    ok: status < 400,
    status,
    json: async () => body,
  };
}

export const USER = { id: 1, username: 'demo' };

export const ARTICLE_1 = {
  id: 1,
  title: 'Reti neurali per la qualità dell’aria',
  authors: 'Rossi M., Bianchi L.',
  abstract: 'Un modello compatto per i sensori urbani.',
  publication_date: '2024-05-14',
  doi: '10.5555/esempio.1',
  citation_count: 2,
};

export const ARTICLE_2 = {
  id: 2,
  title: 'Didattica della statistica',
  authors: 'Esposito C.',
  abstract: 'Un percorso di laboratorio con dati reali.',
  publication_date: '2022-03-21',
  doi: null,
  citation_count: 0,
};
