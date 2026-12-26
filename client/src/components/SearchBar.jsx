// SearchBar.jsx - ricerca e filtri per titolo, autore e anno
//
// - componenti controllati: il valore di ogni campo vive nello stato (useState)
// - la ricerca parte al click su "Cerca" (non a ogni lettera)
//   perché: meno richieste al server e nessun risultato che "salta" mentre si scrive
// - il filtro vero lo fa il server: qui si raccolgono solo i valori

import { useState } from 'react';
import { isValidYear, YEAR_ERROR } from '../../../shared/validation.js';

const EMPTY_FILTERS = { title: '', author: '', year: '' };

export default function SearchBar({ initialFilters = EMPTY_FILTERS, onSearch }) {
  // initialFilters: quando si torna all'elenco i campi mostrano l'ultima ricerca fatta
  const [title, setTitle] = useState(initialFilters.title);
  const [author, setAuthor] = useState(initialFilters.author);
  const [year, setYear] = useState(initialFilters.year);
  const [error, setError] = useState('');

  function handleSubmit(event) {
    // evita che il browser ricarichi la pagina (comportamento standard dei form)
    event.preventDefault();

    const cleanYear = year.trim();
    // stesso controllo del server: avviso subito l'utente senza fare la richiesta
    if (cleanYear && !isValidYear(cleanYear)) {
      setError(YEAR_ERROR);
      return;
    }

    setError('');
    onSearch({ title: title.trim(), author: author.trim(), year: cleanYear });
  }

  function handleReset() {
    setTitle('');
    setAuthor('');
    setYear('');
    setError('');
    onSearch(EMPTY_FILTERS);
  }

  return (
    <form className="search-bar" onSubmit={handleSubmit} role="search">
      <div className="field">
        <label htmlFor="search-title">Titolo</label>
        <input
          id="search-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Parola del titolo"
        />
      </div>

      <div className="field">
        <label htmlFor="search-author">Autore</label>
        <input
          id="search-author"
          value={author}
          onChange={(event) => setAuthor(event.target.value)}
          placeholder="Cognome"
        />
      </div>

      <div className="field field-small">
        <label htmlFor="search-year">Anno</label>
        <input
          id="search-year"
          value={year}
          onChange={(event) => setYear(event.target.value)}
          placeholder="es. 2024"
          inputMode="numeric"
          maxLength={4}
        />
      </div>

      <div className="search-actions">
        <button type="submit">Cerca</button>
        <button type="button" className="secondary" onClick={handleReset}>
          Azzera filtri
        </button>
      </div>

      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
