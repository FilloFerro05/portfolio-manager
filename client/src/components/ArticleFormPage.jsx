// ArticleFormPage.jsx - carica l'articolo da modificare e salva i dati del form
//
// - separato da ArticleForm: qui ci sono le chiamate al server, là solo i campi e i controlli
//   perché: il form resta semplice da testare
// - senza articleId il form è vuoto e crea un nuovo articolo

import { useEffect, useState } from 'react';
import * as api from '../api.js';
import { navigate } from '../router.js';
import ArticleForm from './ArticleForm.jsx';

export default function ArticleFormPage({ articleId, onBack }) {
  const [article, setArticle] = useState(null);
  const [status, setStatus] = useState(articleId ? 'loading' : 'ready'); // 'loading' | 'ready' | 'error'
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!articleId) return undefined; // nuovo articolo: niente da caricare
    let ignore = false;

    async function loadArticle() {
      try {
        const data = await api.getArticle(articleId);
        if (!ignore) {
          setArticle(data);
          setStatus('ready');
        }
      } catch (error) {
        if (!ignore) {
          setErrorMessage(error.message);
          setStatus('error');
        }
      }
    }

    loadArticle();
    return () => {
      ignore = true;
    };
  }, [articleId]);

  // Se il server risponde con un errore, l'eccezione arriva al form che la mostra
  async function handleSave(articleData) {
    if (articleId) {
      await api.updateArticle(articleId, articleData);
      onBack(); // torna all'elenco con i filtri di prima
    } else {
      await api.createArticle(articleData);
      navigate('/'); // elenco senza filtri: così il nuovo articolo si vede di sicuro
    }
  }

  if (status === 'loading') return <p className="message">Caricamento dell&apos;articolo...</p>;

  if (status === 'error') {
    return (
      <div className="message error" role="alert">
        <p>{errorMessage}</p>
        <button onClick={onBack}>Torna all&apos;elenco</button>
      </div>
    );
  }

  return <ArticleForm initialArticle={article} onSave={handleSave} onCancel={onBack} />;
}
