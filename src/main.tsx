/* Main entry point for the application - renders the root React component */
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './main.css'
import { registerServiceWorker, skipWaitingAndReload } from './registerSW'
import { toast } from 'sonner'

// Registro do Service Worker para PWA em produção ou preview
if (import.meta.env.PROD || window.location.protocol === 'https:') {
  registerServiceWorker({
    onNeedRefresh: () => {
      toast('Nova versão do AltGruas disponível!', {
        description: 'Clique para atualizar agora e carregar as últimas melhorias.',
        action: {
          label: 'Atualizar',
          onClick: () => skipWaitingAndReload(),
        },
        duration: 10000,
      })
    },
    onOfflineReady: () => {
      toast.success('AltGruas pronto para uso offline!', {
        description: 'Os recursos básicos foram baixados para acesso em campo.',
      })
    },
  })
}

// @skip-protected: Do not remove. Required for React rendering.
createRoot(document.getElementById('root')!).render(<App />)
