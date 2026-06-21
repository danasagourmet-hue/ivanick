/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useState} from 'react';
import {Calendar as CalendarIcon, Clock, Plus, ChevronLeft, ChevronRight, Filter, Disc, Heart} from 'lucide-react';
import {AgendaItem, Lancamento, Responsavel} from '../types';
import {verificarEventosEspeciais} from '../utils/helpers';

interface AgendaCalendarProps {
  agendaItems: AgendaItem[];
  lancamentos: Lancamento[];
  onAddAgendaItem: (item: AgendaItem) => void;
  onDeleteAgendaItem: (id: string) => void;
  currentResponsavel: string;
  isMobile?: boolean;
}

export default function AgendaCalendar({
  agendaItems,
  lancamentos,
  onAddAgendaItem,
  onDeleteAgendaItem,
  currentResponsavel,
  isMobile = false,
}: AgendaCalendarProps) {
  const [viewMode, setViewMode] = useState<'mes' | 'semana' | 'dia'>('mes');
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  
  // Filtering state
  const [filterTipo, setFilterTipo] = useState<string>('todos'); // 'todos', 'evento', 'tarefa', 'financas'
  const [filterResponsavel, setFilterResponsavel] = useState<string>('todos'); // 'todos', 'I', 'V', 'N', 'F'

  // Modal State for adding new event/task
  const [isAdding, setIsAdding] = useState(false);
  const [newTitulo, setNewTitulo] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newHora, setNewHora] = useState('');
  const [newTipo, setNewTipo] = useState<'evento' | 'tarefa'>('evento');
  const [newResp, setNewResp] = useState<Responsavel>('F');

  // Month navigation
  const prevPeriod = () => {
    const d = new Date(currentDate);
    if (viewMode === 'mes') {
      d.setMonth(d.getMonth() - 1);
    } else if (viewMode === 'semana') {
      d.setDate(d.getDate() - 7);
    } else {
      d.setDate(d.getDate() - 1);
    }
    setCurrentDate(d);
  };

  const nextPeriod = () => {
    const d = new Date(currentDate);
    if (viewMode === 'mes') {
      d.setMonth(d.getMonth() + 1);
    } else if (viewMode === 'semana') {
      d.setDate(d.getDate() + 7);
    } else {
      d.setDate(d.getDate() + 1);
    }
    setCurrentDate(d);
  };

  // Compile calendar display contents
  const getCombinedItems = (): Array<{
    id: string;
    orig_id: string;
    tipo: 'evento' | 'tarefa' | 'financas';
    titulo: string;
    descricao?: string;
    data: string;
    hora?: string;
    responsavel: Responsavel;
    valor?: number;
  }> => {
    const items: any[] = [];

    // Agenda Events/Tasks
    agendaItems.forEach(ai => {
      items.push({
        id: `agenda-${ai.id}`,
        orig_id: ai.id,
        tipo: ai.tipo,
        titulo: ai.titulo,
        descricao: ai.descricao,
        data: ai.data,
        hora: ai.hora,
        responsavel: ai.responsavel,
      });
    });

    // Finance items showing in calendar: do not show "contas" / launch details on mobile
    if (!isMobile) {
      lancamentos.forEach(l => {
        items.push({
          id: `finance-${l.id}`,
          orig_id: l.id,
          tipo: 'financas',
          titulo: `[R$ ${l.valor}] ${l.descricao}`,
          descricao: `${l.tipo === '+' ? 'Entrada' : 'Saída'} - Responsável: ${l.responsavel}`,
          data: l.data,
          responsavel: l.responsavel,
          valor: l.valor,
        });
      });
    }

    // Filtering
    return items.filter(item => {
      if (filterTipo !== 'todos' && item.tipo !== filterTipo) return false;
      if (filterResponsavel !== 'todos' && item.responsavel !== filterResponsavel) return false;
      return true;
    });
  };

  const activeItems = getCombinedItems();

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitulo.trim() || !newDate) {
      alert('Preencha título e data.');
      return;
    }

    const agendaObj: AgendaItem = {
      id: `age-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      tipo: newTipo,
      titulo: newTitulo.trim(),
      descricao: newDesc.trim() || undefined,
      data: newDate,
      hora: newHora || undefined,
      responsavel: newResp,
    };

    onAddAgendaItem(agendaObj);
    
    // Clear
    setNewTitulo('');
    setNewDesc('');
    setNewDate('');
    setNewHora('');
    setIsAdding(false);
  };

  // calendar calculations
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const daysArray = [];
  // padding previous days
  for (let i = 0; i < firstDayOfMonth; i++) {
    daysArray.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    daysArray.push(i);
  }

  // format date helper
  const formatDateStr = (dayNum: number): string => {
    const mm = (month + 1).toString().padStart(2, '0');
    const dd = dayNum.toString().padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  };

  // Month names
  const mesesNomes = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  return (
    <div id="calendar-module" className="space-y-4">
      {/* Filters and Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-gray-950/40 p-4 border border-gray-800/40 rounded-xl glass-panel">
        <div className="flex items-center space-x-2">
          <CalendarIcon className="text-pink-500 w-5 h-5" />
          <h3 className="text-md font-bold text-gray-200">Agenda & Calendário Familiar</h3>
        </div>

        {/* Filters bar */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center space-x-1">
            <Filter className="w-3.5 h-3.5 text-gray-500" />
            <span className="text-gray-400">Filtro:</span>
          </div>

          <select
            value={filterTipo}
            onChange={e => setFilterTipo(e.target.value)}
            className="bg-black/50 border border-gray-850 px-2 py-1 rounded text-gray-300"
          >
            <option value="todos">Todos Tipos</option>
            <option value="evento">Eventos</option>
            <option value="tarefa">Tarefas</option>
            {!isMobile && <option value="financas">Finanças</option>}
          </select>

          <select
            value={filterResponsavel}
            onChange={e => setFilterResponsavel(e.target.value)}
            className="bg-black/50 border border-gray-850 px-2 py-1 rounded text-gray-300"
          >
            <option value="todos">Todos Membros</option>
            <option value="I">Ivan (I)</option>
            <option value="V">Veronica (V)</option>
            <option value="N">Nicoli (N)</option>
            <option value="F">Família (F)</option>
          </select>

          {/* Navigation layout */}
          <div className="flex rounded-md p-0.5 bg-black/60 border border-gray-800">
            {(['mes', 'semana', 'dia'] as const).map(mode => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-2 py-0.5 capitalize rounded ${
                  viewMode === mode ? 'bg-pink-500/20 text-pink-400 font-semibold' : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                {mode === 'mes' ? 'Mês' : mode === 'semana' ? 'Semana' : 'Dia'}
              </button>
            ))}
          </div>
        </div>

        {/* Date navigators and Add appointment btn */}
        <div className="flex items-center space-x-3">
          <div className="flex items-center bg-black/40 border border-gray-800 rounded-lg p-1 space-x-1">
            <button id="prev-period-btn" onClick={prevPeriod} className="p-1 hover:text-white text-gray-400 cursor-pointer">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono font-bold text-gray-200 px-2">
              {viewMode === 'mes' ? `${mesesNomes[month]} ${year}` : currentDate.toLocaleDateString('pt-BR')}
            </span>
            <button id="next-period-btn" onClick={nextPeriod} className="p-1 hover:text-white text-gray-400 cursor-pointer">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            id="add-agenda-btn"
            onClick={() => setIsAdding(true)}
            className="flex items-center space-x-1 text-xs bg-pink-500 hover:bg-pink-600 px-3 py-1.5 rounded-lg text-white font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Novo</span>
          </button>
        </div>
      </div>

      {/* Monthly visual layout container */}

      {/* Month View Grid rendering */}
      {viewMode === 'mes' && (
        <div className="grid grid-cols-7 gap-1 border border-gray-800/60 rounded-xl bg-gray-950/20 overflow-hidden">
          {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(wd => (
            <div key={wd} className="bg-black/40 text-center py-2 text-xs font-semibold text-gray-400 border-b border-gray-900">
              {wd}
            </div>
          ))}

          {daysArray.map((dayNum, index) => {
            if (dayNum === null) {
              return <div key={`empty-${index}`} className="min-h-[70px] bg-black/10" />;
            }

            const currentDayStr = formatDateStr(dayNum);
            const birthEvent = verificarEventosEspeciais(currentDayStr);
            const isDaySeven = dayNum === 7;

            // Day matching activities
            const matchingItems = activeItems.filter(i => i.data === currentDayStr);

            return (
              <div
                key={`day-${dayNum}`}
                className={`min-h-[85px] p-1 border-b border-r border-gray-900 flex flex-col justify-between transition-colors bg-black/20 group hover:bg-gray-900/30`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-mono p-1 rounded font-bold ${
                    isDaySeven ? 'text-red-400 flex items-center space-x-0.5' : 'text-gray-400'
                  }`}>
                    {dayNum} {isDaySeven && <Heart className="w-2.5 h-2.5 text-red-500 fill-red-500" />}
                  </span>

                  {/* Special Birthdays Indicators */}
                  {birthEvent.tipo && birthEvent.tipo !== 'mesversario_casamento' && (
                    <span role="img" aria-label="party" className="text-[11px]" title={birthEvent.mensagem}>
                      🎂
                    </span>
                  )}
                </div>

                {/* Combined events item listings */}
                <div className="space-y-0.5 mt-1 overflow-y-auto max-h-[50px] scrollbar-thin">
                  {matchingItems.slice(0, 3).map(item => {
                    const colorStyle =
                      item.tipo === 'financas'
                        ? 'bg-emerald-950/30 text-emerald-400 border border-emerald-500/10'
                        : item.tipo === 'tarefa'
                        ? 'bg-blue-950/30 text-blue-300 border border-blue-500/10'
                        : 'bg-pink-950/30 text-pink-300 border border-pink-500/10';

                    return (
                      <div
                        key={item.id}
                        className={`text-[9px] px-1 py-0.5 rounded truncate font-sans font-medium select-none ${colorStyle}`}
                        title={`${item.titulo} (${item.responsavel})`}
                      >
                        {item.titulo}
                      </div>
                    );
                  })}
                  {matchingItems.length > 3 && (
                    <div className="text-[8px] text-gray-500 text-center">+{matchingItems.length - 3} mais</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Week or Day Layout fallbacks: simple list representation */}
      {viewMode !== 'mes' && (
        <div id="list-mode-calendar" className="space-y-2 bg-gray-950/20 p-4 rounded-xl border border-gray-900">
          <div className="text-xs text-gray-400 uppercase tracking-wider font-extrabold pb-2 border-b border-gray-900">
            Lançamentos e Compromissos Programados ({viewMode === 'semana' ? 'Esquema Semanal' : 'Esquema do Dia'})
          </div>

          {activeItems.length === 0 ? (
            <div className="text-xs text-gray-500 text-center py-6">Nenhum registro para exibir sob os filtros atuais.</div>
          ) : (
            <div className="space-y-2.5 max-h-[400px] overflow-y-auto">
              {activeItems.map(item => {
                const birthdayInfo = verificarEventosEspeciais(item.data);
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-2.5 glass-panel rounded-lg hover:border-pink-500/30 transition-all text-xs"
                  >
                    <div className="flex items-start space-x-3">
                      <div className="mt-1">
                        {item.tipo === 'financas' ? (
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                        ) : item.tipo === 'tarefa' ? (
                          <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" />
                        ) : (
                          <span className="w-2.5 h-2.5 rounded-full bg-pink-500 inline-block" />
                        )}
                      </div>
                      <div>
                        <span className="font-semibold text-gray-200">{item.titulo}</span>
                        <div className="text-gray-400 mt-1 flex items-center space-x-2">
                          <span className="bg-black/50 py-0.5 px-1.5 rounded font-mono text-[10px]">{item.data}</span>
                          {item.hora && (
                            <span className="flex items-center text-[10px] font-mono text-gray-500">
                              <Clock className="w-3 h-3 mr-0.5" />
                              {item.hora}
                            </span>
                          )}
                          <span className="text-[10px] text-gray-500 uppercase">Membro: {item.responsavel}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      {item.tipo !== 'financas' && (
                        <button
                          id={`delete-agenda-${item.orig_id}`}
                          onClick={() => onDeleteAgendaItem(item.orig_id)}
                          className="text-xs text-red-500/70 hover:text-red-400 cursor-pointer font-semibold p-1"
                        >
                          Remover
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Adding event/task dialog overlay */}
      {isAdding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-gray-950 border border-gray-800 rounded-2xl p-5 shadow-2xl glass-panel">
            <h4 className="text-sm font-bold text-gray-150 mb-3 border-b border-gray-900 pb-2">Agendar Compromisso</h4>
            
            <form onSubmit={handleAddSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-gray-400 mb-1">Tipo</label>
                <div className="flex bg-gray-900 p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setNewTipo('evento')}
                    className={`flex-1 py-1 text-center rounded font-bold ${
                      newTipo === 'evento' ? 'bg-pink-500/20 text-pink-400' : 'text-gray-400'
                    }`}
                  >
                    Evento
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewTipo('tarefa')}
                    className={`flex-1 py-1 text-center rounded font-bold ${
                      newTipo === 'tarefa' ? 'bg-blue-500/20 text-blue-400' : 'text-gray-400'
                    }`}
                  >
                    Tarefa
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-gray-400 mb-1">Título</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Aniversário da Tia, Limpar quintal"
                  value={newTitulo}
                  onChange={e => setNewTitulo(e.target.value)}
                  className="w-full bg-black/50 border border-gray-800 rounded-lg p-2 text-white focus:outline-none focus:border-pink-500"
                />
              </div>

              <div>
                <label className="block text-gray-400 mb-1">Descrição (opcional)</label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={e => setNewDesc(e.target.value)}
                  className="w-full bg-black/50 border border-gray-800 rounded-lg p-2 text-white focus:outline-none focus:border-pink-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-400 mb-1">Dia</label>
                  <input
                    type="date"
                    required
                    value={newDate}
                    onChange={e => setNewDate(e.target.value)}
                    className="w-full bg-black/50 border border-gray-800 rounded-lg p-2 text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Hora (opcional)</label>
                  <input
                    type="time"
                    value={newHora}
                    onChange={e => setNewHora(e.target.value)}
                    className="w-full bg-black/50 border border-gray-800 rounded-lg p-2 text-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-400 mb-1">Membro Associado</label>
                <select
                  value={newResp}
                  onChange={e => setNewResp(e.target.value as Responsavel)}
                  className="w-full bg-black/50 border border-gray-800 rounded-lg p-2 text-white focus:outline-none"
                >
                  <option value="I">Ivan (I)</option>
                  <option value="V">Veronica (V)</option>
                  <option value="N">Nicoli (N)</option>
                  <option value="F">Família (F)</option>
                </select>
              </div>

              <div className="flex space-x-2 pt-2 text-right">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="flex-1 py-2 border border-gray-800 text-gray-400 hover:text-white rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-pink-500 text-white rounded-lg font-bold hover:bg-pink-600 cursor-pointer"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
