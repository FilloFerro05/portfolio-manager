// ArticleList.jsx - elenco degli articoli in una griglia di schede
//
// - componente "di sola presentazione": riceve i dati e le funzioni da ArticlesPage, non chiama il server
//   perché: è più semplice da riusare e da testare
// - ogni scheda ha tre azioni: citazioni, modifica, elimina

// Converte 2024-05-14 in 14/05/2024
// - dividiamo la stringa invece di usare new Date()
export function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

export default function ArticleList({ articles, onShowCitations, onEdit, onDelete }) {
  if (articles.length === 0) {
    return <p className="message">Nessun articolo trovato.</p>;
  }

  return (
    <ul className="article-grid">
      {articles.map((article) => (
        // key: React la usa per capire quale scheda è cambiata, deve essere unica (l'id)
        <li key={article.id} className="article-card">
          <h2>{article.title}</h2>
          <p className="authors">{article.authors}</p>
          <p className="meta">{`Pubblicato il ${formatDate(article.publication_date)}`}</p>

          {article.doi && (
            <p className="meta">
              {'DOI: '}
              {/* il DOI diventa un link alla pagina ufficiale dell'articolo */}
              <a href={`https://doi.org/${article.doi}`} target="_blank" rel="noreferrer">
                {article.doi}
              </a>
            </p>
          )}

          <p className="abstract">{article.abstract}</p>

          <div className="card-actions">
            <button onClick={() => onShowCitations(article)}>
              {`Citazioni (${article.citation_count})`}
            </button>
            <button className="secondary" onClick={() => onEdit(article)}>
              Modifica
            </button>
            <button className="danger" onClick={() => onDelete(article)}>
              Elimina
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
