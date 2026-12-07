import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { initServices } from '@/services';

// Load the active data layer (mock or REST) before rendering.
initServices().then(async () => {
  const { App } = await import('@/app/App');
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
