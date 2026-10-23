/* Main entry point for the application - renders the root React component */
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './main.css'
import { registerServiceWorker, skipWaitingAndReload } from './registerSW'
import { toast } from 'sonner'

import { iniciarVerificacaoVersao } from './services/appUpdateService'

// Registro do Service Worker para PWA em produção ou preview
if (import.meta.env.PROD || window.location.protocol === 'https:') {
  registerServiceWorker({
    onNeedRefresh: () => {
      // Notificado pelo serviço e exibido pelo banner flutuante universal
      console.log('[PWA] Nova versão disponível para atualização.')
    },
    onOfflineReady: () => {
      toast.success('AltGruas pronto para uso offline!', {
        description: 'Recursos essenciais baixados para acesso em campo.',
      })
    },
  })
}

// Inicia verificação periódica de nova versão via version.json
iniciarVerificacaoVersao()

// @skip-protected: Do not remove. Required for React rendering.
createRoot(document.getElementById('root')!).render(<App />)
