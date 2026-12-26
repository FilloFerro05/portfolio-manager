// ArticleForm.jsx - form per inserire un nuovo articolo o modificarne uno esistente
//
// - un solo form per entrambe le operazioni: se riceve initialArticle è in modalità modifica
//   perché: i campi sono identici, evito di scrivere due componenti quasi uguali
// - componenti controllati: tutti i valori sono in un unico oggetto di stato (values)
// - controlli sui campi obbligatori prima di inviare, con le stesse regole del server (shared/validation.js)
// - gli errori del server vengono mostrati nello stesso punto

import { useState } from 'react';
import { validateArticle } from '../../../shared/validation.js';

const EMPTY_ARTICLE = { title: '', authors: '', publication_date: '', doi: '', abstract: '' };

export default function ArticleForm({ initialArticle, onSave, onCancel }) {
  const isEditing = Boolean(initialArticle);

  // useState con una funzione: il valore iniziale viene calcolato una sola volta
  const [values, setValues] = useState(() =>
    isEditing
      ? {
          title: initialArticle.title,
          authors: initialArticle.authors,
          publication_date: initialArticle.publication_date,
          doi: initialArticle.doi ?? '', // il server restituisce null se il DOI manca
          abstract: initialArticle.abstract,
        }
      : EMPTY_ARTICLE
  );
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);

  // Un solo gestore per tutti i campi: usa l'attributo name per sapere quale aggiornare
  // - { ...previous }: creo un nuovo oggetto invece di modificare quello vecchio (immutabilità)
  function handleChange(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    // article = dati già puliti (senza spazi superflui), pronti da inviare
    const { article, errors: foundErrors } = validateArticle(values);
    if (foundErrors.length > 0) {
      setErrors(foundErrors);
      return; // non invio nulla al server
    }

    setErrors([]);
    setSaving(true); // disattiva "Salva" per evitare doppi invii
    try {
      await onSave(article);
      // se il salvataggio riesce, ArticleFormPage chiude il form: non serve fare altro qui
    } catch (error) {
      setErrors([error.message]);
      setSaving(false);
    }
  }

  return (
    // noValidate: uso i miei messaggi in italiano invece dei fumetti del browser
    <form className="panel article-form" onSubmit={handleSubmit} noValidate>
      <h2>{isEditing ? 'Modifica articolo' : 'Nuovo articolo'}</h2>

      {errors.length > 0 && (
        <ul className="form-errors" role="alert">
          {errors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}

      <div className="field">
        <label htmlFor="title">Titolo *</label>
        <input id="title" name="title" value={values.title} onChange={handleChange} />
      </div>

      <div className="field">
        <label htmlFor="authors">Autori *</label>
        <input
          id="authors"
          name="authors"
          value={values.authors}
          onChange={handleChange}
          placeholder="Rossi M., Bianchi L."
        />
      </div>

      {/* form-row: data e DOI affiancati su desktop, uno sotto l'altro su smartphone */}
      <div className="form-row">
        <div className="field">
          <label htmlFor="publication_date">Data di pubblicazione *</label>
          <input
            id="publication_date"
            name="publication_date"
            type="date"
            value={values.publication_date}
            onChange={handleChange}
          />
        </div>

        <div className="field">
          <label htmlFor="doi">DOI</label>
          <input
            id="doi"
            name="doi"
            value={values.doi}
            onChange={handleChange}
            placeholder="10.1234/esempio"
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="abstract">Abstract *</label>
        <textarea
          id="abstract"
          name="abstract"
          rows={5}
          value={values.abstract}
          onChange={handleChange}
        />
      </div>

      <div className="form-actions">
        <button type="submit" disabled={saving}>
          {saving ? 'Salvataggio...' : 'Salva'}
        </button>
        <button type="button" className="secondary" onClick={onCancel}>
          Annulla
        </button>
      </div>
    </form>
  );
}
