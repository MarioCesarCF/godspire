import { createRoot } from 'react-dom/client';
import '@fontsource-variable/grenze-gotisch';
import '@fontsource/alegreya-sans/400.css';
import '@fontsource/alegreya-sans/700.css';
import { App } from './App';
import { prepararAudio } from './audio';
import './estilo.css';
import { ouvirConvite } from './instalacao';

ouvirConvite();
prepararAudio();

const raiz = document.getElementById('raiz');
if (!raiz) throw new Error('Elemento #raiz ausente');
createRoot(raiz).render(<App />);
