// ArticleForm.test.jsx - test del form di inserimento e modifica
// Il form riceve onSave e onCancel come props: nei test sono funzioni finte (vi.fn)
// che registrano come vengono chiamate.

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ArticleForm from '../components/ArticleForm.jsx';
import { ARTICLE_1 } from './helpers.js';

// Compila i campi obbligatori con dati validi
function fillRequiredFields() {
  fireEvent.change(screen.getByLabelText(/Titolo/), { target: { value: '  Nuovo studio  ' } });
  fireEvent.change(screen.getByLabelText(/Autori/), { target: { value: 'Verdi A.' } });
  fireEvent.change(screen.getByLabelText(/Data di pubblicazione/), { target: { value: '2025-01-10' } });
  fireEvent.change(screen.getByLabelText(/Abstract/), { target: { value: 'Riassunto.' } });
}

describe('ArticleForm', () => {
  it('senza articolo iniziale mostra il form vuoto per un nuovo articolo', () => {
    render(<ArticleForm initialArticle={null} onSave={vi.fn()} onCancel={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Nuovo articolo' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Titolo/)).toHaveValue('');
  });

  it('in modifica mostra i campi già compilati con i dati dell\'articolo', () => {
    render(<ArticleForm initialArticle={ARTICLE_1} onSave={vi.fn()} onCancel={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Modifica articolo' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Titolo/)).toHaveValue(ARTICLE_1.title);
    expect(screen.getByLabelText(/DOI/)).toHaveValue(ARTICLE_1.doi);
  });

  it('con i campi obbligatori vuoti mostra gli errori e non salva', () => {
    const onSave = vi.fn();
    render(<ArticleForm initialArticle={null} onSave={onSave} onCancel={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Salva' }));

    expect(screen.getByText('Il titolo è obbligatorio')).toBeInTheDocument();
    expect(screen.getByText('Inserisci almeno un autore')).toBeInTheDocument();
    expect(screen.getByText("L'abstract è obbligatorio")).toBeInTheDocument();
    expect(screen.getByText('Inserisci una data di pubblicazione valida')).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('segnala un DOI scritto nel formato sbagliato', () => {
    const onSave = vi.fn();
    render(<ArticleForm initialArticle={null} onSave={onSave} onCancel={vi.fn()} />);

    fillRequiredFields();
    fireEvent.change(screen.getByLabelText(/DOI/), { target: { value: 'doi-sbagliato' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salva' }));

    expect(screen.getByText(/Il DOI non è valido/)).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('con dati validi chiama onSave con i valori senza spazi superflui', () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<ArticleForm initialArticle={null} onSave={onSave} onCancel={vi.fn()} />);

    fillRequiredFields();
    fireEvent.click(screen.getByRole('button', { name: 'Salva' }));

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith({
      title: 'Nuovo studio',
      authors: 'Verdi A.',
      publication_date: '2025-01-10',
      doi: null,
      abstract: 'Riassunto.',
    });
  });

  it('mostra l\'errore restituito dal server (per esempio DOI già usato)', async () => {
    const onSave = vi.fn().mockRejectedValue(new Error('Esiste già un articolo con questo DOI'));
    render(<ArticleForm initialArticle={null} onSave={onSave} onCancel={vi.fn()} />);

    fillRequiredFields();
    fireEvent.click(screen.getByRole('button', { name: 'Salva' }));

    expect(await screen.findByText('Esiste già un articolo con questo DOI')).toBeInTheDocument();
  });

  it('il pulsante Annulla chiama onCancel', () => {
    const onCancel = vi.fn();
    render(<ArticleForm initialArticle={null} onSave={vi.fn()} onCancel={onCancel} />);

    fireEvent.click(screen.getByRole('button', { name: 'Annulla' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
