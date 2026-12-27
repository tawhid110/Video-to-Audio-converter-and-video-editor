import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App';
import {markServiceWorkerUpdateReady, setServiceWorkerUpdateAction} from './features/pwa/update';
import './index.css';

setServiceWorkerUpdateAction(registerSW({
  immediate: true,
  onNeedRefresh() {
    markServiceWorkerUpdateReady();
  },
  onRegisterError(error) {
    console.error('[pwa:registerSW]', error);
  },
}));

createRoot(document.getElementById('root')!).render(<App />);
