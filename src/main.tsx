import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { initAutoHardRefresh } from './lib/versionGuard';

// Kick off cache-busting build check before mounting React so stale tabs hard-reload immediately
initAutoHardRefresh();

// Ensure self-hosted Burmese WOFF2 fonts resolve cleanly under any Vite BASE_URL
if (typeof document !== 'undefined') {
  const rawBase = import.meta.env.BASE_URL || '/';
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  const styleId = 'super-frozen-myanmar-fonts';
  if (!document.getElementById(styleId)) {
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      @font-face {
        font-family: 'MyanmarSquare';
        src: url('${base}fonts/myanmarsquare.woff2') format('woff2');
        font-weight: 400 800;
        font-style: normal;
        font-display: swap;
      }
      @font-face {
        font-family: 'MyanmarPhetsot';
        src: url('${base}fonts/myanmarphetsot.woff2') format('woff2');
        font-weight: 400 700;
        font-style: normal;
        font-display: swap;
      }
      @font-face {
        font-family: 'Pyidaungsu';
        src: url('${base}fonts/pyidaungsu.woff2') format('woff2');
        font-weight: 400 700;
        font-style: normal;
        font-display: swap;
      }
    `;
    document.head.appendChild(style);
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
