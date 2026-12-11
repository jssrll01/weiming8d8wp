import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/motion.css';
import './styles/global.css';
import './styles/components.css';
import './styles/app.css';
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { installProtection } from './utils/protect.js';
import { initInstallPrompt, registerSW } from './utils/pwa.js';

installProtection();
initInstallPrompt();
registerSW();

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
