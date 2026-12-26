// SearchBar.test.jsx - test della ricerca e dei filtri

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import SearchBar from '../components/SearchBar.jsx';

describe('SearchBar', () => {
  it('invia titolo, autore e anno togliendo gli spazi superflui', () => {
    const onSearch = vi.fn();
    render(<SearchBar onSearch={onSearch} />);

    fireEvent.change(screen.getByLabelText('Titolo'), { target: { value: '  reti ' } });
    fireEvent.change(screen.getByLabelText('Autore'), { target: { value: 'Rossi' } });
    fireEvent.change(screen.getByLabelText('Anno'), { target: { value: '2024' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cerca' }));

    expect(onSearch).toHaveBeenCalledWith({ title: 'reti', author: 'Rossi', year: '2024' });
  });

  it('con tutti i campi vuoti cerca senza filtri (mostra tutti gli articoli)', () => {
    const onSearch = vi.fn();
    render(<SearchBar onSearch={onSearch} />);

    fireEvent.click(screen.getByRole('button', { name: 'Cerca' }));

    expect(onSearch).toHaveBeenCalledWith({ title: '', author: '', year: '' });
  });

  it('con un anno non valido mostra un errore e non cerca', () => {
    const onSearch = vi.fn();
    render(<SearchBar onSearch={onSearch} />);

    fireEvent.change(screen.getByLabelText('Anno'), { target: { value: '24' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cerca' }));

    expect(screen.getByText(/L'anno deve essere di 4 cifre/)).toBeInTheDocument();
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('"Azzera filtri" svuota i campi e ripete la ricerca senza filtri', () => {
    const onSearch = vi.fn();
    render(<SearchBar onSearch={onSearch} />);

    fireEvent.change(screen.getByLabelText('Titolo'), { target: { value: 'reti' } });
    fireEvent.click(screen.getByRole('button', { name: 'Azzera filtri' }));

    expect(screen.getByLabelText('Titolo')).toHaveValue('');
    expect(onSearch).toHaveBeenCalledWith({ title: '', author: '', year: '' });
  });

  it('mostra i filtri ricevuti, per esempio quando si torna all\'elenco', () => {
    render(
      <SearchBar initialFilters={{ title: 'reti', author: 'Rossi', year: '2024' }} onSearch={vi.fn()} />
    );

    expect(screen.getByLabelText('Titolo')).toHaveValue('reti');
    expect(screen.getByLabelText('Autore')).toHaveValue('Rossi');
    expect(screen.getByLabelText('Anno')).toHaveValue('2024');
  });

  it('dopo aver corretto l\'anno l\'errore scompare e la ricerca parte', () => {
    const onSearch = vi.fn();
    render(<SearchBar onSearch={onSearch} />);

    fireEvent.change(screen.getByLabelText('Anno'), { target: { value: 'abcd' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cerca' }));
    fireEvent.change(screen.getByLabelText('Anno'), { target: { value: '2023' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cerca' }));

    expect(screen.queryByText(/L'anno deve essere di 4 cifre/)).not.toBeInTheDocument();
    expect(onSearch).toHaveBeenCalledWith({ title: '', author: '', year: '2023' });
  });
});
