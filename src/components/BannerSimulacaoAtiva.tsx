import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase/client'
import {
  ROTULO_PAPEL_SIMULACAO,
  PapelSimulavel,
  voltarParaAdmin,
  sessaoDeSimulacaoAtiva,
  marcarSimulacaoAtiva,
} from '@/services/simulacaoPerfisService'
import { Button } from '@/components/ui/button'
import { Eye, LogOut } from 'lucide-react'

// Banner fixo e discreto exibido enquanto o admin está logado numa conta de
// simulação. Detecta a conta pelo e-mail sim.<papel>@altgruas.com.br.
export function BannerSimulacaoAtiva() {
  const [papel, setPapel] = useState<PapelSimulavel | null>(null)
  const [voltando, setVoltando] = useState(false)

  useEffect(() => {
    let ativo = true
    const detectar = async () => {
      const { data } = await supabase.auth.getUser()
      const email = data?.user?.email || ''
      const m = email.match(/^sim\.([a-z_]+)@altgruas\.com\.br$/)
      const papelDetectado = (m?.[1] as PapelSimulavel) || null
      if (!ativo) return
      setPapel(papelDetectado)
      marcarSimulacaoAtiva(papelDetectado)
    }
    detectar()
    return () => {
      ativo = false
    }
  }, [])

  const voltar = async () => {
    setVoltando(true)
    const resultado = await voltarParaAdmin()
    if (!resultado.ok) {
      // sem credencial em memória: sai para o login normal
      await supabase.auth.signOut()
      window.location.href = '/login'
    }
  }

  if (!papel) return null

  return (
    <div className="flex w-full items-center justify-between gap-3 border-b bg-amber-50 px-4 py-2 text-sm text-amber-900">
      <span className="flex items-center gap-2">
        <Eye className="h-4 w-4 shrink-0" />
        <span>
          Você está simulando o perfil <strong>{ROTULO_PAPEL_SIMULACAO[papel] || papel}</strong>. O
          que você vê é o que este perfil real vê.
        </span>
      </span>
      <Button size="sm" variant="outline" onClick={voltar} disabled={voltando}>
        <LogOut className="mr-2 h-4 w-4" />
        {voltando ? 'Voltando...' : 'Voltar ao meu perfil admin'}
      </Button>
    </div>
  )
}
