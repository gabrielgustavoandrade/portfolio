import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App';
import './styles/tokens.css';

// Console note for curious developers
console.log(
  '%cHey there, curious developer.',
  'font-size: 16px; font-weight: 600; color: #f3ebd8;',
);
console.log(
  '%cReact + TypeScript + Vite · WebGL2 black hole · smart-date-input from npm.\nThree things are hidden on the way home. Say hi: gabrielgustavoandrade@gmail.com',
  'color: #ffb04a;',
);

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element not found');

const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

// Production pages are prerendered (scripts/prerender.mjs); dev starts empty.
if (rootElement.firstElementChild) {
  hydrateRoot(rootElement, app);
} else {
  createRoot(rootElement).render(app);
}
