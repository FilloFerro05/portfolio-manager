// ArticlesPage.jsx - pagina principale: ricerca ed elenco degli articoli
//
// - legge i filtri dall'indirizzo (search, per esempio "?title=reti") e chiede gli articoli al server
//   perché: l'elenco mostra sempre il risultato vero dei filtri attivi, anche dopo una modifica
// - SearchBar raccoglie i filtri, ArticleList disegna le schede

import { useEffect, useState } from 'react';
import * as api from '../api.js';
import { filtersToSearch, navigate, searchToFilters } from '../router.js';
import SearchBar from './SearchBar.jsx';
import ArticleList from './ArticleList.jsx';

export default function ArticlesPage({ search }) {
  const [articles, setArticles] = useState([]);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [errorMessage, setErrorMessage] = useState(''); // errore nel caricamento dell'elenco
  const [actionError, setActionError] = useState(''); // errore di un'azione (es. eliminazione)
  const [attempt, setAttempt] = useState(0); // aumenta con "Riprova" e fa ripartire useEffect

  const filters = searchToFilters(search);

  useEffect(() => {
    // ignore: se la pagina viene chiusa prima della risposta, non aggiorno lo stato
    let ignore = false;

    async function loadArticles() {
      setStatus('loading');
      try {
        const data = await api.getArticles(searchToFilters(search));
        if (!ignore) {
          setArticles(data);
          setStatus('ready');
        }
      } catch (error) {
        if (!ignore) {
          setErrorMessage(error.message);
          setStatus('error');
        }
      }
    }

    loadArticles();
    return () => {
      ignore = true;
    };
  }, [search, attempt]);

  async function handleDelete(article) {
    // conferma: l'eliminazione cancella anche le citazioni e non si può annullare
    if (!window.confirm(`Eliminare l'articolo "${article.title}" e le sue citazioni?`)) return;

    try {
      await api.deleteArticle(article.id);
      // filter crea un nuovo array invece di modificare quello esistente (immutabilità):
      // così React si accorge del cambiamento e ridisegna la lista
      setArticles((previous) => previous.filter((item) => item.id !== article.id));
      setActionError('');
    } catch (error) {
      setActionError(error.message);
    }
  }

  return (
    <>
      <SearchBar
        initialFilters={filters}
        onSearch={(newFilters) => navigate(`/${filtersToSearch(newFilters)}`)}
      />

      {actionError && (
        <p className="message error" role="alert">
          {actionError}
        </p>
      )}

      {/* le tre situazioni del caricamento: in corso, errore, dati pronti */}
      {status === 'loading' && <p className="message">Caricamento degli articoli...</p>}

      {status === 'error' && (
        <div className="message error" role="alert">
          <p>{errorMessage}</p>
          <button onClick={() => setAttempt(attempt + 1)}>Riprova</button>
        </div>
      )}

      {status === 'ready' && (
        <ArticleList
          articles={articles}
          onShowCitations={(article) => navigate(`/articoli/${article.id}/citazioni`)}
          onEdit={(article) => navigate(`/articoli/${article.id}/modifica`)}
          onDelete={handleDelete}
        />
      )}
    </>
  );
}
