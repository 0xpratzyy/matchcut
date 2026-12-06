import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {App} from './App';
import {initAnalytics} from './analytics';
import './styles.css';
import './refs-footer.css';
import './refs-upsell.css';

initAnalytics();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
