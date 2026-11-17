import { useEffect, useState } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { useToast } from '@/hooks/use-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { AlertTriangle, LogIn, KeyRound, RefreshCw, Info } from 'lucide-react'
import {
  PAPEIS_SIMULAVEIS,
  ROTULO_PAPEL_SIMULACAO,
  emailSimulacaoDoPapel,
  listarContasSimulacao,
  criarContaSimulacao,
  iniciarSimulacao,
  PapelSimulavel,
  ContaSimulacaoInfo,
} from '@/services/simulacaoPerfisService'

export default function SimulacaoPerfis() {
  const { profile } = useAuth()
  const { toast } = useToast()

  const [contas, setContas] = useState<ContaSimulacaoInfo[]>([])
  const [carregando, setCarregando] = useState(true)
  const [papelDialogo, setPapelDialogo] = useState<PapelSimulavel | null>(null)
  const [senhaSimulacao, setSenhaSimulacao] = useState('')
  const [senhaAdmin, setSenhaAdmin] = useState('')
  const [processando, setProcessando] = useState(false)

  const ehAdmin = profile?.papel === 'admin'

  const recarregar = async () => {
    setCarregando(true)
    try {
      const lista = await listarContasSimulacao()
      setContas(lista)
    } catch (e: any) {
      toast({
        title: 'Erro ao carregar contas de simulação',
        description: e?.message || 'Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    if (ehAdmin) recarregar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ehAdmin])

  const contaDoPapel = (papel: PapelSimulavel) => contas.find((c) => c.papel_simulado === papel)

  const abrirDialogo = (papel: PapelSimulavel, jaTemConta: boolean) => {
    setPapelDialogo(papel)
    setSenhaSimulacao('')
    setSenhaAdmin('')
    if (jaTemConta) {
      toast({
        title: 'Conta já criada',
        description:
          'Esta conta de simulação já existe. Se esqueceu a senha, redefina-a aqui mesmo para um novo valor.',
      })
    }
  }

  const confirmarSimulacao = async () => {
    if (!papelDialogo) return
    if (senhaSimulacao.length < 8) {
      toast({
        title: 'Senha curta demais',
        description: 'A senha de simulação deve ter no mínimo 8 caracteres.',
        variant: 'destructive',
      })
      return
    }
    if (!senhaAdmin) {
      toast({
        title: 'Confirme sua senha de admin',
        description: 'Ela é necessária para você poder voltar ao seu perfil depois.',
        variant: 'destructive',
      })
      return
    }
    setProcessando(true)
    try {
      // Cria/atualiza a conta do papel e define a senha escolhida
      await criarContaSimulacao(papelDialogo, senhaSimulacao)
      // Troca de sessão: sai do admin, entra na conta do papel
      const resultado = await iniciarSimulacao(papelDialogo, senhaSimulacao, senhaAdmin)
      if (!resultado.ok) {
        toast({
          title: 'Não foi possível iniciar a simulação',
          description: resultado.erro,
          variant: 'destructive',
        })
        setProcessando(false)
        return
      }
      // sucesso: a página será recarregada pelo serviço
    } catch (e: any) {
      toast({
        title: 'Erro ao preparar simulação',
        description: e?.message || 'Tente novamente.',
        variant: 'destructive',
      })
      setProcessando(false)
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

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LogIn className="h-5 w-5" />
            Painel de Simulação de Perfis
          </CardTitle>
          <CardDescription>
            Estas contas existem <strong>somente</strong> para você, administrador, avaliar o que
            cada perfil vê e acessa no app. Ao simular, você sai da sua conta e entra de forma
            automática na conta do perfil escolhido. Nenhum dado aqui substitui as regras de acesso
            reais de cada perfil — o que você vê é exatamente o que o perfil real vê.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-2 rounded-md bg-blue-50 p-3 text-sm text-blue-800">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Antes de simular, confirme sua senha de administrador: ela é usada apenas em memória
              desta aba para permitir o retorno automático ao seu perfil. Nenhuma senha é gravada em
              texto no banco nem no armazenamento local.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={recarregar} disabled={carregando}>
            <RefreshCw className={`mr-2 h-4 w-4 ${carregando ? 'animate-spin' : ''}`} />
            Atualizar lista
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
          : PAPEIS_SIMULAVEIS.map((papel) => {
              const conta = contaDoPapel(papel)
              const temConta = !!conta
              return (
                <Card key={papel} className="flex flex-col justify-between">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">{ROTULO_PAPEL_SIMULACAO[papel]}</CardTitle>
                    <CardDescription className="break-all text-xs">
                      {emailSimulacaoDoPapel(papel)}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Badge variant={temConta ? 'default' : 'secondary'}>
                      {temConta ? 'Conta de simulação criada' : 'Conta ainda não criada'}
                    </Badge>
                    <Button
                      className="w-full"
                      size="sm"
                      onClick={() => abrirDialogo(papel, temConta)}
                    >
                      <KeyRound className="mr-2 h-4 w-4" />
                      {temConta ? 'Definir nova senha e simular' : 'Criar conta e simular'}
                    </Button>
                  </CardContent>
                </Card>
              )
            })}
      </div>

      <Dialog open={!!papelDialogo} onOpenChange={(aberto) => !aberto && setPapelDialogo(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {papelDialogo ? ROTULO_PAPEL_SIMULACAO[papelDialogo] : 'Simular perfil'}
            </DialogTitle>
            <DialogDescription>
              Defina (ou troque) a senha da conta de simulação{' '}
              <strong>{papelDialogo ? emailSimulacaoDoPapel(papelDialogo) : ''}</strong> e confirme
              a sua senha de administrador para poder voltar depois. Só você, admin, acessa este
              painel.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="senha-simulacao">Senha da conta de simulação</Label>
              <Input
                id="senha-simulacao"
                type="password"
                value={senhaSimulacao}
                onChange={(e) => setSenhaSimulacao(e.target.value)}
                placeholder="Mínimo 8 caracteres"
                autoComplete="new-password"
              />
            </div>
            <Separator />
            <div className="space-y-2">
              <Label htmlFor="senha-admin">Sua senha de administrador (para voltar)</Label>
              <Input
                id="senha-admin"
                type="password"
                value={senhaAdmin}
                onChange={(e) => setSenhaAdmin(e.target.value)}
                placeholder="Confirme para permitir o retorno automático"
                autoComplete="current-password"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPapelDialogo(null)} disabled={processando}>
              Cancelar
            </Button>
            <Button onClick={confirmarSimulacao} disabled={processando}>
              {processando ? 'Entrando...' : 'Salvar senha e simular'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
