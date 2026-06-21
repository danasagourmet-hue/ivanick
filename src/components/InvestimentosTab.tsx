import React, {useState, useMemo} from 'react';
import {TrendingUp, LineChart, Plus, Trash2, SlidersHorizontal, ArrowUpRight, DollarSign, PieChart, Sparkles} from 'lucide-react';
import {Investimento, Responsavel} from '../types';
import {db} from '../services/db';

interface InvestimentosTabProps {
  investimentos: Investimento[];
  responsavel: Responsavel;
  onRefresh: () => void;
}

export const InvestimentosTab: React.FC<InvestimentosTabProps> = ({
  investimentos,
  responsavel,
  onRefresh,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState<Investimento['tipo']>('CDB');
  const [valorAplicado, setValorAplicado] = useState('');
  const [rendimento, setRendimento] = useState('');
  const [searchFilter, setSearchFilter] = useState('');

  // Calculations
  const stats = useMemo(() => {
    let totalAplicado = 0;
    let somaRendimentosMapeados = 0;
    
    investimentos.forEach(inv => {
      totalAplicado += inv.valorAplicado;
      somaRendimentosMapeados += (inv.valorAplicado * (inv.rendimento / 100));
    });

    const rendimentoMedioPercentual = totalAplicado > 0 
      ? (somaRendimentosMapeados / totalAplicado) * 100 
      : 0;

    return {
      totalAplicado,
      somaRendimentosMapeados,
      rendimentoMedioPercentual
    };
  }, [investimentos]);

  const filteredInvestimentos = useMemo(() => {
    return investimentos.filter(inv => 
      inv.nome.toLowerCase().includes(searchFilter.toLowerCase()) ||
      inv.tipo.toLowerCase().includes(searchFilter.toLowerCase())
    );
  }, [investimentos, searchFilter]);

  // Handle Save
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome || !valorAplicado) return;

    const newInv: Investimento = {
      id: `inv-${Date.now()}`,
      nome,
      tipo,
      valorAplicado: parseFloat(valorAplicado),
      rendimento: parseFloat(rendimento || '0')
    };

    db.saveInvestimento(newInv, responsavel);
    
    // Clean up
    setNome('');
    setValorAplicado('');
    setRendimento('');
    setShowAddForm(false);
    onRefresh();
  };

  // Handle Delete
  const handleDelete = (id: string) => {
    if (confirm('Tem certeza de que deseja remover este investimento?')) {
      db.deleteInvestimento(id, responsavel);
      onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-5 flex flex-col justify-center glass-panel">
          <span className="text-[10px] text-white/40 uppercase font-bold tracking-widest flex items-center">
            <DollarSign className="w-3 h-3 text-[#3B82F6] mr-1.5" />
            Total em Custódia
          </span>
          <div className="font-mono text-2xl font-semibold text-white mt-2">
            R$ {stats.totalAplicado.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
          </div>
          <p className="text-[10px] text-white/40 mt-1 font-mono">Soma líquida de aplicações ativas</p>
        </div>

        <div className="bg-white/5 backdrop-blur-xl border border-white/10 border-l-4 border-l-[#3B82F6] rounded-2xl p-5 flex flex-col justify-center glass-panel">
          <span className="text-[10px] text-white/40 uppercase font-bold tracking-widest flex items-center">
            <TrendingUp className="w-3 h-3 text-emerald-400 mr-1.5" />
            Rendimento Anual Médio
          </span>
          <div className="font-mono text-2xl font-semibold text-emerald-400 mt-2">
            {stats.rendimentoMedioPercentual.toFixed(2)}% a.a.
          </div>
          <p className="text-[10px] text-emerald-400/70 mt-1">Estimado com base no peso de cada ativo</p>
        </div>

        <div className="bg-white/5 backdrop-blur-xl border border-white/10 border-l-4 border-l-[#FF3B8E] rounded-2xl p-5 flex flex-col justify-center glass-panel-neon-pink">
          <span className="text-[10px] text-[#FF3B8E] uppercase font-bold tracking-widest flex items-center">
            <ArrowUpRight className="w-3 h-3 text-[#FF3B8E] mr-1.5" />
            Projeção Rendimento Anual
          </span>
          <div className="font-mono text-2xl font-semibold text-pink-400 mt-2">
            R$ {stats.somaRendimentosMapeados.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
          </div>
          <p className="text-[10px] text-pink-400/70 mt-1">Retorno passivo consolidado de 12 meses</p>
        </div>

      </div>

      {/* Main Grid: Management */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* Left Side: Investments List */}
        <div className="lg:col-span-8 space-y-4 bg-white/5 border border-white/10 rounded-2xl p-5 glass-panel">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-white/5 gap-3">
            <div>
              <h3 className="text-sm font-semibold text-white tracking-tight">Ativos Financeiros Ativos</h3>
              <p className="text-[10px] text-white/40">Seus aportes indexados na carteira Família Danasa</p>
            </div>
            
            <div className="flex items-center space-x-2">
              <input
                type="text"
                placeholder="Filtrar carteira..."
                value={searchFilter}
                onChange={e => setSearchFilter(e.target.value)}
                className="bg-black/20 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#FF3B8E] focus:ring-1 focus:ring-[#FF3B8E]/25 focus:ring-opacity-50 transition-colors w-40"
              />
              <button
                onClick={() => setShowAddForm(!showAddForm)}
                className="bg-gradient-to-r from-[#FF3B8E] to-[#3B82F6] hover:scale-[1.03] text-white/95 text-[10px] uppercase font-extrabold tracking-widest rounded-full py-2 px-4 transition-all flex items-center space-x-1 shadow-[0_0_15px_rgba(255,59,142,0.2)]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar</span>
              </button>
            </div>
          </div>

          {filteredInvestimentos.length === 0 ? (
            <div className="text-xs text-center text-white/45 py-12">Nenhum investimento cadastrado ou encontrado com este filtro.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs divide-y divide-white/5 border-collapse">
                <thead>
                  <tr className="text-white/40 uppercase tracking-wider text-[9px] font-bold">
                    <th className="pb-3 pt-1">Ativo / Nome</th>
                    <th className="pb-3 pt-1">Categoria</th>
                    <th className="pb-3 pt-1 text-right">Valor Inicial</th>
                    <th className="pb-3 pt-1 text-center">Rendimento Prometido</th>
                    <th className="pb-3 pt-1 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-sans">
                  {filteredInvestimentos.map(inv => (
                    <tr key={inv.id} className="hover:bg-white/5 group transition-colors">
                      <td className="py-3.5 font-semibold text-white">{inv.nome}</td>
                      <td className="py-3.5">
                        <span className="px-2 py-0.5 rounded-md bg-white/5 text-[10px] border border-white/10 capitalize">
                          {inv.tipo}
                        </span>
                      </td>
                      <td className="py-3.5 text-right font-mono font-medium text-[#FF3B8E]">
                        R$ {inv.valorAplicado.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                      </td>
                      <td className="py-3.5 text-center font-mono text-emerald-400 font-semibold">
                        +{inv.rendimento}% a.a.
                      </td>
                      <td className="py-3.5 text-right">
                        <button
                          onClick={() => handleDelete(inv.id)}
                          className="p-1.5 rounded-lg bg-red-950/20 text-red-400 hover:bg-red-500 hover:text-white transition-all cursor-pointer opacity-40 group-hover:opacity-100"
                          title="Remover investimento"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Side: Quick Add / Visual Distribution */}
        <div className="lg:col-span-4 space-y-5">
          
          {/* Add Form (Interactive Slide-down) */}
          {showAddForm && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 glass-panel space-y-4 animate-fade-in">
              <div className="flex items-center justify-between pb-2 border-b border-white/5">
                <span className="text-xs font-bold text-gradient-pink flex items-center">
                  <Sparkles className="w-3.5 h-3.5 mr-1.5 text-[#FF3B8E] animate-pulse" />
                  NOVO APORTE FINANCEIRO
                </span>
                <button 
                  onClick={() => setShowAddForm(false)} 
                  className="text-white/40 hover:text-white"
                >
                  Fechar
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-3.5 text-xs">
                
                <div>
                  <label className="block text-[10px] text-white/40 uppercase mb-1">Nome do Ativo</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Tesouro Selic 2029"
                    value={nome}
                    onChange={e => setNome(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white focus:outline-none focus:border-[#FF3B8E] focus:ring-1 focus:ring-[#FF3B8E]/20 transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-white/40 uppercase mb-1">Tipo de Aplicação</label>
                    <select
                      value={tipo}
                      onChange={e => setTipo(e.target.value as any)}
                      className="w-full bg-slate-900 border border-white/10 rounded-xl py-2 px-3 text-white focus:outline-none focus:border-[#FF3B8E] transition-colors"
                    >
                      <option value="Tesouro Direto">Tesouro Direto</option>
                      <option value="CDB">CDB (Renda Fixa)</option>
                      <option value="Ações">Ações (B3)</option>
                      <option value="FIIs">Fundos Imobiliários</option>
                      <option value="Cripto">Criptomoedas</option>
                      <option value="Poupança">Poupança</option>
                      <option value="Outros">Outros</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] text-white/40 uppercase mb-1">Rendimento anual (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      placeholder="Ex: 11.75"
                      value={rendimento}
                      onChange={e => setRendimento(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white font-mono focus:outline-none focus:border-[#FF3B8E] transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] text-white/40 uppercase mb-1">Valor Aplicado (R$)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-white/30 font-mono">R$</span>
                    <input
                      type="number"
                      step="0.01"
                      required
                      placeholder="0,00"
                      value={valorAplicado}
                      onChange={e => setValorAplicado(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pl-9 pr-3 text-white font-mono focus:outline-none focus:border-[#FF3B8E] transition-colors text-right text-pink-400 font-bold"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-[#FF3B8E] to-[#3B82F6] text-white py-2.5 rounded-xl font-bold uppercase tracking-wider hover:opacity-95 transition-all shadow-[0_0_10px_rgba(255,59,142,0.15)]"
                >
                  Registrar Investimento
                </button>

              </form>
            </div>
          )}

          {/* Allocation Percentages Visualizer */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 glass-panel space-y-4">
            <span className="text-xs font-bold text-white flex items-center uppercase tracking-wider">
              <PieChart className="w-4 h-4 mr-1.5 text-[#3B82F6]" />
              Distribuição da Carteira
            </span>
            
            {investimentos.length === 0 ? (
              <div className="text-xs text-white/45 text-center py-6">Adicione investimentos para ver o balanceamento automático de risco.</div>
            ) : (
              <div className="space-y-3.5">
                {Object.entries(
                  investimentos.reduce((acc, current) => {
                    acc[current.tipo] = (acc[current.tipo] || 0) + current.valorAplicado;
                    return acc;
                  }, {} as Record<string, number>)
                ).map(([category, value]) => {
                  const numValue = Number(value);
                  const percentage = stats.totalAplicado > 0 ? (numValue / stats.totalAplicado) * 100 : 0;
                  const barColor = category === 'Ações' || category === 'Cripto' ? 'bg-[#FF3B8E]' : 'bg-[#3B82F6]';
                  return (
                    <div key={category} className="space-y-1 text-xs">
                      <div className="flex justify-between items-center text-[11px]">
                        <span className="text-white/70 font-semibold">{category}</span>
                        <div className="font-mono text-white/50">
                          <span className="text-white font-bold mr-1.5">R$ {numValue.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                          ({percentage.toFixed(1)}%)
                        </div>
                      </div>
                      <div className="h-2 w-full bg-black/40 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${barColor}`} style={{width: `${percentage}%`}} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
};
