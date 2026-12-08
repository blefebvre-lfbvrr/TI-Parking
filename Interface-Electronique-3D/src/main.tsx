import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { ThumbView } from './ui/ThumbView';
import './ui/styles.css';

// « ?vignette=<id> » : rendu d'un composant seul (production des vignettes et des GLB).
const vignette = new URLSearchParams(location.search).get('vignette');

createRoot(document.getElementById('root')!).render(<StrictMode>{vignette ? <ThumbView id={vignette} /> : <App />}</StrictMode>);
