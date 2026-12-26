// Navigation.test.jsx - test della navigazione tra le schermate di App
// (elenco -> form -> elenco, elenco -> citazioni -> elenco), degli indirizzi e del caricamento dei dati.
// Il server è simulato sostituendo fetch con una funzione finta.

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../App.jsx';
import { jsonResponse, ARTICLE_1, ARTICLE_2, USER } from './helpers.js';

// Finto server con un utente già collegato: risponde in base all'indirizzo e al metodo della richiesta
function mockServer(articles = [ARTICLE_1, ARTICLE_2]) {
  const fetchMock = vi.fn(async (url, options = {}) => {
    const method = options.method || 'GET';
    const detail = url.match(/^\/api\/articles\/(\d+)$/);

    if (url === '/api/auth/me') return jsonResponse({ user: USER });
    if (method === 'POST') return jsonResponse({ ...ARTICLE_1, id: 3 }, 201);
    if (method === 'DELETE') return jsonResponse(null, 204);
    if (detail) {
      const article = articles.find((item) => item.id === Number(detail[1]));
      return jsonResponse({ ...article, citations: [] });
    }
    return jsonResponse(articles); // GET /api/articles con o senza filtri
  });

  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('Navigazione', () => {
  it('all\'avvio mostra il caricamento e poi l\'elenco degli articoli', async () => {
    mockServer();
    render(<App />);

    expect(screen.getByText('Caricamento...')).toBeInTheDocument();
    expect(await screen.findByText(ARTICLE_1.title)).toBeInTheDocument();
    expect(screen.getByText(ARTICLE_2.title)).toBeInTheDocument();
  });

  it('"Nuovo articolo" apre il form e "Annulla" riporta all\'elenco', async () => {
    mockServer();
    render(<App />);
    await screen.findByText(ARTICLE_1.title);

    fireEvent.click(screen.getByRole('button', { name: 'Nuovo articolo' }));
    expect(screen.getByRole('heading', { name: 'Nuovo articolo' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Annulla' }));
    expect(await screen.findByText(ARTICLE_1.title)).toBeInTheDocument();
  });

  it('"Modifica" apre il form con i dati dell\'articolo scelto', async () => {
    mockServer();
    render(<App />);
    await screen.findByText(ARTICLE_1.title);

    fireEvent.click(screen.getAllByRole('button', { name: 'Modifica' })[0]);

    expect(await screen.findByRole('heading', { name: 'Modifica articolo' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Titolo/)).toHaveValue(ARTICLE_1.title);
  });

  it('"Citazioni" apre il pannello e "Torna all\'elenco" torna indietro', async () => {
    mockServer();
    render(<App />);
    await screen.findByText(ARTICLE_1.title);

    fireEvent.click(screen.getByRole('button', { name: 'Citazioni (2)' }));
    expect(screen.getByRole('heading', { name: 'Citazioni' })).toBeInTheDocument();
    expect(await screen.findByText('Questo articolo non ha ancora citazioni.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Torna all'elenco/ }));
    expect(await screen.findByText(ARTICLE_2.title)).toBeInTheDocument();
  });

  it('la ricerca chiama il server con i filtri nell\'indirizzo', async () => {
    const fetchMock = mockServer();
    render(<App />);
    await screen.findByText(ARTICLE_1.title);

    fireEvent.change(screen.getByLabelText('Titolo'), { target: { value: 'reti' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cerca' }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/articles?title=reti', expect.any(Object))
    );
    expect(window.location.search).toBe('?title=reti');
  });

  it('aprendo direttamente un indirizzo mostra la schermata giusta', async () => {
    mockServer();
    window.history.replaceState(null, '', '/articoli/2/modifica');
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Modifica articolo' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Titolo/)).toHaveValue(ARTICLE_2.title);
  });

  it('il tasto "indietro" del browser riporta dalle citazioni all\'elenco', async () => {
    mockServer();
    render(<App />);
    await screen.findByText(ARTICLE_1.title);

    fireEvent.click(screen.getByRole('button', { name: 'Citazioni (2)' }));
    expect(window.location.pathname).toBe('/articoli/1/citazioni');

    window.history.back();
    expect(await screen.findByText(ARTICLE_2.title)).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
  });

  it('tornando dalle citazioni i filtri della ricerca sono ancora attivi', async () => {
    mockServer();
    window.history.replaceState(null, '', '/?title=reti');
    render(<App />);
    await screen.findByText(ARTICLE_1.title);

    fireEvent.click(screen.getByRole('button', { name: 'Citazioni (2)' }));
    fireEvent.click(screen.getByRole('button', { name: /Torna all'elenco/ }));

    expect(await screen.findByLabelText('Titolo')).toHaveValue('reti');
    expect(window.location.search).toBe('?title=reti');
  });

  it('dopo un inserimento con filtri attivi mostra l\'elenco completo ricaricato dal server', async () => {
    const fetchMock = mockServer();
    window.history.replaceState(null, '', '/?title=reti');
    render(<App />);
    await screen.findByText(ARTICLE_1.title);

    fireEvent.click(screen.getByRole('button', { name: 'Nuovo articolo' }));
    fireEvent.change(screen.getByLabelText(/Titolo/), { target: { value: 'Altro studio' } });
    fireEvent.change(screen.getByLabelText(/Autori/), { target: { value: 'Verdi A.' } });
    fireEvent.change(screen.getByLabelText(/Data di pubblicazione/), { target: { value: '2025-01-10' } });
    fireEvent.change(screen.getByLabelText(/Abstract/), { target: { value: 'Riassunto.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salva' }));

    // si torna all'elenco (di nuovo la barra di ricerca) con i campi dei filtri vuoti
    expect(await screen.findByRole('button', { name: 'Cerca' })).toBeInTheDocument();
    expect(screen.getByLabelText('Titolo')).toHaveValue('');
    // l'ultima richiesta è la nuova lettura dell'elenco, senza filtri e senza metodo POST
    const [url, options] = fetchMock.mock.calls.at(-1);
    expect(url).toBe('/api/articles');
    expect(options.method).toBe(undefined);
    expect(window.location.pathname + window.location.search).toBe('/');
  });

  it('un indirizzo inesistente mostra un messaggio', async () => {
    mockServer();
    window.history.replaceState(null, '', '/pagina/che-non-esiste');
    render(<App />);

    expect(await screen.findByText('Questa pagina non esiste.')).toBeInTheDocument();
  });

  it('con un elenco vuoto mostra "Nessun articolo trovato."', async () => {
    mockServer([]);
    render(<App />);

    expect(await screen.findByText('Nessun articolo trovato.')).toBeInTheDocument();
  });

  it('se il server non risponde mostra un messaggio di errore', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    render(<App />);

    expect(await screen.findByText(/Impossibile contattare il server/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Riprova' })).toBeInTheDocument();
  });

  it('"Elimina", dopo la conferma, toglie l\'articolo dall\'elenco', async () => {
    mockServer();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<App />);
    await screen.findByText(ARTICLE_1.title);

    fireEvent.click(screen.getAllByRole('button', { name: 'Elimina' })[0]);

    // waitFor ripete il controllo finché la risposta del server finto non aggiorna la lista
    await waitFor(() => expect(screen.queryByText(ARTICLE_1.title)).not.toBeInTheDocument());
    expect(screen.getByText(ARTICLE_2.title)).toBeInTheDocument();
  });
});
