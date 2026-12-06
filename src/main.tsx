import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (location.hostname !== "app.ladoble.local") {
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(<App />);
