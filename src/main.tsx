import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { LanguageProvider } from './context/LanguageContext.tsx';
import { initGoogleAdSense } from './lib/adsense.ts';
import './index.css';

initGoogleAdSense();

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <AuthProvider>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </AuthProvider>
  </ErrorBoundary>
);
