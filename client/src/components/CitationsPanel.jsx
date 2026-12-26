// CitationsPanel.jsx - pannello per consultare, aggiungere, modificare e cancellare le citazioni
//
// - carica l'articolo e le sue citazioni da solo (useEffect) quando si apre
//   perché: funziona anche aprendo direttamente l'indirizzo /articoli/3/citazioni
// - tre situazioni sempre gestite: caricamento in corso, dati ricevuti, errore
// - un solo form per aggiungere e modificare, come in ArticleForm:
//   se editingId contiene un id sto modificando quella citazione, se è null ne aggiungo una nuova

import { useEffect, useRef, useState } from 'react';
import * as api from '../api.js';
import { validateCitation } from '../../../shared/validation.js';

export default function CitationsPanel({ articleId, onBack }) {
  const [title, setTitle] = useState('');
  const [citations, setCitations] = useState([]);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [loadError, setLoadError] = useState('');

  // campi del form
  const [editingId, setEditingId] = useState(null);
  const [text, setText] = useState('');
  const [doi, setDoi] = useState('');
  const [formError, setFormError] = useState('');
  const textField = useRef(null); // riferimento al campo di testo, per spostarci il cursore

  useEffect(() => {
    // ignore: se il pannello viene chiuso prima della risposta, non aggiorno lo stato
    let ignore = false;

    async function loadCitations() {
      try {
        const data = await api.getArticle(articleId);
        if (!ignore) {
          setTitle(data.title);
          setCitations(data.citations);
          setStatus('ready');
        }
      } catch (error) {
        if (!ignore) {
          setLoadError(error.message);
          setStatus('error');
        }
      }
    }

    loadCitations();
    return () => {
      ignore = true;
    };
  }, [articleId]);

  // Svuota il form e torna alla modalità "aggiungi"
  function resetForm() {
    setEditingId(null);
    setText('');
    setDoi('');
    setFormError('');
  }

  // Copia la citazione nel form e ci sposta il cursore: su smartphone il form può essere fuori schermo
  function startEditing(citation) {
    setEditingId(citation.id);
    setText(citation.text);
    setDoi(citation.doi ?? '');
    setFormError('');
    textField.current.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const { citation, errors } = validateCitation({ text, doi });
    if (errors.length > 0) {
      setFormError(errors.join('. '));
      return;
    }

    // map e spread creano un nuovo array: non modifico quello vecchio
    try {
      if (editingId) {
        const updated = await api.updateCitation(editingId, citation);
        setCitations((previous) => previous.map((item) => (item.id === updated.id ? updated : item)));
      } else {
        const created = await api.addCitation(articleId, citation);
        setCitations((previous) => [...previous, created]);
      }
      resetForm();
    } catch (error) {
      setFormError(error.message);
    }
  }

  async function handleDelete(citation) {
    if (!window.confirm('Eliminare questa citazione?')) return;

    try {
      await api.deleteCitation(citation.id);
      // filter crea un nuovo array senza la citazione cancellata
      setCitations((previous) => previous.filter((item) => item.id !== citation.id));
      if (citation.id === editingId) resetForm(); // la stavo modificando: non esiste più
    } catch (error) {
      setFormError(error.message);
    }
  }

  return (
    <section className="panel">
      <button className="secondary" onClick={onBack}>
        ← Torna all&apos;elenco
      </button>

      <h2>Citazioni</h2>
      {title && <p className="panel-subtitle">{title}</p>}

      {status === 'loading' && <p className="message">Caricamento delle citazioni...</p>}

      {status === 'error' && (
        <p className="message error" role="alert">
          {loadError}
        </p>
      )}

      {status === 'ready' && (
        <>
          {citations.length === 0 ? (
            <p className="message">Questo articolo non ha ancora citazioni.</p>
          ) : (
            // ol: lista numerata
            <ol className="citation-list">
              {citations.map((citation) => (
                <li key={citation.id}>
                  {/* citation-row: Flexbox qui e non su <li>, altrimenti il numero dell'elenco sparisce */}
                  <div className="citation-row">
                    <div>
                      <p>{citation.text}</p>
                      {citation.doi && (
                        <a href={`https://doi.org/${citation.doi}`} target="_blank" rel="noreferrer">
                          {`DOI: ${citation.doi}`}
                        </a>
                      )}
                    </div>
                    <div className="citation-actions">
                      <button className="secondary" onClick={() => startEditing(citation)}>
                        Modifica
                      </button>
                      <button className="danger" onClick={() => handleDelete(citation)}>
                        Elimina
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}

          <form className="citation-form" onSubmit={handleSubmit} noValidate>
            <h3>{editingId ? 'Modifica la citazione' : 'Aggiungi una citazione'}</h3>

            <div className="field">
              <label htmlFor="citation-text">Testo della citazione *</label>
              <textarea
                id="citation-text"
                ref={textField}
                rows={3}
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="Autore A. (2023). Titolo del lavoro citato. Rivista."
              />
            </div>

            <div className="field">
              <label htmlFor="citation-doi">DOI della citazione</label>
              <input
                id="citation-doi"
                value={doi}
                onChange={(event) => setDoi(event.target.value)}
                placeholder="10.1234/esempio"
              />
            </div>

            {formError && (
              <p className="field-error" role="alert">
                {formError}
              </p>
            )}

            <div className="form-actions">
              <button type="submit">{editingId ? 'Salva modifiche' : 'Aggiungi citazione'}</button>
              {editingId && (
                <button type="button" className="secondary" onClick={resetForm}>
                  Annulla
                </button>
              )}
            </div>
          </form>
        </>
      )}
    </section>
  );
}
