// Auth.test.jsx - test di accesso, registrazione, uscita e sessione scaduta
// Il server è simulato: "user" è l'utente collegato, null se nessuno ha fatto il login.

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from '../App.jsx';
import { jsonResponse, ARTICLE_1, USER } from './helpers.js';

function mockServer({ user = null, password = 'demo1234' } = {}) {
  let currentUser = user;

  const fetchMock = vi.fn(async (url, options = {}) => {
    const body = options.body ? JSON.parse(options.body) : null;

    if (url === '/api/auth/me') return jsonResponse({ user: currentUser });
    if (url === '/api/auth/login') {
      if (body.password !== password) {
        return jsonResponse({ error: 'Nome utente o password non corretti' }, 401);
      }
      currentUser = USER;
      return jsonResponse({ user: USER });
    }
    if (url === '/api/auth/register') return jsonResponse({ user: { id: 2, username: body.username } }, 201);
    if (url === '/api/auth/logout') return jsonResponse(null, 204);
    return jsonResponse([ARTICLE_1]);
  });

  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function fillForm(username, password) {
  fireEvent.change(screen.getByLabelText('Nome utente'), { target: { value: username } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } });
}

describe('Accesso', () => {
  it('senza login mostra la schermata di accesso e non chiede gli articoli', async () => {
    const fetchMock = mockServer();
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Accedi' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1); // solo la domanda "chi è collegato?"
  });

  it('con i dati giusti entra e mostra gli articoli', async () => {
    mockServer();
    render(<App />);
    await screen.findByRole('heading', { name: 'Accedi' });

    fillForm('demo', 'demo1234');
    fireEvent.click(screen.getByRole('button', { name: 'Entra' }));

    expect(await screen.findByText(ARTICLE_1.title)).toBeInTheDocument();
    expect(screen.getByText('demo')).toBeInTheDocument();
  });

  it('con la password sbagliata mostra l\'errore del server', async () => {
    mockServer();
    render(<App />);
    await screen.findByRole('heading', { name: 'Accedi' });

    fillForm('demo', 'sbagliata');
    fireEvent.click(screen.getByRole('button', { name: 'Entra' }));

    expect(await screen.findByText('Nome utente o password non corretti')).toBeInTheDocument();
  });

  it('in registrazione una password corta viene segnalata senza chiamare il server', async () => {
    const fetchMock = mockServer();
    render(<App />);
    await screen.findByRole('heading', { name: 'Accedi' });

    fireEvent.click(screen.getByRole('button', { name: 'Crea un nuovo account' }));
    fillForm('mario', '123');
    fireEvent.click(screen.getByRole('button', { name: 'Registrati' }));

    expect(screen.getByText('La password deve avere da 8 a 100 caratteri')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('la registrazione valida entra subito nel portfolio', async () => {
    mockServer();
    render(<App />);
    await screen.findByRole('heading', { name: 'Accedi' });

    fireEvent.click(screen.getByRole('button', { name: 'Crea un nuovo account' }));
    fillForm('mario', 'password-mario');
    fireEvent.click(screen.getByRole('button', { name: 'Registrati' }));

    expect(await screen.findByText('mario')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nuovo articolo' })).toBeInTheDocument();
  });

  it('"Esci" riporta alla schermata di accesso', async () => {
    mockServer({ user: USER });
    render(<App />);
    await screen.findByText(ARTICLE_1.title);

    fireEvent.click(screen.getByRole('button', { name: 'Esci' }));

    expect(await screen.findByRole('heading', { name: 'Accedi' })).toBeInTheDocument();
    expect(screen.queryByText(ARTICLE_1.title)).not.toBeInTheDocument();
  });

  it('se la sessione scade mostra di nuovo l\'accesso', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url) =>
      url === '/api/auth/me'
        ? jsonResponse({ user: USER })
        : jsonResponse({ error: 'Devi accedere per continuare' }, 401)
    ));
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Accedi' })).toBeInTheDocument();
  });
});
