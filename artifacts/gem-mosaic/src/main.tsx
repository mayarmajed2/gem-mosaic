import { createRoot } from 'react-dom/client';

import App from './App';
import { ErrorBoundary } from '@/components/error-boundary';
import { registerOfflineServiceWorker } from '@/lib/offline-sw';
import { installStaticApiInterceptor } from '@/lib/static-api';

import './index.css';

installStaticApiInterceptor();

createRoot(document.getElementById('root')!, {
  // Keeps caught errors off reportError(), which would raise the dev overlay.
  onCaughtError: (error, errorInfo) => {
    console.error(error, errorInfo.componentStack);
  },
}).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);

void registerOfflineServiceWorker(import.meta.env.BASE_URL);
