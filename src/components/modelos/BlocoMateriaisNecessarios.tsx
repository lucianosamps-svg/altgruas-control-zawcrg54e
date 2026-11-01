import React, { useState } from 'react'
import {
  ModeloEquipamento,
  ModeloFerramentaItem,
  ModeloEpiItem,
  CienciaMateriaisCheckin,
} from '@/types/modeloEquipamento'
import { Button } from '@/components/ui/button'
import {
  Wrench,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  PackageCheck,
  MapPin,
  Clock,
  UserCheck,
  Layers,
} from 'lucide-react'
import { toast } from 'sonner'

interface BlocoMateriaisNecessariosProps {
  modelo: ModeloEquipamento | null
  perfilUsuario: string
  tecnicoNome?: string
  tecnicoId?: string
  onRegistrarCiencia?: (ciencia: CienciaMateriaisCheckin) => void
}

export function BlocoMateriaisNecessarios({
  modelo,
  perfilUsuario,
  tecnicoNome = 'Técnico AltGruas',
  tecnicoId,
  onRegistrarCiencia,
}: BlocoMateriaisNecessariosProps) {
  // Matriz de visibilidade fechada:
  // - Administrador, Técnico manutenção, Técnico diagnóstico: veem ambas as abas (Ferramentas e EPIs)
  // - Engenheiro, Técnico de segurança, Mestre de obra: veem APENAS a lista de EPIs (sem ferramentas e sem ranking)
  // - Demais perfis (representante, operador, sinaleiro): não veem nada do bloco
  const papel = (perfilUsuario || '').toLowerCase()

  const isEquipeAltGruas =
    papel === 'admin' ||
    papel === 'tecnico_manutencao' ||
    papel === 'tecnico_diagnostico' ||
    papel === 'tecnico'

  const isClienteAutorizadoEpi =
    papel === 'engenheiro' ||
    papel === 'tecnico_seguranca' ||
    papel === 'sst' ||
    papel === 'mestre_obra'

  // Aba padrão: se for equipe AltGruas começa em 'ferramentas', se for cliente começa em 'epis'
  // Hooks devem ser chamados incondicionalmente no topo do componente antes de qualquer retorno antecipado
  const [aba, setAba] = useState<'ferramentas' | 'epis'>(isEquipeAltGruas ? 'ferramentas' : 'epis')
  const [cienciaConfirmada, setCienciaConfirmada] = useState(false)
  const [registrandoCiencia, setRegistrandoCiencia] = useState(false)
  const [registroCienciaInfo, setRegistroCienciaInfo] = useState<CienciaMateriaisCheckin | null>(
    null,
  )

  if (!isEquipeAltGruas && !isClienteAutorizadoEpi) {
    return null
  }

  const ferramentas: ModeloFerramentaItem[] = modelo?.ferramentas || []
  const epis: ModeloEpiItem[] = modelo?.epis || []

  // Itens com aviso: item obrigatório com saldo abaixo do mínimo
  // REQUISITO: "item obrigatório com saldo abaixo do mínimo aparece destacado com o aviso
  // 'Abaixo do mínimo — confirmar disponibilidade' — AVISO, NÃO BLOQUEIO."
  const ferramentasAbaixoMinimo = ferramentas.filter(
    (f) =>
      f.obrigatoria &&
      f.saldoDisponivel !== undefined &&
      f.saldoMinimo !== undefined &&
      f.saldoDisponivel < f.saldoMinimo,
  )

  const episAbaixoMinimo = epis.filter(
    (e) =>
      e.obrigatorio &&
      e.saldoDisponivel !== undefined &&
      e.saldoMinimo !== undefined &&
      e.saldoDisponivel < e.saldoMinimo,
  )

  const totalAvisos = ferramentasAbaixoMinimo.length + episAbaixoMinimo.length

  const handleConfirmarCienciaCheckin = () => {
    setRegistrandoCiencia(true)

    // Capturar GPS se disponível no navegador
    const registrar = (lat?: number, lng?: number) => {
      const now = new Date()
      const nomesAvisados = [
        ...ferramentasAbaixoMinimo.map((f) => `Ferramenta: ${f.nomeFerramenta}`),
        ...episAbaixoMinimo.map((e) => `EPI: ${e.nomeEpi}`),
      ]

      const cienciaData: CienciaMateriaisCheckin = {
        registradoEm: now.toISOString(),
        hora: now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        tecnicoNome,
        tecnicoId,
        latitude: lat,
        longitude: lng,
        totalFerramentas: ferramentas.length,
        totalEpis: epis.length,
        itensAbaixoDoMinimoAvisados: nomesAvisados,
        confirmadoPeloTecnico: true,
      }

      setRegistroCienciaInfo(cienciaData)
      setCienciaConfirmada(true)
      setRegistrandoCiencia(false)

      if (onRegistrarCiencia) {
        onRegistrarCiencia(cienciaData)
      }

      toast.success('Ciência dos materiais e EPIs registrada no check-in técnico com sucesso!', {
        description: `Horário ${cienciaData.hora} · Registrado por ${tecnicoNome}.`,
      })
    }

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => registrar(pos.coords.latitude, pos.coords.longitude),
        () => registrar(),
        { timeout: 5000 },
      )
    } else {
      registrar()
    }
  }

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-4">
      {/* TÍTULO E CABEÇALHO DO BLOCO */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#004A99] flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
              Materiais Necessários
              {modelo && (
                <span className="text-[11px] font-normal text-slate-500 normal-case">
                  (Família: {modelo.fabricante} {modelo.modeloComercial})
                </span>
              )}
            </h3>
            <p className="text-[11px] text-slate-500">
              {isEquipeAltGruas
                ? 'Lista padronizada de ferramentas e EPIs para intervenções e check-in técnico.'
                : 'Lista de Equipamentos de Proteção Individual (EPIs) exigidos para este modelo.'}
            </p>
          </div>
        </div>

        {/* CONTROLE DE ABAS */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl self-start sm:self-auto text-xs font-bold">
          {isEquipeAltGruas && (
            <button
              type="button"
              onClick={() => setAba('ferramentas')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                aba === 'ferramentas'
                  ? 'bg-white text-[#004A99] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              Ferramentas ({ferramentas.length})
            </button>
          )}

          <button
            type="button"
            onClick={() => setAba('epis')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              aba === 'epis'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            EPIs ({epis.length})
          </button>
        </div>
      </div>

      {/* BANNER DE AVISO DE SALDO ABAIXO DO MÍNIMO (AVISO, NÃO BLOQUEIO) */}
      {totalAvisos > 0 && (
        <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl flex items-start gap-2.5 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-bold block">
              Aviso de Inventário: {totalAvisos} item(ns) obrigatório(s) abaixo do estoque mínimo.
            </span>
            <span>
              Verifique fisicamente a disponibilidade dos materiais antes de iniciar a operação. O
              check-in pode ser concluído normalmente mediante confirmação técnica de ciência.
            </span>
          </div>
        </div>
      )}

      {/* ABA DE FERRAMENTAS (Restrita à equipe AltGruas) */}
      {aba === 'ferramentas' && isEquipeAltGruas && (
        <div className="space-y-2">
          {ferramentas.length === 0 ? (
            <div className="p-6 text-center text-slate-400 text-xs border border-dashed border-slate-200 rounded-xl">
              Nenhuma ferramenta cadastrada para o modelo deste equipamento.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden max-h-[320px] overflow-y-auto">
              {ferramentas.map((f, idx) => {
                const temSaldoInfo = f.saldoDisponivel !== undefined
                const saldoAbaixo =
                  f.obrigatoria &&
                  temSaldoInfo &&
                  f.saldoMinimo !== undefined &&
                  f.saldoDisponivel < f.saldoMinimo

                return (
                  <div
                    key={f.id || idx}
                    className={`p-3 flex items-center justify-between text-xs hover:bg-slate-50/70 transition-colors ${
                      saldoAbaixo ? 'bg-amber-50/40' : ''
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                          f.obrigatoria
                            ? 'bg-blue-100 text-[#004A99]'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        <Wrench className="w-3.5 h-3.5" />
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{f.nomeFerramenta}</span>
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                              f.obrigatoria
                                ? 'bg-blue-50 text-[#004A99] border border-blue-200'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {f.obrigatoria ? 'Obrigatória' : 'Opcional'}
                          </span>
                        </div>

                        {f.finalidade && (
                          <p className="text-[11px] text-slate-500 mt-0.5">{f.finalidade}</p>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-bold text-slate-800">
                        {f.quantidade} {f.unidade}
                      </div>

                      {temSaldoInfo && (
                        <div className="text-[11px] mt-0.5">
                          {saldoAbaixo ? (
                            <span className="inline-flex items-center gap-1 font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded border border-amber-300">
                              <AlertTriangle className="w-3 h-3 text-amber-600" />
                              Abaixo do mínimo — confirmar disponibilidade (Saldo:{' '}
                              {f.saldoDisponivel})
                            </span>
                          ) : (
                            <span className="text-slate-500">
                              Saldo disponível: {f.saldoDisponivel} {f.unidade}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ABA DE EPIS (Visível a AltGruas + Engenheiro, SST e Mestre de Obra) */}
      {aba === 'epis' && (
        <div className="space-y-2">
          {epis.length === 0 ? (
            <div className="p-6 text-center text-slate-400 text-xs border border-dashed border-slate-200 rounded-xl">
              Nenhum EPI cadastrado para o modelo deste equipamento.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden max-h-[320px] overflow-y-auto">
              {epis.map((e, idx) => {
                const temSaldoInfo = e.saldoDisponivel !== undefined
                const saldoAbaixo =
                  e.obrigatorio &&
                  temSaldoInfo &&
                  e.saldoMinimo !== undefined &&
                  e.saldoDisponivel < e.saldoMinimo

                return (
                  <div
                    key={e.id || idx}
                    className={`p-3 flex items-center justify-between text-xs hover:bg-slate-50/70 transition-colors ${
                      saldoAbaixo ? 'bg-amber-50/40' : ''
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                          e.obrigatorio
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{e.nomeEpi}</span>
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                              e.obrigatorio
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {e.obrigatorio ? 'Obrigatório' : 'Recomendado'}
                          </span>
                          {e.ca && (
                            <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded">
                              CA {e.ca}
                            </span>
                          )}
                        </div>

                        {e.observacao && (
                          <p className="text-[11px] text-slate-500 mt-0.5">{e.observacao}</p>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-bold text-slate-800">{e.quantidade} un.</div>

                      {temSaldoInfo && isEquipeAltGruas && (
                        <div className="text-[11px] mt-0.5">
                          {saldoAbaixo ? (
                            <span className="inline-flex items-center gap-1 font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded border border-amber-300">
                              <AlertTriangle className="w-3 h-3 text-amber-600" />
                              Abaixo do mínimo — confirmar disponibilidade (Saldo:{' '}
                              {e.saldoDisponivel})
                            </span>
                          ) : (
                            <span className="text-slate-500">
                              Saldo almoxarifado: {e.saldoDisponivel} un.
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* CHECK-IN E CIÊNCIA DOS MATERIAIS PELO TÉCNICO ALTGRUAS */}
      {isEquipeAltGruas && (
        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-50/80 p-3.5 rounded-xl">
          <div className="text-xs">
            {cienciaConfirmada && registroCienciaInfo ? (
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 font-bold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  Ciência das listas registrada no check-in
                </div>
                <p className="text-[11px] text-slate-500 flex items-center gap-2">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {registroCienciaInfo.hora}
                  </span>
                  <span className="flex items-center gap-1">
                    <UserCheck className="w-3 h-3" /> {registroCienciaInfo.tecnicoNome}
                  </span>
                  {registroCienciaInfo.latitude && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> GPS registrado
                    </span>
                  )}
                </p>
              </div>
            ) : (
              <div className="space-y-0.5">
                <span className="font-bold text-slate-800 block">
                  Confirmação de Ciência Técnica
                </span>
                <span className="text-[11px] text-slate-500">
                  O check-in registra a conferência dos materiais da família técnica com hora e
                  técnico responsável.
                </span>
              </div>
            )}
          </div>

          {!cienciaConfirmada && (
            <Button
              type="button"
              disabled={registrandoCiencia}
              onClick={handleConfirmarCienciaCheckin}
              size="sm"
              className="bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs h-9 px-4 rounded-xl shadow-xs gap-1.5 self-start sm:self-auto shrink-0"
            >
              <PackageCheck className="w-4 h-4" />
              {registrandoCiencia ? 'Registrando...' : 'Registrar Ciência dos Materiais'}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
