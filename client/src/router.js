// router.js - collega l'indirizzo del browser alla schermata da mostrare
//
// /                          elenco (con eventuali filtri: /?title=reti&year=2024)
// /articoli/nuovo            form per un nuovo articolo
// /articoli/3/modifica       form di modifica dell'articolo 3
// /articoli/3/citazioni      citazioni dell'articolo 3
//
// Perché: funzionano il tasto "indietro", l'aggiornamento della pagina e i link salvati nei preferiti
// Perché non React Router: gli indirizzi sono solo quattro e bastano le funzioni
// del browser (History API). Con più schermate passerei alla libreria

import { useEffect, useState } from 'react';

function readRoute() {
  const { pathname, search } = window.location;
  const url = pathname + search;

  if (pathname === '/') return { name: 'list', search, url };
  if (pathname === '/articoli/nuovo') return { name: 'new', url };

  const match = pathname.match(/^\/articoli\/([1-9]\d*)\/(modifica|citazioni)$/);
  if (match) return { name: match[2] === 'modifica' ? 'edit' : 'citations', articleId: Number(match[1]), url };

  return { name: 'notFound', url };
}

// Cambia indirizzo senza ricaricare la pagina
export function navigate(url) {
  // stesso indirizzo: non aggiungo una voce doppia alla cronologia
  if (url === window.location.pathname + window.location.search) return;

  window.history.pushState(null, '', url);
  // pushState non avvisa nessuno: lancio lo stesso evento del tasto "indietro"
  window.dispatchEvent(new PopStateEvent('popstate'));
}

// Hook: restituisce la schermata attuale e aggiorna il componente quando l'indirizzo cambia
export function useRoute() {
  const [route, setRoute] = useState(readRoute);

  useEffect(() => {
    const handleChange = () => setRoute(readRoute());
    window.addEventListener('popstate', handleChange);
    return () => window.removeEventListener('popstate', handleChange);
  }, []);

  return route;
}

// --- filtri di ricerca nell'indirizzo ---

// { title: 'reti', author: '', year: '' } -> '?title=reti' (solo i filtri compilati)
// - URLSearchParams codifica spazi e caratteri speciali al posto nostro
export function filtersToSearch(filters) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value.trim()) params.append(key, value.trim());
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

// '?title=reti' -> { title: 'reti', author: '', year: '' }
export function searchToFilters(search) {
  const params = new URLSearchParams(search);
  return {
    title: params.get('title') ?? '',
    author: params.get('author') ?? '',
    year: params.get('year') ?? '',
  };
}
