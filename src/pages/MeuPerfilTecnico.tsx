import React, { useState, useEffect, useMemo } from 'react'
import {
  UserCheck,
  Award,
  Calendar,
  Phone,
  Mail,
  FileText,
  AlertTriangle,
  Download,
  Eye,
  CheckCircle2,
  Clock,
  Shield,
  Loader2,
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/use-auth'
import { TecnicoPerfil, TecnicoCertificado } from '@/types/documentosContratos'
import { CalendarioAgendaTecnico } from '@/components/CalendarioAgendaTecnico'
import {
  carregarTecnicosPerfis,
  registrarAuditoriaAcesso,
} from '@/services/documentosContratosService'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

export default function MeuPerfilTecnico() {
  const { user, profile, isAdmin } = useAuth()
  const [carregando, setCarregando] = useState(true)
  const [listaTecnicos, setListaTecnicos] = useState<TecnicoPerfil[]>([])
  const [selecionadoId, setSelecionadoId] = useState<string | null>(null)
  // Admin enxerga TODOS os técnicos cadastrados (seletor abaixo); técnico logado
  // vê o próprio perfil. Antes o fallback pegava só o 1º da lista, e o admin
  // via um único técnico.
  const tecnico = useMemo(
    () => listaTecnicos.find((t) => t.id === selecionadoId) || null,
    [listaTecnicos, selecionadoId],
  )

  useEffect(() => {
    async function carregar() {
      setCarregando(true)
      try {
        const todos = await carregarTecnicosPerfis()
        setListaTecnicos(todos)
        // Procura primeiro pelo user_id vinculado ou pelo email do profile
        let encontrado = todos.find((t) => t.userId && t.userId === user?.id)
        if (!encontrado && user?.email) {
          encontrado = todos.find(
            (t) => t.email && t.email.toLowerCase() === user.email?.toLowerCase(),
          )
        }
        // Se ainda não achou, pega o primeiro técnico para visualização pelo perfil técnico autenticado
        if (!encontrado && todos.length > 0) {
          encontrado = todos[0]
        }
        setSelecionadoId(encontrado?.id || todos[0]?.id || null)
      } catch (err) {
        console.error('Erro ao carregar perfil do técnico:', err)
      } finally {
        setCarregando(false)
      }
    }
    carregar()
  }, [user, profile])

  const handleBaixarCertificado = async (cert: TecnicoCertificado) => {
    if (!tecnico) return
    await registrarAuditoriaAcesso({
      usuarioId: user?.id,
      usuarioNome: profile?.nome || tecnico.nomeCompleto,
      usuarioEmail: user?.email || tecnico.email || '',
      usuarioPapel: profile?.papel || 'tecnico',
      construtoraId: null,
      construtoraNome: 'AltGruas Equipamentos',
      tipoDocumento: 'certificado_tecnico',
      documentoId: cert.id,
      documentoNome: `Certificado ${cert.curso} - ${tecnico.nomeCompleto}`,
      acao: 'baixou',
    })
    toast.success(`Download de "${cert.curso}" iniciado`)
    window.open(cert.arquivoUrl, '_blank')
  }

  if (carregando) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-[#004A99] mb-3" />
        <p className="text-xs font-bold">Carregando ficha do técnico...</p>
      </div>
    )
  }

  if (!tecnico) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
        <UserCheck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h3 className="font-bold text-slate-800 text-base">Perfil Técnico Não Vinculado</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
          Nenhum cadastro de profissional operacional foi vinculado ao seu usuário ainda. Solicite
          ao administrador da AltGruas a associação do seu cadastro.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in pb-12">
      {/* SELETOR: ADMIN VÊ TODOS OS TÉCNICOS CADASTRADOS */}
      {isAdmin && listaTecnicos.length > 0 && (
        <Card className="border border-slate-200/80 rounded-2xl bg-white p-4 space-y-3">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Técnicos cadastrados ({listaTecnicos.length}) — selecione para ver o perfil completo
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {listaTecnicos.map((t) => {
              const ativo = t.id === selecionadoId
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelecionadoId(t.id)}
                  className={cn(
                    'text-left p-2.5 rounded-xl border transition-colors',
                    ativo
                      ? 'border-[#004A99] bg-blue-50/60 ring-1 ring-[#004A99]/40'
                      : 'border-slate-200 bg-white hover:bg-slate-50',
                  )}
                >
                  <span className="block text-xs font-bold text-slate-800 truncate">
                    {t.nomeCompleto}
                  </span>
                  <span className="block text-[11px] text-slate-500 capitalize truncate">
                    {t.funcao}
                  </span>
                  {t.certificados?.length ? (
                    <span className="block text-[10px] text-slate-400">
                      {t.certificados.length} certificado(s)
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
        </Card>
      )}
      {/* HEADER DA VISÃO DO TÉCNICO */}
      <div className="bg-[#004A99] rounded-2xl p-6 text-white shadow-lg flex flex-col sm:flex-row items-center gap-6">
        <div className="w-24 h-24 rounded-2xl overflow-hidden bg-white/20 border-2 border-white/40 shrink-0">
          {tecnico.fotoUrl ? (
            <img
              src={tecnico.fotoUrl}
              alt={tecnico.nomeCompleto}
              className="w-full h-full object-cover"
            />
          ) : (
            <UserCheck className="w-12 h-12 text-white/70 m-6" />
          )}
        </div>

        <div className="text-center sm:text-left space-y-1.5 flex-1">
          <div className="flex items-center justify-center sm:justify-start gap-2">
            <Badge className="bg-[#F48024] text-white text-xs font-black uppercase">
              {tecnico.funcao}
            </Badge>
            <Badge
              className={`text-xs font-bold ${
                tecnico.status === 'ativo' ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            >
              {tecnico.status.replace('_', ' ').toUpperCase()}
            </Badge>
          </div>
          <h2 className="text-2xl font-black tracking-tight">{tecnico.nomeCompleto}</h2>
          <p className="text-xs md:text-sm text-white/80">
            {tecnico.experienciaTempo || 'Profissional AltGruas especializado'} · Controle de
            Validades e Treinamentos
          </p>
        </div>
      </div>
      {/* Alerta de Validade Normativa (Regra NeRo e Bloqueio de Escalação) */}
      <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-xl flex items-start gap-3 text-xs text-amber-900">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p>
            <strong>Regra NeRo e Validade Legal:</strong> O AltGruas Control apoia a rastreabilidade
            e a organização dos controles conforme NR-18 e NR-35. O app organiza e alerta os prazos
            de validade com antecedência, mas a validade legal reside na data impressa no documento
            físico/digital expedido pelos órgãos oficiais e clínicas ocupacionais.
          </p>
          <p className="text-[11px] text-amber-800">
            <strong>Regra de Escalação:</strong> Certificados obrigatórios vencidos (ex.: NR-18,
            NR-35, ASO, NR-11) bloqueiam preventivamente sua escalação para obras. Caso algum
            certificado esteja vencido ou próximo do vencimento, procure a administração da AltGruas
            para a renovação.
          </p>
        </div>
      </div>
      {/* DADOS CADASTRAIS & CURRÍCULO */}{' '}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border border-slate-200/80 rounded-2xl bg-white p-5 space-y-3">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Contato do Profissional
          </h4>
          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-2 text-slate-700">
              <Phone className="w-4 h-4 text-[#004A99]" />
              <span>{tecnico.telefone || 'Telefone não cadastrado'}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              <Mail className="w-4 h-4 text-[#004A99]" />
              <span className="truncate">{tecnico.email || 'E-mail não cadastrado'}</span>
            </div>
          </div>
        </Card>

        <Card className="md:col-span-2 border border-slate-200/80 rounded-2xl bg-white p-5 space-y-2">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Currículo Resumido & Experiência
          </h4>
          <p className="text-xs text-slate-700 leading-relaxed">
            {tecnico.curriculoResumido ||
              'Especialista em manutenção de equipamentos de elevação vertical, montagem de gruas torre e avaliações de segurança operacional conforme diretrizes NR-18 e NR-35.'}
          </p>
        </Card>
      </div>
      {/* AGENDA PESSOAL DO TÉCNICO (DIA / SEMANA / MÊS) */}
      {isAdmin ? <CalendarioAgendaTecnico /> : <CalendarioAgendaTecnico tecnicoId={tecnico.id} />}
      {/* CERTIFICADOS E TREINAMENTOS NR */}
      <Card className="border border-slate-200/80 rounded-2xl bg-white shadow-sm overflow-hidden">
        <CardHeader className="p-5 pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-black text-[#004A99] uppercase tracking-wide flex items-center gap-2">
              <Award className="w-4 h-4 text-[#F48024]" />
              {isAdmin
                ? `Certificados & Treinamentos — ${tecnico.nomeCompleto}`
                : 'Meus Certificados & Treinamentos'}{' '}
              ({tecnico.certificados?.length || 0})
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Apenas você e as construtoras vinculadas à sua obra têm acesso aos seus certificados
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="p-5 space-y-3">
          {!tecnico.certificados || tecnico.certificados.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-4 text-center">
              {isAdmin
                ? `Nenhum certificado registrado para ${tecnico.nomeCompleto.split(' ')[0]}.`
                : 'Nenhum certificado registrado no seu perfil.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {tecnico.certificados.map((cert) => {
                const hoje = new Date()
                hoje.setHours(0, 0, 0, 0)
                const vencido = cert.dataValidade && new Date(cert.dataValidade) < hoje
                const diasRestantes = cert.dataValidade
                  ? Math.ceil(
                      (new Date(cert.dataValidade).getTime() - hoje.getTime()) /
                        (1000 * 60 * 60 * 24),
                    )
                  : null

                return (
                  <div
                    key={cert.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between space-y-3 ${
                      vencido
                        ? 'border-rose-300 bg-rose-50/30'
                        : diasRestantes && diasRestantes <= 30
                          ? 'border-amber-300 bg-amber-50/30'
                          : 'border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1.5">
                        {cert.tipoNr ? (
                          <Badge className="bg-[#004A99] text-white text-[10px] font-bold">
                            {cert.tipoNr}
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px]">
                            Treinamento
                          </Badge>
                        )}

                        {vencido ? (
                          <Badge className="bg-rose-600 text-white text-[10px] font-black">
                            VENCIDO
                          </Badge>
                        ) : diasRestantes && diasRestantes <= 60 ? (
                          <Badge className="bg-amber-500 text-white text-[10px] font-bold">
                            Vence em {diasRestantes} dias
                          </Badge>
                        ) : (
                          <Badge className="bg-emerald-600 text-white text-[10px] font-bold">
                            Válido
                          </Badge>
                        )}
                      </div>

                      <h4 className="font-bold text-xs text-slate-900">{cert.curso}</h4>
                      {cert.instituicao && (
                        <p className="text-[11px] text-slate-500">{cert.instituicao}</p>
                      )}
                    </div>

                    <div className="p-2.5 rounded-lg bg-white border border-slate-100 text-[11px] space-y-1">
                      <div className="flex items-center justify-between text-slate-600">
                        <span>Emissão:</span>
                        <span className="font-bold text-slate-800">
                          {new Date(cert.dataEmissao).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className={vencido ? 'text-rose-700 font-bold' : 'text-slate-600'}>
                          Validade:
                        </span>
                        <span
                          className={`font-bold ${vencido ? 'text-rose-700' : 'text-slate-800'}`}
                        >
                          {cert.dataValidade
                            ? new Date(cert.dataValidade).toLocaleDateString('pt-BR')
                            : 'Sem expiração'}
                        </span>
                      </div>
                      {cert.cargaHoraria && (
                        <div className="flex items-center justify-between text-slate-500">
                          <span>Carga Horária:</span>
                          <span className="font-bold text-slate-800">{cert.cargaHoraria}</span>
                        </div>
                      )}
                    </div>

                    <Button
                      size="sm"
                      onClick={() => handleBaixarCertificado(cert)}
                      className="w-full h-8 text-xs font-bold bg-[#004A99] hover:bg-[#003875] text-white"
                    >
                      <Download className="w-3.5 h-3.5 mr-1.5" /> Baixar Certificado (PDF)
                    </Button>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
