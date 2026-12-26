// CitationsPanel.test.jsx - test del pannello delle citazioni

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import CitationsPanel from '../components/CitationsPanel.jsx';
import { jsonResponse, ARTICLE_1 } from './helpers.js';

const CITATIONS = [
  { id: 10, article_id: 1, text: 'Verdi A. (2022). Sensori a basso costo.', doi: '10.5555/citato.1' },
  { id: 11, article_id: 1, text: 'Neri P. (2023). Modelli compatti.', doi: null },
];

// Finto server per il pannello: dettaglio articolo, nuova citazione, modifica, cancellazione
function mockServer(citations = CITATIONS) {
  const fetchMock = vi.fn(async (url, options = {}) => {
    const method = options.method || 'GET';

    if (method === 'POST') {
      const body = JSON.parse(options.body);
      return jsonResponse({ id: 99, article_id: 1, text: body.text, doi: body.doi || null }, 201);
    }
    if (method === 'PUT') {
      const id = Number(url.split('/').pop());
      return jsonResponse({ id, article_id: 1, ...JSON.parse(options.body) });
    }
    if (method === 'DELETE') return jsonResponse(null, 204);
    return jsonResponse({ ...ARTICLE_1, citations });
  });

  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

// Monta il pannello e restituisce la funzione finta passata come prop
function renderPanel() {
  const onBack = vi.fn();
  render(<CitationsPanel articleId={1} onBack={onBack} />);
  return { onBack };
}

describe('CitationsPanel', () => {
  it('mostra le citazioni dell\'articolo dopo il caricamento', async () => {
    mockServer();
    renderPanel();

    expect(screen.getByText('Caricamento delle citazioni...')).toBeInTheDocument();
    expect(await screen.findByText(CITATIONS[0].text)).toBeInTheDocument();
    expect(screen.getByText(CITATIONS[1].text)).toBeInTheDocument();
    expect(screen.getByText('DOI: 10.5555/citato.1')).toBeInTheDocument();
  });

  it('se l\'articolo non ha citazioni lo dice chiaramente', async () => {
    mockServer([]);
    renderPanel();

    expect(await screen.findByText('Questo articolo non ha ancora citazioni.')).toBeInTheDocument();
  });

  it('aggiunge una citazione alla lista e svuota il form', async () => {
    mockServer();
    renderPanel();
    await screen.findByText(CITATIONS[0].text);

    fireEvent.change(screen.getByLabelText(/Testo della citazione/), {
      target: { value: 'Gialli R. (2024). Nuovo lavoro.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Aggiungi citazione' }));

    // il campo si svuota solo dopo la risposta del server finto: a quel punto la citazione è nella lista
    await waitFor(() => expect(screen.getByLabelText(/Testo della citazione/)).toHaveValue(''));
    expect(screen.getByText('Gialli R. (2024). Nuovo lavoro.')).toBeInTheDocument();
  });

  it('"Modifica" copia la citazione nel form e il salvataggio aggiorna la lista', async () => {
    const fetchMock = mockServer();
    renderPanel();
    await screen.findByText(CITATIONS[0].text);

    fireEvent.click(screen.getAllByRole('button', { name: 'Modifica' })[0]);
    expect(screen.getByLabelText(/Testo della citazione/)).toHaveValue(CITATIONS[0].text);
    expect(screen.getByLabelText(/DOI della citazione/)).toHaveValue(CITATIONS[0].doi);

    fireEvent.change(screen.getByLabelText(/Testo della citazione/), { target: { value: 'Testo corretto' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salva modifiche' }));

    await waitFor(() => expect(screen.queryByText(CITATIONS[0].text)).not.toBeInTheDocument());
    expect(screen.getByText('Testo corretto')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/citations/10',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ text: 'Testo corretto', doi: CITATIONS[0].doi }),
      })
    );
  });

  it('"Annulla" durante una modifica svuota il form e non cambia la citazione', async () => {
    const fetchMock = mockServer();
    renderPanel();
    await screen.findByText(CITATIONS[0].text);

    fireEvent.click(screen.getAllByRole('button', { name: 'Modifica' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Annulla' }));

    expect(screen.getByLabelText(/Testo della citazione/)).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Aggiungi citazione' })).toBeInTheDocument();
    expect(screen.getByText(CITATIONS[0].text)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('non invia una citazione senza testo', async () => {
    const fetchMock = mockServer();
    renderPanel();
    await screen.findByText(CITATIONS[0].text);

    fireEvent.click(screen.getByRole('button', { name: 'Aggiungi citazione' }));

    expect(screen.getByText('Il testo della citazione è obbligatorio')).toBeInTheDocument();
    // l'unica chiamata è quella del caricamento iniziale
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('elimina una citazione dopo la conferma', async () => {
    mockServer();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderPanel();
    await screen.findByText(CITATIONS[0].text);

    fireEvent.click(screen.getAllByRole('button', { name: 'Elimina' })[0]);

    await waitFor(() => expect(screen.queryByText(CITATIONS[0].text)).not.toBeInTheDocument());
    expect(screen.getByText(CITATIONS[1].text)).toBeInTheDocument();
  });

  it('mostra un messaggio se il caricamento fallisce', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ error: 'Articolo non trovato' }, 404)));
    renderPanel();

    expect(await screen.findByText('Articolo non trovato')).toBeInTheDocument();
  });

  it('"Torna all\'elenco" chiama onBack', async () => {
    mockServer();
    const { onBack } = renderPanel();

    fireEvent.click(screen.getByRole('button', { name: /Torna all'elenco/ }));

    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
