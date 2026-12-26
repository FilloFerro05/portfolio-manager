// AuthForm.jsx - schermata di accesso e registrazione
//
// - un solo form per entrambe le operazioni (stato isRegistering): i campi sono gli stessi
// - il controllo sui dati si fa solo in registrazione: al login basta la risposta del server
// - autoComplete: aiuta il browser a proporre e salvare la password giusta

import { useState } from 'react';
import * as api from '../api.js';
import { validateCredentials } from '../../../shared/validation.js';

export default function AuthForm({ onLogin }) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState([]);
  const [sending, setSending] = useState(false);

  function switchMode() {
    setIsRegistering(!isRegistering);
    setErrors([]);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isRegistering) {
      const { errors: foundErrors } = validateCredentials({ username, password });
      if (foundErrors.length > 0) {
        setErrors(foundErrors);
        return;
      }
    }

    setErrors([]);
    setSending(true); // disattiva il pulsante per evitare doppi invii
    try {
      const credentials = { username: username.trim(), password };
      const data = isRegistering ? await api.register(credentials) : await api.login(credentials);
      onLogin(data.user);
      // App mostra il portfolio: non serve fare altro qui
    } catch (error) {
      setErrors([error.message]);
      setSending(false);
    }
  }

  return (
    <form className="panel auth-form" onSubmit={handleSubmit} noValidate>
      <h2>{isRegistering ? 'Crea un account' : 'Accedi'}</h2>
      <p className="panel-subtitle">
        {isRegistering
          ? 'Ogni account ha il suo portfolio, visibile solo a te.'
          : 'Entra per gestire il tuo portfolio di articoli.'}
      </p>

      {errors.length > 0 && (
        <ul className="form-errors" role="alert">
          {errors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}

      <div className="field">
        <label htmlFor="username">Nome utente</label>
        <input
          id="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="username"
          autoCapitalize="none"
        />
      </div>

      <div className="field">
        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete={isRegistering ? 'new-password' : 'current-password'}
        />
        {isRegistering && <span className="hint">Almeno 8 caratteri</span>}
      </div>

      <button type="submit" disabled={sending}>
        {isRegistering ? 'Registrati' : 'Entra'}
      </button>
      <button type="button" className="secondary" onClick={switchMode}>
        {isRegistering ? 'Ho già un account' : 'Crea un nuovo account'}
      </button>
    </form>
  );
}
