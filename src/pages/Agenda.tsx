import React from 'react'
import { CalendarDays, ArrowLeft, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { CalendarioAgendaTecnico } from '@/components/CalendarioAgendaTecnico'
import { useAuth } from '@/hooks/use-auth'

export default function Agenda() {
  const { isAdmin, isGestor } = useAuth()

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-[#004A99]" />
            <h1 className="text-xl md:text-2xl font-black uppercase text-[#1A1A1A] tracking-tight">
              Agenda de Atendimentos
            </h1>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Programação dos atendimentos de campo por dia, semana e mês com obras, horários e
            equipamentos.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm" className="text-xs font-semibold gap-1.5">
            <Link to="/atendimentos">
              <ArrowLeft className="w-3.5 h-3.5" />
              Ver Lista de Atendimentos
            </Link>
          </Button>
          {(isAdmin || isGestor) && (
            <Button
              asChild
              size="sm"
              className="bg-[#004A99] hover:bg-[#003875] text-white text-xs font-bold gap-1.5"
            >
              <Link to="/atendimentos">
                <Plus className="w-3.5 h-3.5" />
                Novo Agendamento
              </Link>
            </Button>
          )}
        </div>
      </div>

      <CalendarioAgendaTecnico />
    </div>
  )
}
