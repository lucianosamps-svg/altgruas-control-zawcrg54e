import React, { useState } from 'react'
import {
  UserPlus,
  Building2,
  Truck,
  HardHat,
  Wrench,
  Building,
  Plus,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Users,
  Layers,
  Sparkles,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/hooks/use-auth'
import { useApp } from '@/context/AppContext'
import { ModalNovoUsuario } from '@/components/ModalNovoUsuario'
import { ModalNovoClienteEmpresa } from '@/components/ModalNovoClienteEmpresa'
import { ModalNovoEquipamentoRapido } from '@/components/ModalNovoEquipamentoRapido'
import { ModalNovaObraRapida } from '@/components/ModalNovaObraRapida'
import { TipoCliente } from '@/types/prontuario'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { Link } from 'react-router-dom'

export default function CentralCadastros() {
  const { isAdmin, isGestor } = useAuth()
  const { equipamentos, obras, construtoras } = useApp()

  // Estados dos modais
  const [modalUsuarioAberto, setModalUsuarioAberto] = useState(false)
  const [modalEmpresaAberto, setModalEmpresaAberto] = useState(false)
  const [tipoEmpresaModal, setTipoEmpresaModal] = useState<TipoCliente>('construtora')
  const [modalEquipamentoAberto, setModalEquipamentoAberto] = useState(false)
  const [modalObraAberto, setModalObraAberto] = useState(false)

  // Abrir modal de empresa com o tipo específico
  const abrirCadastroEmpresa = (tipo: TipoCliente) => {
    setTipoEmpresaModal(tipo)
    setModalEmpresaAberto(true)
  }

  return (
    <div className="space-y-8 animate-fade-in pb-8">
      {/* CABEÇALHO */}
      <div className="bg-gradient-to-r from-[#002B49] via-[#003875] to-[#004A99] p-6 sm:p-8 rounded-3xl text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-80 h-80 bg-[#F48024]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-2">
          <div className="flex items-center gap-2">
            <Badge className="bg-[#F48024] text-white hover:bg-[#F48024] border-none font-bold text-xs uppercase tracking-wider px-2.5 py-0.5">
              Hub Central
            </Badge>
            <span className="text-xs text-white/80">Administração & Governança</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Central de Cadastros
          </h1>
          <p className="text-xs sm:text-sm text-white/80 max-w-2xl leading-relaxed">
            Cadastre tudo num lugar só: crie novos usuários, registre construtoras, locadoras,
            prestadoras de serviço, equipamentos da frota e canteiros de obra com validação
            completa.
          </p>
        </div>
      </div>

      {/* GRADE DE CARDS DOS CADASTROS PRINCIPAIS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* 1. CADASTRO DE USUÁRIO */}
        <Card className="rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-[#004A99]/50 transition-all flex flex-col justify-between">
          <CardHeader className="p-6 pb-4">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#004A99] flex items-center justify-center font-bold shadow-sm">
                <UserPlus className="w-6 h-6 stroke-[2.2]" />
              </div>
              <Badge
                variant="outline"
                className="text-[10px] font-bold text-slate-500 uppercase tracking-wider"
              >
                Acessos & Perfis
              </Badge>
            </div>
            <CardTitle className="text-base sm:text-lg font-black text-slate-900 mt-4">
              Cadastrar Usuário
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 leading-relaxed">
              Crie contas com senha provisória ou envie link de ativação para administradores,
              engenheiros, técnicos ou operadores.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 pt-0 space-y-3">
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <Button
                onClick={() => setModalUsuarioAberto(true)}
                className="w-full bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs h-10 rounded-xl gap-2 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Novo Usuário</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 2. CADASTRO DE CONSTRUTORA */}
        <Card className="rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-[#004A99]/50 transition-all flex flex-col justify-between">
          <CardHeader className="p-6 pb-4">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-[#004A99]/10 text-[#004A99] flex items-center justify-center font-bold shadow-sm">
                <Building2 className="w-6 h-6 stroke-[2.2]" />
              </div>
              <Badge className="bg-[#004A99] text-white border-none text-[10px] font-bold uppercase tracking-wider">
                Cliente
              </Badge>
            </div>
            <CardTitle className="text-base sm:text-lg font-black text-slate-900 mt-4">
              Cadastrar Construtora
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 leading-relaxed">
              Empresa titular de canteiros de obra. Permite vincular obras, receber relatórios
              técnicos e liberar o portal da construtora.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 pt-0 space-y-3">
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <Button
                onClick={() => abrirCadastroEmpresa('construtora')}
                className="w-full bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs h-10 rounded-xl gap-2 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Nova Construtora</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 3. CADASTRO DE LOCADORA */}
        <Card className="rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-[#F48024]/50 transition-all flex flex-col justify-between">
          <CardHeader className="p-6 pb-4">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-[#F48024]/10 text-[#F48024] flex items-center justify-center font-bold shadow-sm">
                <Truck className="w-6 h-6 stroke-[2.2]" />
              </div>
              <Badge className="bg-[#F48024] text-white border-none text-[10px] font-bold uppercase tracking-wider">
                Parceira
              </Badge>
            </div>
            <CardTitle className="text-base sm:text-lg font-black text-slate-900 mt-4">
              Cadastrar Locadora
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 leading-relaxed">
              Empresa proprietária de gruas ou elevadores de cremalheira que disponibiliza frotas
              sob contrato de locação.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 pt-0 space-y-3">
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <Button
                onClick={() => abrirCadastroEmpresa('locadora')}
                className="w-full bg-[#F48024] hover:bg-[#E06F16] text-white font-bold text-xs h-10 rounded-xl gap-2 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Nova Locadora</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 4. CADASTRO DE PRESTADORA DE SERVIÇO */}
        <Card className="rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-emerald-600/50 transition-all flex flex-col justify-between">
          <CardHeader className="p-6 pb-4">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold shadow-sm">
                <HardHat className="w-6 h-6 stroke-[2.2]" />
              </div>
              <Badge className="bg-emerald-600 text-white border-none text-[10px] font-bold uppercase tracking-wider">
                Operacional
              </Badge>
            </div>
            <CardTitle className="text-base sm:text-lg font-black text-slate-900 mt-4">
              Cadastrar Prestadora
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 leading-relaxed">
              Empresa terceirizada que realiza serviços técnicos de montagem, desmontagem,
              telescopagem ou manutenção especializada.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 pt-0 space-y-3">
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <Button
                onClick={() => abrirCadastroEmpresa('prestadora_servico')}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-10 rounded-xl gap-2 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Nova Prestadora</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 5. CADASTRO DE EQUIPAMENTO */}
        <Card className="rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-[#004A99]/50 transition-all flex flex-col justify-between">
          <CardHeader className="p-6 pb-4">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#004A99] flex items-center justify-center font-bold shadow-sm">
                <Wrench className="w-6 h-6 stroke-[2.2]" />
              </div>
              <Badge
                variant="outline"
                className="text-[10px] font-bold text-slate-500 uppercase tracking-wider"
              >
                Frota
              </Badge>
            </div>
            <CardTitle className="text-base sm:text-lg font-black text-slate-900 mt-4">
              Cadastrar Equipamento
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 leading-relaxed">
              Cadastre Grua Torre Fixa, Grua Ascensional ou Elevador de Cremalheira com número de
              série, capacidade, horímetro e obra.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 pt-0 space-y-3">
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <Button
                onClick={() => setModalEquipamentoAberto(true)}
                className="w-full bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs h-10 rounded-xl gap-2 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Novo Equipamento</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 6. CADASTRO DE OBRA */}
        <Card className="rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-[#004A99]/50 transition-all flex flex-col justify-between">
          <CardHeader className="p-6 pb-4">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold shadow-sm">
                <Building className="w-6 h-6 stroke-[2.2]" />
              </div>
              <Badge
                variant="outline"
                className="text-[10px] font-bold text-slate-500 uppercase tracking-wider"
              >
                Canteiro
              </Badge>
            </div>
            <CardTitle className="text-base sm:text-lg font-black text-slate-900 mt-4">
              Cadastrar Obra
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 leading-relaxed">
              Crie um canteiro de obras, vincule à construtora cliente, defina o endereço e o
              responsável técnico pela supervisão.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 pt-0 space-y-3">
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <Button
                onClick={() => setModalObraAberto(true)}
                className="w-full bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs h-10 rounded-xl gap-2 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Nova Obra</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* BLOCO INFORMATIVO / BOAS PRÁTICAS */}
      <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 space-y-3">
        <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#004A99]" />
          Boas Práticas de Governança Cadastral no AltGruas Control
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600">
          <div className="p-3 bg-white rounded-2xl border border-slate-200/80">
            <strong className="block text-slate-900 font-bold mb-1">1. Construtora primeiro</strong>
            Antes de vincular canteiros, certifique-se de cadastrar a Construtora para que os
            acessos ao portal e relatórios sejam automáticos.
          </div>
          <div className="p-3 bg-white rounded-2xl border border-slate-200/80">
            <strong className="block text-slate-900 font-bold mb-1">
              2. Série e TAG de Maquinário
            </strong>
            Utilize o número de série gravado na plaqueta do fabricante para garantir a
            rastreabilidade conforme a NR-18.
          </div>
          <div className="p-3 bg-white rounded-2xl border border-slate-200/80">
            <strong className="block text-slate-900 font-bold mb-1">3. Usuários por Perfil</strong>
            Atribua os perfis com critério (Engenheiro, Técnico ou Representante Legal) para
            assegurar o controle estrito de permissões.
          </div>
        </div>
      </div>

      {/* MODAL 1: USUÁRIO */}
      <ModalNovoUsuario
        open={modalUsuarioAberto}
        construtoras={construtoras}
        isAdmin={Boolean(isAdmin)}
        onOpenChange={setModalUsuarioAberto}
        onUsuarioCriado={() => {}}
      />

      {/* MODAL 2: EMPRESA (CONSTRUTORA / LOCADORA / PRESTADORA) */}
      <ModalNovoClienteEmpresa
        open={modalEmpresaAberto}
        onOpenChange={setModalEmpresaAberto}
        tipoPredefinido={tipoEmpresaModal}
      />

      {/* MODAL 3: EQUIPAMENTO */}
      <ModalNovoEquipamentoRapido
        open={modalEquipamentoAberto}
        onOpenChange={setModalEquipamentoAberto}
      />

      {/* MODAL 4: OBRA */}
      <ModalNovaObraRapida open={modalObraAberto} onOpenChange={setModalObraAberto} />

      {/* DISCLAIMER NERO */}
      <DisclaimerConformidade variant="footer" />
    </div>
  )
}
