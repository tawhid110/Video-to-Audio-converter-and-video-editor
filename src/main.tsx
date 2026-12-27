import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App';
import './index.css';

registerSW({
  immediate: true,
  onRegisterError(error) {
    console.error('[pwa:registerSW]', error);
  },
});

createRoot(document.getElementById('root')!).render(<App />);
