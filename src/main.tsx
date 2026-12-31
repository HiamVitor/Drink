import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ALL_OFFLINE_IMAGES } from './data/photos';
import './index.css';

// Register service worker and warm offline cache with all local drink photography
if ('serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onRegisteredSW() {
      if ('caches' in window) {
        caches
          .open('carias-drink-images')
          .then((cache) => Promise.allSettled(ALL_OFFLINE_IMAGES.map((url) => cache.add(url))))
          .catch(() => {
            // Silently ignore cache warm errors
          });
      }
    },
  });
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
