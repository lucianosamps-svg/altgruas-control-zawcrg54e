import React, { useState } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { PERFIS_SISTEMA, PerfilId } from '@/data/perfisPermissoesData'
import { Shield, RefreshCw, ChevronDown, Check, Eye } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'
import { ModalVerPerfilAtual } from '@/components/ModalVerPerfilAtual'

export function SeletorPerfilHeader() {
  const { perfilEfetivoId, perfilSimuladoAtivo, setPerfilSimulado, isAdmin } = useAuth()
  const perfilAtual = PERFIS_SISTEMA.find((p) => p.id === perfilEfetivoId) || PERFIS_SISTEMA[0]
  const [modalVerPerfilAberto, setModalVerPerfilAberto] = useState(false)

  const perfisAltgruas = PERFIS_SISTEMA.filter((p) => p.lado === 'altgruas')
  const perfisCliente = PERFIS_SISTEMA.filter((p) => p.lado === 'cliente')

  return (
    <div className="flex items-center gap-2">
      {/* Botão "Ver perfil atual" disponível para TODOS os 9 perfis (somente leitura)
          No mobile (abaixo de md), fica oculto para não colidir nem disputar espaço com o botão do hambúrguer.
          O acesso ao perfil no mobile continua 100% disponível no rodapé do drawer/menu lateral. */}
      <button
        type="button"
        onClick={() => setModalVerPerfilAberto(true)}
        className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all border border-slate-200 bg-white/90 text-[#004A99] hover:bg-[#004A99]/10 hover:border-[#004A99]/30 shadow-sm active:scale-95"
        title="Ver meu perfil atual (somente leitura: nome, perfil, empresa e acessos)"
      >
        <Eye className="w-3.5 h-3.5 text-[#F48024] shrink-0" />
        <span>Ver perfil atual</span>
      </button>

      {/* Seletor de Perfil no topo (Simulação de Login) EXCLUSIVO do Administrador */}
      {isAdmin && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all border shadow-sm ${
                perfilSimuladoAtivo
                  ? 'bg-amber-500/10 border-amber-500/40 text-amber-900 hover:bg-amber-500/20'
                  : 'bg-white/90 border-slate-200 text-slate-800 hover:bg-slate-100'
              }`}
              title="Seletor de Perfil (Simulação de Acessos v2 — Exclusivo Admin)"
            >
              <div
                className={`w-2 h-2 rounded-full ${
                  perfilAtual.lado === 'altgruas' ? 'bg-[#004A99]' : 'bg-[#F48024]'
                }`}
              />
              <div className="flex flex-col text-left leading-none">
                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-extrabold">
                  {perfilSimuladoAtivo ? 'Perfil Simulado' : 'Perfil Atual'}
                </span>
                <span className="text-xs font-black text-[#1A1A1A] truncate max-w-[110px] sm:max-w-[180px]">
                  {perfilAtual.nome}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0 ml-1" />
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-80 p-2 shadow-2xl border-slate-200">
            <div className="p-2 bg-slate-50 rounded-lg mb-2 border border-slate-200/80">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-black text-[#004A99]">
                  <Shield className="w-3.5 h-3.5" />
                  <span>SIMULAÇÃO DE LOGIN V2</span>
                </div>
                {perfilSimuladoAtivo && (
                  <button
                    type="button"
                    onClick={() => setPerfilSimulado(null)}
                    className="text-[10px] font-bold text-amber-700 hover:underline flex items-center gap-1"
                  >
                    <RefreshCw className="w-2.5 h-2.5" /> Redefinir
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                Altere o perfil ativo para testar menus, funções ocultas e escopos de dados em tempo
                real.
              </p>
            </div>

            <DropdownMenuLabel className="text-[10px] uppercase tracking-wider font-extrabold text-[#004A99] px-2 py-1">
              Lado AltGruas (3)
            </DropdownMenuLabel>
            {perfisAltgruas.map((perfil) => (
              <DropdownMenuItem
                key={perfil.id}
                onClick={() => setPerfilSimulado(perfil.id)}
                className={`flex items-start justify-between p-2 rounded-md cursor-pointer ${
                  perfilEfetivoId === perfil.id ? 'bg-[#004A99]/10 font-bold' : ''
                }`}
              >
                <div className="pr-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-[#1A1A1A]">{perfil.nome}</span>
                    <Badge
                      variant="outline"
                      className="text-[9px] px-1 py-0 h-4 border-[#004A99]/30 text-[#004A99]"
                    >
                      #{perfil.numero}
                    </Badge>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-snug mt-0.5 line-clamp-1">
                    {perfil.descricao}
                  </p>
                </div>
                {perfilEfetivoId === perfil.id && (
                  <Check className="w-4 h-4 text-[#004A99] shrink-0 mt-0.5" />
                )}
              </DropdownMenuItem>
            ))}

            <DropdownMenuSeparator className="my-1.5" />

            <DropdownMenuLabel className="text-[10px] uppercase tracking-wider font-extrabold text-[#F48024] px-2 py-1">
              Lado Cliente (6)
            </DropdownMenuLabel>
            {perfisCliente.map((perfil) => (
              <DropdownMenuItem
                key={perfil.id}
                onClick={() => setPerfilSimulado(perfil.id)}
                className={`flex items-start justify-between p-2 rounded-md cursor-pointer ${
                  perfilEfetivoId === perfil.id ? 'bg-[#F48024]/10 font-bold' : ''
                }`}
              >
                <div className="pr-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-[#1A1A1A]">{perfil.nome}</span>
                    <Badge
                      variant="outline"
                      className="text-[9px] px-1 py-0 h-4 border-[#F48024]/40 text-[#F48024]"
                    >
                      #{perfil.numero}
                    </Badge>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-snug mt-0.5 line-clamp-1">
                    {perfil.descricao}
                  </p>
                </div>
                {perfilEfetivoId === perfil.id && (
                  <Check className="w-4 h-4 text-[#F48024] shrink-0 mt-0.5" />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {/* Modal somente leitura do perfil atual */}
      <ModalVerPerfilAtual open={modalVerPerfilAberto} onOpenChange={setModalVerPerfilAberto} />
    </div>
  )
}
