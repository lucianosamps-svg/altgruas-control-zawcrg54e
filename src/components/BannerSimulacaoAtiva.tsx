import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase/client'
import { ROTULO_PAPEL_SIMULACAO, voltarParaAdmin } from '@/services/simulacaoPerfisService'
import { Button } from '@/components/ui/button'
import { Eye, LogOut, ShieldAlert } from 'lucide-react'

// Banner fixo exibido enquanto o admin está numa conta de simulação.
// Detecta pelo e-mail persona-<perfil>@simulacao.local (padrão das personas)
// e também pelo antigo sim.<papel>@altgruas.com.br, para não quebrar histórico.
// Lembra sempre que a conta é SOMENTE LEITURA.
export function BannerSimulacaoAtiva() {
  const [papel, setPapel] = useState<string | null>(null)
  const [voltando, setVoltando] = useState(false)

  useEffect(() => {
    let ativo = true
    const detectar = async () => {
      const { data } = await supabase.auth.getUser()
      const email = data?.user?.email || ''

      const novo = email.match(/^persona-([a-z_]+)@simulacao\.local$/)
      const antigo = email.match(/^sim\.([a-z_]+)@altgruas\.com\.br$/)
      const detectado = novo?.[1] || antigo?.[1] || null

      if (!ativo) return
      setPapel(detectado)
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
      await supabase.auth.signOut()
      window.location.href = '/login'
    }
  }

  if (!papel) return null

  return (
    <div className="sticky top-0 z-50 flex w-full flex-wrap items-center justify-between gap-2 border-b border-amber-300 bg-amber-100 px-4 py-2 text-sm text-amber-950">
      <span className="flex flex-wrap items-center gap-2">
        <Eye className="h-4 w-4 shrink-0" />
        <span>
          Você está simulando o perfil <strong>{ROTULO_PAPEL_SIMULACAO[papel] || papel}</strong>
        </span>
        <span className="inline-flex items-center gap-1 rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide">
          <ShieldAlert className="h-3 w-3" />
          somente leitura
        </span>
      </span>
      <Button size="sm" variant="outline" onClick={voltar} disabled={voltando}>
        <LogOut className="mr-2 h-4 w-4" />
        {voltando ? 'Voltando...' : 'Voltar ao admin'}
      </Button>
    </div>
  )
}
