// App.jsx - componente principale: controlla l'accesso e decide quale schermata mostrare
//
// - senza login mostra solo la schermata di accesso (AuthForm)
// - con il login sceglie la schermata in base all'indirizzo (vedi router.js):
//   elenco, form articolo oppure citazioni
// - i dati degli articoli non sono qui: ogni schermata carica i propri dal server.
//   Così mostra sempre dati aggiornati, anche aprendo direttamente il suo indirizzo

import { useEffect, useRef, useState } from 'react';
import * as api from './api.js';
import { navigate, useRoute } from './router.js';
import AuthForm from './components/AuthForm.jsx';
import ArticlesPage from './components/ArticlesPage.jsx';
import ArticleFormPage from './components/ArticleFormPage.jsx';
import CitationsPanel from './components/CitationsPanel.jsx';
import './App.css';

export default function App() {
  const route = useRoute();
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [errorMessage, setErrorMessage] = useState('');

  // Ultimo indirizzo dell'elenco, filtri compresi: serve per tornarci da form e citazioni
  // - useRef e non useState: cambiarlo non deve ridisegnare la pagina
  const lastListUrl = useRef('/');

  useEffect(() => {
    if (route.name === 'list') lastListUrl.current = route.url;
  }, [route]);

  // All'avvio chiede al server se c'è già una sessione aperta
  async function loadUser() {
    setStatus('loading');
    try {
      const data = await api.getCurrentUser();
      setUser(data.user);
      setStatus('ready');
    } catch (error) {
      setErrorMessage(error.message);
      setStatus('error');
    }
  }

  // useEffect con [] = viene eseguito una volta, quando l'app compare sullo schermo
  useEffect(() => {
    loadUser();

    // api.js lancia questo evento se la sessione scade: torno alla schermata di accesso
    const handleExpired = () => setUser(null);
    window.addEventListener('session-expired', handleExpired);
    return () => window.removeEventListener('session-expired', handleExpired);
  }, []);

  async function handleLogout() {
    try {
      await api.logout();
      setUser(null);
      navigate('/');
    } catch (error) {
      window.alert(error.message);
    }
  }

  function backToList() {
    navigate(lastListUrl.current);
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Portfolio accademico</h1>

        {user && (
          <div className="header-actions">
            {route.name === 'list' && (
              <button onClick={() => navigate('/articoli/nuovo')}>Nuovo articolo</button>
            )}
            <span className="username">{user.username}</span>
            <button className="secondary" onClick={handleLogout}>
              Esci
            </button>
          </div>
        )}
      </header>

      <main>
        {status === 'loading' && <p className="message">Caricamento...</p>}

        {status === 'error' && (
          <div className="message error" role="alert">
            <p>{errorMessage}</p>
            <button onClick={loadUser}>Riprova</button>
          </div>
        )}

        {status === 'ready' && !user && <AuthForm onLogin={setUser} />}

        {/* key={route.url}: a ogni nuovo indirizzo React ricrea la schermata da zero,
            così non restano dati o campi compilati di quella precedente */}
        {status === 'ready' && user && (
          <>
            {route.name === 'list' && <ArticlesPage key={route.url} search={route.search} />}
            {route.name === 'new' && <ArticleFormPage key={route.url} onBack={backToList} />}
            {route.name === 'edit' && (
              <ArticleFormPage key={route.url} articleId={route.articleId} onBack={backToList} />
            )}
            {route.name === 'citations' && (
              <CitationsPanel key={route.url} articleId={route.articleId} onBack={backToList} />
            )}
            {route.name === 'notFound' && (
              <div className="message">
                <p>Questa pagina non esiste.</p>
                <button onClick={backToList}>Vai all&apos;elenco</button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

/*
 * CONCLUSIONE - client
 *
 * Cosa fa:
 * - Single Page Application React: accesso, elenco degli articoli, form di inserimento e modifica,
 *   pannello delle citazioni, ricerca e filtri per titolo, autore e anno
 * - tutti i dati arrivano dal server tramite api.js (fetch + async/await)
 *
 * Scelte principali:
 * - ogni schermata ha il suo indirizzo e carica i propri dati, App si occupa solo di accesso e navigazione
 * - dopo un salvataggio l'elenco viene richiesto di nuovo al server: è sempre coerente con i filtri
 * - i filtri sono nell'indirizzo: si può salvare o condividere una ricerca
 * - regole di validazione condivise con il server (shared/validation.js)
 * - layout responsive solo con CSS
 *
 * Punti critici:
 * - tornando all'elenco si fa una richiesta in più al server: accettabile, in cambio di dati sempre corretti
 * - uscendo da un form non salvato le modifiche si perdono senza avviso
 */
