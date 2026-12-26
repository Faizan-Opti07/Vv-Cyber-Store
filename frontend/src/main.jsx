import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import { CatalogProvider } from './context/CatalogContext';
import { StoreProvider } from './context/StoreContext';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <CatalogProvider>
        <StoreProvider>
          <App />
        </StoreProvider>
      </CatalogProvider>
    </ErrorBoundary>
  </React.StrictMode>,
);
