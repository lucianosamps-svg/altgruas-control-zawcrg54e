import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  carregarClientesComBrand,
  salvarBrandPortal,
  type BrandPortal,
} from '@/services/whitelabelService'
import { Palette, Save } from 'lucide-react'

const TIPO_LABEL: Record<string, string> = {
  construtora: 'Construtora',
  locadora: 'Locadora',
  prestadora_servico: 'Prestadora',
}

export default function WhitelabelConfig() {
  const [marcas, setMarcas] = useState<BrandPortal[]>([])
  const [carregando, setCarregando] = useState(true)
  const [clienteId, setClienteId] = useState('')
  const [nome, setNome] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [cor, setCor] = useState('#0F4C5C')
  const [salvando, setSalvando] = useState(false)

  const carregar = async () => {
    setCarregando(true)
    setMarcas(await carregarClientesComBrand())
    setCarregando(false)
  }

  useEffect(() => {
    carregar()
  }, [])

  const selecionar = (id: string) => {
    setClienteId(id)
    const m = marcas.find((x) => x.clienteId === id)
    setNome(m?.nome || '')
    setLogoUrl(m?.logoUrl || '')
    setCor(m?.cor || '#0F4C5C')
  }

  const salvar = async () => {
    if (!clienteId) {
      toast.error('Selecione um cliente.')
      return
    }
    setSalvando(true)
    try {
      await salvarBrandPortal(clienteId, { nome, logoUrl, cor })
      toast.success('Marca do portal salva — o portal deste cliente já exibe a marca dele.')
      await carregar()
      selecionar(clienteId)
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar marca.')
    } finally {
      setSalvando(false)
    }
  }

  const selecionada = marcas.find((x) => x.clienteId === clienteId)

  return (
    <div className="min-h-screen bg-[#F5F7FA] p-4 md:p-6">
      <div className="mx-auto max-w-4xl space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F4C5C]">Marca no Portal</h1>
          <p className="text-sm text-slate-500">
            White-label: o portal do cliente exibe a marca DELE (nome, logo e cor). Vazio = portal
            neutro. A marca AltGruas nunca aparece no portal.
          </p>
        </div>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-[#0F4C5C] flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#FF8C42]" /> Configurar marca
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label>Cliente (locadora ou construtora)</Label>
              <Select value={clienteId} onValueChange={selecionar}>
                <SelectTrigger>
                  <SelectValue placeholder={carregando ? 'Carregando...' : 'Selecione o cliente'} />
                </SelectTrigger>
                <SelectContent>
                  {marcas.map((m) => (
                    <SelectItem key={m.clienteId} value={m.clienteId}>
                      {m.clienteNome} · {TIPO_LABEL[m.tipo || ''] || m.tipo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Nome exibido no portal</Label>
              <Input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: ServSolo Locações"
              />
            </div>
            <div className="space-y-1">
              <Label>URL da logo (https, PNG transparente recomendado)</Label>
              <Input
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://.../logo.png"
              />
            </div>
            <div className="space-y-1">
              <Label>Cor primária</Label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={cor}
                  onChange={(e) => setCor(e.target.value)}
                  className="h-10 w-14 rounded border cursor-pointer bg-white"
                />
                <Input value={cor} onChange={(e) => setCor(e.target.value)} className="w-32" />
              </div>
            </div>

            {/* Pré-visualização */}
            <div className="pt-2">
              <Label className="text-xs text-slate-400">
                Pré-visualização do cabeçalho do portal
              </Label>
              <div
                className="mt-2 rounded-xl p-4 flex items-center gap-3"
                style={{ background: cor }}
              >
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt={nome || 'logo'}
                    className="h-10 w-auto max-w-[180px] object-contain rounded bg-white/90 p-1"
                    onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
                  />
                ) : null}
                <div>
                  <div className="text-white font-bold text-lg">{nome || 'Nome do cliente'}</div>
                  <div className="text-white/80 text-xs">
                    Gestão de frota e locações · portal do cliente
                  </div>
                </div>
              </div>
            </div>

            <Button
              className="bg-[#FF8C42] hover:bg-[#e67d36] text-white"
              onClick={salvar}
              disabled={salvando || !clienteId}
            >
              <Save className="w-4 h-4 mr-2" /> {salvando ? 'Salvando...' : 'Salvar marca'}
            </Button>
          </CardContent>
        </Card>

        {/* Situação atual */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-[#0F4C5C]">Clientes configurados</CardTitle>
          </CardHeader>
          <CardContent>
            {marcas.filter((m) => m.nome).length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                Nenhum cliente com marca configurada — todos os portais estão neutros (padrão).
              </p>
            ) : (
              <div className="space-y-2">
                {marcas
                  .filter((m) => m.nome)
                  .map((m) => (
                    <div
                      key={m.clienteId}
                      className="flex items-center justify-between gap-3 py-2 border-b last:border-0"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-4 h-4 rounded-full shrink-0"
                          style={{ background: m.cor || '#94a3b8' }}
                        />
                        <div className="min-w-0">
                          <div className="font-medium text-[#0F4C5C] truncate">{m.nome}</div>
                          <div className="text-xs text-slate-400 truncate">{m.clienteNome}</div>
                        </div>
                      </div>
                      {m.logoUrl ? (
                        <Badge variant="outline">com logo</Badge>
                      ) : (
                        <Badge variant="outline">sem logo</Badge>
                      )}
                    </div>
                  ))}
              </div>
            )}
            {selecionada && !selecionada.nome && (
              <p className="text-xs text-slate-400 mt-2">
                {selecionada.clienteNome} está sem marca — portal neutro até salvar.
              </p>
            )}
          </CardContent>
        </Card>

        <p className="text-xs text-slate-400 pb-4">
          O Control Frota oferece apoio à rastreabilidade e à organização de controles conforme as
          diretrizes NR-18 e NR-35. Não emite conformidade nem aprova operações: a liberação do
          equipamento depende de avaliação e responsabilidade de profissional legalmente habilitado.
        </p>
      </div>
    </div>
  )
}
