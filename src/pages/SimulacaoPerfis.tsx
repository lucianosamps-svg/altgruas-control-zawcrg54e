import { useEffect, useState } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { useToast } from '@/hooks/use-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { AlertTriangle, LogIn, RefreshCw, ShieldCheck, Eye, ArrowLeft } from 'lucide-react'
import {
  listarPersonas,
  provisionarPersonas,
  iniciarSimulacao,
  voltarParaAdmin,
  sessaoDeSimulacaoAtiva,
  PersonaSimulacao,
} from '@/services/simulacaoPerfisService'

export default function SimulacaoPerfis() {
  const { profile } = useAuth()
  const { toast } = useToast()

  const [personas, setPersonas] = useState<PersonaSimulacao[]>([])
  const [comConta, setComConta] = useState<string[]>([])
  const [carregando, setCarregando] = useState(true)
  const [processando, setProcessando] = useState<string | null>(null)
  const [preparando, setPreparando] = useState(false)

  const ehAdmin = profile?.papel === 'admin'
  const emSimulacao = sessaoDeSimulacaoAtiva()

  const carregar = async () => {
    setCarregando(true)
    try {
      const r = await listarPersonas()
      setPersonas(r.personas)
      setComConta(r.comConta)
    } catch (e: any) {
      toast({
        title: 'Erro ao carregar perfis',
        description: e?.message || 'Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    if (ehAdmin) carregar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ehAdmin])

  const entrar = async (p: PersonaSimulacao) => {
    setProcessando(p.id)
    try {
      const r = await iniciarSimulacao(p.id)
      if (!r.ok) {
        toast({
          title: 'Não foi possível simular',
          description: r.erro,
          variant: 'destructive',
        })
      }
    } catch (e: any) {
      toast({
        title: 'Erro ao simular',
        description: e?.message,
        variant: 'destructive',
      })
    } finally {
      setProcessando(null)
    }
  }

  const preparar = async () => {
    setPreparando(true)
    try {
      await provisionarPersonas()
      toast({ title: 'Contas de simulação prontas' })
      carregar()
    } catch (e: any) {
      toast({
        title: 'Erro ao preparar contas',
        description: e?.message,
        variant: 'destructive',
      })
    } finally {
      setPreparando(false)
    }
  }

  if (!ehAdmin) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Acesso restrito
          </CardTitle>
          <CardDescription>
            Apenas o administrador pode acessar o Painel de Simulação de Perfis.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  const faltando = personas.filter((p) => !comConta.includes(p.perfil)).length

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LogIn className="h-5 w-5" />
            Simulação de Perfis
          </CardTitle>
          <CardDescription>
            Você sai do seu perfil de administrador e entra no perfil escolhido —{' '}
            <strong>com sessão real</strong>. O que aparecer na tela é exatamente o que aquele
            perfil vê, inclusive o escopo de dados que as regras de acesso liberam.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-start gap-2 rounded-md bg-blue-50 p-3 text-sm text-blue-900">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Nenhuma senha é usada ou guardada. A entrada é por um{' '}
              <strong>link de uso único</strong> gerado no servidor, e o retorno ao seu perfil usa a
              sessão que você já tem. As contas de simulação são <strong>somente leitura</strong>:
              qualquer tentativa de gravar é bloqueada pelo banco.
            </p>
          </div>

          {emSimulacao && (
            <div className="flex items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 p-3">
              <div className="text-sm text-amber-900">
                <strong>Você está simulando:</strong> {emSimulacao}
              </div>
              <Button size="sm" variant="outline" onClick={() => voltarParaAdmin()}>
                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                Voltar ao meu perfil
              </Button>
            </div>
          )}

          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={carregar} disabled={carregando}>
              <RefreshCw className={`mr-2 h-4 w-4 ${carregando ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
            {faltando > 0 && (
              <Button size="sm" onClick={preparar} disabled={preparando}>
                Preparar {faltando} conta(s)
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {carregando
          ? Array.from({ length: 6 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="space-y-3 pt-6">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-9 w-full" />
                </CardContent>
              </Card>
            ))
          : personas.map((p) => {
              const pronto = comConta.includes(p.perfil)
              return (
                <Card key={p.id} className="flex flex-col justify-between">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center justify-between gap-2 text-base">
                      <span>{p.rotulo}</span>
                      {!pronto && (
                        <Badge variant="secondary" className="shrink-0 text-[10px]">
                          sem conta
                        </Badge>
                      )}
                    </CardTitle>
                    {p.descricao && (
                      <CardDescription className="text-xs leading-snug">
                        {p.descricao}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    <Button
                      className="w-full"
                      size="sm"
                      disabled={processando === p.id}
                      onClick={() => entrar(p)}
                    >
                      <Eye className="mr-2 h-4 w-4" />
                      {processando === p.id ? 'Entrando…' : 'Ver como este perfil'}
                    </Button>
                  </CardContent>
                </Card>
              )
            })}
      </div>

      <p className="text-center text-xs text-muted-foreground">
        A pessoa simulada é somente leitura. Toda entrada fica registrada na auditoria (quem, qual
        perfil, quando e de qual IP).
      </p>
    </div>
  )
}
