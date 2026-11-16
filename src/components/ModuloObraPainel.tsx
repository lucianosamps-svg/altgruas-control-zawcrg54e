import React, { useEffect, useMemo, useState } from 'react'
import {
  CalendarClock,
  AlertTriangle,
  Check,
  Loader2,
  TrendingUp,
  Layers,
  Settings2,
  Info,
} from 'lucide-react'
import { supabase } from '@/lib/supabase/client'
import {
  calcularResumoObra,
  carregarAscensoesObra,
  salvarConfigObra,
  farolPrazo,
  fraseResumo,
  formatar,
  ROTULO_REGUA,
  DESCRICAO_REGUA,
  type AscensaoObra,
  type ConfigObra,
  type ReguaObra,
} from '@/services/moduloObraService'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'

interface ModuloObraPainelProps {
  obraId: string
  /** 'portal' = lado construtora (só leitura). 'interno' = AltGruas (pode configurar). */
  escopo?: 'interno' | 'portal'
  /** Colaboradores do lado cliente que podem configurar a obra (engenheiro, RT, mestre). */
  podeConfigurar?: boolean
}

const CORES_FAROL: Record<string, { bg: string; txt: string; borda: string }> = {
  ok: { bg: 'bg-emerald-50', txt: 'text-emerald-800', borda: 'border-emerald-200' },
  atencao: { bg: 'bg-amber-50', txt: 'text-amber-900', borda: 'border-amber-200' },
  critico: { bg: 'bg-rose-50', txt: 'text-rose-800', borda: 'border-rose-200' },
  indefinido: { bg: 'bg-slate-50', txt: 'text-slate-700', borda: 'border-slate-200' },
}

export function ModuloObraPainel({
  obraId,
  escopo = 'interno',
  podeConfigurar,
}: ModuloObraPainelProps) {
  const podeEditar = escopo === 'interno' || podeConfigurar === true

  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [editando, setEditando] = useState(false)
  const [config, setConfig] = useState<ConfigObra>({
    pavimentos: null,
    passoAscensao: 3,
    dataDesmontagem: null,
    kpiObra: 'laje',
  })
  const [ascensoes, setAscensoes] = useState<AscensaoObra[]>([])

  // form
  const [fPavimentos, setFPavimentos] = useState('')
  const [fPasso, setFPasso] = useState('3')
  const [fDesmontagem, setFDesmontagem] = useState('')
  const [fRegua, setFRegua] = useState<ReguaObra>('laje')

  async function carregar() {
    setCarregando(true)
    try {
      const client = supabase as any
      const { data, error } = await client
        .from('obras')
        .select('pavimentos, passo_ascensao, data_desmontagem, kpi_obra')
        .eq('id', obraId)
        .maybeSingle()

      if (error) {
        console.error('Erro ao carregar configuração da obra:', error.message)
      }

      const cfg: ConfigObra = {
        pavimentos: data?.pavimentos ?? null,
        passoAscensao: data?.passo_ascensao ?? 3,
        dataDesmontagem: data?.data_desmontagem ?? null,
        kpiObra: (data?.kpi_obra as ReguaObra) || 'laje',
      }
      setConfig(cfg)
      setFPavimentos(cfg.pavimentos != null ? String(cfg.pavimentos) : '')
      setFPasso(String(cfg.passoAscensao))
      setFDesmontagem(cfg.dataDesmontagem ?? '')
      setFRegua(cfg.kpiObra)

      const lista = await carregarAscensoesObra(obraId, cfg.passoAscensao)
      setAscensoes(lista)
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    if (obraId) carregar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [obraId])

  const resumo = useMemo(() => calcularResumoObra(config, ascensoes), [config, ascensoes])
  const farol = useMemo(() => farolPrazo(resumo), [resumo])
  const cor = CORES_FAROL[farol.nivel] ?? CORES_FAROL.indefinido

  async function handleSalvar() {
    const pav = fPavimentos.trim() ? parseInt(fPavimentos, 10) : null
    if (pav != null && (!Number.isFinite(pav) || pav <= 0)) {
      toast.error('Informe o número de pavimentos (maior que zero).')
      return
    }
    const passo = parseInt(fPasso, 10) || 3
    if (passo < 1 || passo > 10) {
      toast.error('O passo da ascensão deve estar entre 1 e 10 lajes.')
      return
    }

    setSalvando(true)
    const ok = await salvarConfigObra(obraId, {
      pavimentos: pav,
      passoAscensao: passo,
      dataDesmontagem: fDesmontagem || null,
      kpiObra: fRegua,
    })
    setSalvando(false)

    if (!ok) {
      toast.error('Não foi possível salvar a configuração da obra.')
      return
    }
    toast.success('Configuração da obra salva.')
    setEditando(false)
    carregar()
  }

  // ---------------------------------------------------------------- render

  if (carregando) {
    return (
      <div className="bg-white border border-slate-200/80 rounded-2xl p-8 flex items-center justify-center gap-2 text-xs text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin" /> Carregando o acompanhamento de prazo…
      </div>
    )
  }

  const haAscensao = resumo.ascensoesExecutadas > 0

  return (
    <div className="space-y-4">
      {/* CABEÇALHO + FAROL */}
      <div className={`rounded-2xl border p-5 ${cor.bg} ${cor.borda}`}>
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Acompanhamento de prazo
              </span>
              <span
                className={`text-[10px] font-black uppercase tracking-wide px-2 py-0.5 rounded-full border ${cor.borda} ${cor.txt} bg-white/70`}
              >
                {farol.rotulo}
              </span>
            </div>
            <p className={`text-sm font-semibold leading-snug ${cor.txt}`}>{fraseResumo(resumo)}</p>
            {resumo.regua && (
              <p className="text-[11px] text-slate-500">
                Régua desta obra: <strong>{ROTULO_REGUA[resumo.regua]}</strong> ·{' '}
                {DESCRICAO_REGUA[resumo.regua]}
              </p>
            )}
          </div>
          {podeEditar && (
            <Button
              onClick={() => setEditando((v) => !v)}
              variant="outline"
              size="sm"
              className="h-8 px-3 text-xs font-semibold shrink-0 bg-white"
            >
              <Settings2 className="w-3.5 h-3.5 mr-1.5" />
              {editando ? 'Fechar configuração' : 'Configurar obra'}
            </Button>
          )}
        </div>
      </div>

      {/* FORM DE CONFIGURAÇÃO */}
      {editando && podeEditar && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4">
          <div>
            <h4 className="text-sm font-bold text-slate-800">Como esta obra é medida</h4>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Estes quatro campos são tudo que o app precisa. Ninguém no canteiro digita nada: a
              posição da obra vem da ascensão da grua, que a AltGruas já registra.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-bold text-slate-700">
                Pavimentos (lajes) da torre
              </Label>
              <Input
                value={fPavimentos}
                onChange={(e) => setFPavimentos(e.target.value.replace(/\D/g, ''))}
                placeholder="Ex.: 14"
                inputMode="numeric"
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <Label className="text-xs font-bold text-slate-700">Passo da ascensão</Label>
              <Select value={fPasso} onValueChange={setFPasso}>
                <SelectTrigger className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="2">2 lajes por ascensão</SelectItem>
                  <SelectItem value="3">3 lajes por ascensão</SelectItem>
                  <SelectItem value="1">1 laje por ascensão</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs font-bold text-slate-700">
                Data da desmontagem da grua
              </Label>
              <Input
                type="date"
                value={fDesmontagem}
                onChange={(e) => setFDesmontagem(e.target.value)}
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <Label className="text-xs font-bold text-slate-700">Régua escolhida</Label>
              <Select value={fRegua} onValueChange={(v) => setFRegua(v as ReguaObra)}>
                <SelectTrigger className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="laje">Laje (estrutura)</SelectItem>
                  <SelectItem value="paletes">Paletes içados (fechamento)</SelectItem>
                  <SelectItem value="acabamento">Acabamento (ambiente/apto)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditando(false)}
              className="h-9 text-xs rounded-xl"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSalvar}
              disabled={salvando}
              size="sm"
              className="h-9 text-xs rounded-xl bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold px-4"
            >
              {salvando ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Salvando…
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 mr-1.5" /> Salvar
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-white border border-slate-200/80 shadow-sm">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1">
            <Layers className="w-3 h-3" /> Lajes vencidas
          </span>
          <div
            className={`text-2xl font-black mt-1 ${
              resumo.lajesVencidas > 0 ? 'text-rose-600' : 'text-slate-800'
            }`}
          >
            {resumo.lajesVencidas}
            <span className="text-sm font-bold text-slate-400"> / {resumo.lajesTotais ?? '—'}</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">
            {resumo.lajesTotais == null
              ? 'Informe os pavimentos'
              : 'Lajes que já passaram do prazo sem subir'}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200/80 shadow-sm">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> Desvio acumulado
          </span>
          <div
            className={`text-2xl font-black mt-1 ${
              resumo.desvioAcumuladoDias > 0 ? 'text-rose-600' : 'text-emerald-700'
            }`}
          >
            {resumo.desvioAcumuladoDias > 0 ? '+' : ''}
            {resumo.desvioAcumuladoDias}
            <span className="text-sm font-bold text-slate-400"> dias</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Somatório de planejado × executado</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200/80 shadow-sm">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1">
            <CalendarClock className="w-3 h-3" /> Projeção de término
          </span>
          <div className="text-xl font-black mt-1 text-[#0F4C5C]">
            {resumo.projecaoUltimaAscensao ? formatar(resumo.projecaoUltimaAscensao) : '—'}
          </div>
          <p className="text-[10px] text-slate-400 mt-1">
            {resumo.ritmoDiasPorAscensao != null
              ? `Ritmo de ${resumo.ritmoDiasPorAscensao.toFixed(1)} dias por ascensão`
              : 'Ritmo em coleta'}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200/80 shadow-sm">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" /> Até a desmontagem
          </span>
          <div
            className={`text-2xl font-black mt-1 ${
              resumo.diasParaDesmontagem == null
                ? 'text-slate-400'
                : resumo.diasParaDesmontagem < 0
                  ? 'text-rose-600'
                  : resumo.diasParaDesmontagem <= 30
                    ? 'text-amber-600'
                    : 'text-slate-800'
            }`}
          >
            {resumo.diasParaDesmontagem ?? '—'}
            {resumo.diasParaDesmontagem != null && (
              <span className="text-sm font-bold text-slate-400"> dias</span>
            )}
          </div>
          <p className="text-[10px] text-slate-400 mt-1">
            {resumo.dataDesmontagem
              ? `Contratada para ${formatar(resumo.dataDesmontagem)}`
              : 'Informe a data da desmontagem'}
          </p>
        </div>
      </div>

      {/* LINHA DO TEMPO DAS ASCENSÕES */}
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-[#0F4C5C]">Ascensões desta obra</h4>
            <p className="text-[11px] text-slate-500">
              {resumo.ascensoesExecutadas} executada{resumo.ascensoesExecutadas === 1 ? '' : 's'} de{' '}
              {resumo.ascensoesPrevistas} prevista{resumo.ascensoesPrevistas === 1 ? '' : 's'}
            </p>
          </div>
          <span className="text-[11px] font-semibold text-slate-500">
            Laje atual: {resumo.lajeAtual || 0}
            {resumo.lajesTotais ? ` de ${resumo.lajesTotais}` : ''}
          </span>
        </div>

        {ascensoes.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400 space-y-1">
            <p>Nenhuma ascensão agendada para esta obra.</p>
            <p className="text-[11px]">
              A medição começa quando a primeira ascensão for agendada na agenda de campo.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {ascensoes.map((a, idx) => {
              const executada = !!a.dataExecutada
              const atraso = a.desvioDias != null && a.desvioDias > 0
              return (
                <div
                  key={a.id}
                  className="px-5 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs"
                >
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black ${
                        executada
                          ? 'bg-emerald-100 text-emerald-800'
                          : atraso
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="font-semibold text-slate-700 w-16">Laje {a.lajeAlvo}</span>
                  </div>

                  <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1">
                    <span className="text-slate-500">
                      Agendada:{' '}
                      <strong className="text-slate-800">{formatar(a.dataAgendada)}</strong>
                    </span>
                    <span className="text-slate-500">
                      Executada:{' '}
                      <strong className={executada ? 'text-emerald-700' : 'text-slate-400'}>
                        {executada ? formatar(a.dataExecutada) : '—'}
                      </strong>
                    </span>
                    <span className="text-slate-500">
                      Desvio:{' '}
                      <strong
                        className={
                          a.desvioDias == null
                            ? 'text-slate-400'
                            : a.desvioDias > 0
                              ? 'text-rose-600'
                              : 'text-emerald-700'
                        }
                      >
                        {a.desvioDias == null
                          ? '—'
                          : `${a.desvioDias > 0 ? '+' : ''}${a.desvioDias} d`}
                      </strong>
                    </span>
                  </div>

                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0 ${
                      executada
                        ? 'bg-emerald-50 text-emerald-700'
                        : a.status === 'Cancelado'
                          ? 'bg-slate-100 text-slate-500'
                          : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {executada ? 'Executada' : a.status}
                  </span>
                </div>
              )
            })}
          </div>
        )}

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-start gap-2">
          <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
          <p className="text-[11px] text-slate-500 leading-relaxed">
            O planejado é a data agendada; o realizado é o check-in da equipe no canteiro. A obra
            não precisa apontar nada — o registro nasce do serviço da AltGruas.
            {!haAscensao && ' A projeção aparece a partir da primeira ascensão executada.'}
          </p>
        </div>
      </div>
    </div>
  )
}

export default ModuloObraPainel
