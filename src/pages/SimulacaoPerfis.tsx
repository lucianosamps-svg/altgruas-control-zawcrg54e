import { useEffect, useState } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { useToast } from '@/hooks/use-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { AlertTriangle, LogIn, RefreshCw, ShieldCheck, Eye, ArrowLeft, X } from 'lucide-react'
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
  const [processando, setProcessando] = useState(false)
  const [preparando, setPreparando] = useState(false)
  const [alvo, setAlvo] = useState<PersonaSimulacao | null>(null)
  const [senhaAdmin, setSenhaAdmin] = useState('')
  const [erroSenha, setErroSenha] = useState<string | null>(null)

  const ehAdmin = profile?.papel === 'admin'
  const emSimulacao = sessaoDeSimulacaoAtiva()

  const carregar = async () => {
    setCarregando(true)
    try {
      const r = await listarPersonas()
      // Admin não aparece como perfil a simular: é o próprio perfil de quem simula.
      setPersonas(r.personas.filter((p) => p.perfil !== 'admin'))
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

  const cancelarSenha = () => {
    setAlvo(null)
    setSenhaAdmin('')
    setErroSenha(null)
  }

  const confirmarEntrada = async () => {
    if (!alvo) return
    if (!senhaAdmin) {
      setErroSenha('Digite a sua senha de administrador.')
      return
    }
    setProcessando(true)
    setErroSenha(null)
    try {
      const r = await iniciarSimulacao(alvo.id, senhaAdmin)
      if (!r.ok) {
        // Senha errada ou falha: a sessão de admin continua intacta.
        setErroSenha(r.erro ?? 'Não foi possível simular.')
        setSenhaAdmin('')
      } else {
        setSenhaAdmin('')
      }
    } catch (e: any) {
      setErroSenha(e?.message || 'Erro ao simular.')
    } finally {
      setProcessando(false)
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
            Função não disponível para este perfil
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
              Para entrar, confirme a <strong>sua senha de administrador</strong>. Ela é conferida
              no servidor antes de a sessão mudar e não fica guardada no navegador. Se a senha
              estiver errada, você continua logado como admin. As contas de simulação são{' '}
              <strong>somente leitura</strong>: qualquer tentativa de gravar é bloqueada pelo banco.
            </p>
          </div>

          {emSimulacao && (
            <div className="flex items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 p-3">
              <div className="text-sm text-amber-900">
                <strong>Você está simulando o perfil:</strong> {emSimulacao}
              </div>
              <Button size="sm" variant="outline" onClick={() => voltarParaAdmin()}>
                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                Voltar ao admin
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

      {alvo && (
        <Card className="border-primary/40">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between gap-2 text-base">
              <span>Simular: {alvo.rotulo}</span>
              <Button variant="ghost" size="icon" onClick={cancelarSenha} aria-label="Cancelar">
                <X className="h-4 w-4" />
              </Button>
            </CardTitle>
            <CardDescription className="text-xs">
              Confirme sua senha de administrador para sair do seu perfil e entrar neste.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="senha-admin-simulacao">Senha do administrador</Label>
              <Input
                id="senha-admin-simulacao"
                type="password"
                autoComplete="current-password"
                value={senhaAdmin}
                onChange={(e) => setSenhaAdmin(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') confirmarEntrada()
                }}
                disabled={processando}
              />
              {erroSenha && <p className="text-sm text-destructive">{erroSenha}</p>}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={cancelarSenha} disabled={processando}>
                Cancelar
              </Button>
              <Button size="sm" onClick={confirmarEntrada} disabled={processando}>
                <Eye className="mr-2 h-4 w-4" />
                {processando ? 'Entrando…' : 'Entrar como este perfil'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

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
                      disabled={processando || !pronto}
                      onClick={() => {
                        setAlvo(p)
                        setSenhaAdmin('')
                        setErroSenha(null)
                      }}
                    >
                      <Eye className="mr-2 h-4 w-4" />
                      Ver como este perfil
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
