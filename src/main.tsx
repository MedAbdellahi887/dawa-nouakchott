import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { LimiteErreur, rechargerUneFois } from './components/Erreur'

// Après un nouveau déploiement, un onglet resté ouvert demande des fichiers JS
// qui n'existent plus : on recharge pour récupérer la nouvelle version.
window.addEventListener('vite:preloadError', (e) => {
  if (rechargerUneFois()) e.preventDefault()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LimiteErreur>
      <App />
    </LimiteErreur>
  </StrictMode>,
)
