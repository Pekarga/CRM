import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import WebGate from './components/WebGate.jsx';
import { isWeb } from './lib/api.js';
import './styles.css';

createRoot(document.getElementById('root')).render(isWeb ? <WebGate><App /></WebGate> : <App />);
