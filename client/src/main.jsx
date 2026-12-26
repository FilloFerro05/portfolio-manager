// main.jsx - punto di ingresso del client: monta il componente App nel div #root
// - StrictMode: in sviluppo segnala errori comuni 

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
