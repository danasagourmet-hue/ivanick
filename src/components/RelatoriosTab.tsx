import React, {useState, useMemo} from 'react';
import {FileText, Calendar, Filter, PieChart, TrendingUp, Heart, CreditCard, Fuel, DollarSign, ArrowUpRight, ArrowDownRight, Users, Sparkles, Clock} from 'lucide-react';
import {Lancamento, Categoria, Subcategoria, Investimento, Caixinha, ContaAPagar, RegistroGasolina, Responsavel} from '../types';

interface RelatoriosTabProps {
  lancamentos: Lancamento[];
  categories: Categoria[];
  subcategories: Subcategoria[];
  investimentos: Investimento[];
  caixinhas: Caixinha[];
  contasAPagar: ContaAPagar[];
  gasolinaLogs: RegistroGasolina[];
}

type SubRelatorio = 'financeiro' | 'categorias' | 'patrimonio' | 'dizimo' | 'contas' | 'combustivel';

export const RelatoriosTab: React.FC<RelatoriosTabProps> = ({
  lancamentos,
  categories,
  subcategories,
  investimentos,
  caixinhas,
  contasAPagar,
  gasolinaLogs,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<SubRelatorio>('financeiro');

  // --- FILTERS FOR FINANCIAL REPORT ---
  const [periodoTipo, setPeriodoTipo] = useState<'mensal' | 'trimestral' | 'anual' | 'personalizado'>('mensal');
  const [selectedMonthRel, setSelectedMonthRel] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
  });
  const [selectedYearRel, setSelectedYearRel] = useState(() => new Date().getFullYear().toString());
  const [dateStartRel, setDateStartRel] = useState('');
  const [dateEndRel, setDateEndRel] = useState('');

  // --- COMPUTE SYSTEM DATE RANGE FOR FILTERED TRANSACTIONS ---
  const filteredLancamentos = useMemo(() => {
    return lancamentos.filter(l => {
      if (periodoTipo === 'mensal') {
        return l.data.startsWith(selectedMonthRel);
      }
      if (periodoTipo === 'anual') {
        return l.data.startsWith(selectedYearRel);
      }
      if (periodoTipo === 'trimestral') {
        // Current quarter
        const currentYear = new Date().getFullYear().toString();
        const currentMonth = new Date().getMonth(); // 0-based
        const qStart = currentMonth - (currentMonth % 3); // 0, 3, 6, 9
        const qMonths = [qStart + 1, qStart + 2, qStart + 3].map(m => m.toString().padStart(2, '0'));
        return l.data.startsWith(`${currentYear}-${qMonths[0]}`) || 
               l.data.startsWith(`${currentYear}-${qMonths[1]}`) || 
               l.data.startsWith(`${currentYear}-${qMonths[2]}`);
      }
      if (periodoTipo === 'personalizado') {
        if (!dateStartRel && !dateEndRel) return true;
        if (dateStartRel && l.data < dateStartRel) return false;
        if (dateEndRel && l.data > dateEndRel) return false;
        return true;
      }
      return true;
    });
  }, [lancamentos, periodoTipo, selectedMonthRel, selectedYearRel, dateStartRel, dateEndRel]);

  // --- FINANCEIRO METRIC COMPILATION ---
  const financeiroStats = useMemo(() => {
    let entradas = 0;
    let saidas = 0;
    filteredLancamentos.forEach(l => {
      if (l.tipo === '+') {
        entradas += l.valor;
      } else {
        saidas += l.valor;
      }
    });
    const saldo = entradas - saidas;
    const taxaEconomia = entradas > 0 ? ((entradas - saidas) / entradas) * 100 : 0;
    return { entradas, saidas, saldo, taxaEconomia };
  }, [filteredLancamentos]);

  // --- CATEGORIAS METRIC COMPILATION ---
  const categoriasAggregate = useMemo(() => {
    const mapSpends: Record<string, { nome: string; valor: number; cor: string }> = {};
    const mapIncomes: Record<string, { nome: string; valor: number; cor: string }> = {};

    categories.forEach(cat => {
      if (cat.tipo === '-') {
        mapSpends[cat.id] = { nome: cat.nome, valor: 0, cor: cat.cor };
      } else if (cat.tipo === '+') {
        mapIncomes[cat.id] = { nome: cat.nome, valor: 0, cor: cat.cor };
      } else {
        mapSpends[cat.id] = { nome: cat.nome, valor: 0, cor: cat.cor };
        mapIncomes[cat.id] = { nome: cat.nome, valor: 0, cor: cat.cor };
      }
    });

    let totalSpends = 0;
    let totalIncomes = 0;

    lancamentos.forEach(l => {
      if (l.tipo === '-') {
        totalSpends += l.valor;
        if (mapSpends[l.categoriaId]) {
          mapSpends[l.categoriaId].valor += l.valor;
        } else {
          mapSpends[l.categoriaId] = { nome: 'Outros', valor: l.valor, cor: '#9CA3AF' };
        }
      } else {
        totalIncomes += l.valor;
        if (mapIncomes[l.categoriaId]) {
          mapIncomes[l.categoriaId].valor += l.valor;
        } else {
          mapIncomes[l.categoriaId] = { nome: 'Receitas', valor: l.valor, cor: '#10B981' };
        }
      }
    });

    const spendsList = Object.entries(mapSpends)
      .map(([id, o]) => ({ id, ...o, percentual: totalSpends > 0 ? (o.valor / totalSpends) * 100 : 0 }))
      .filter(x => x.valor > 0)
      .sort((a, b) => b.valor - a.valor);

    const incomesList = Object.entries(mapIncomes)
      .map(([id, o]) => ({ id, ...o, percentual: totalIncomes > 0 ? (o.valor / totalIncomes) * 100 : 0 }))
      .filter(x => x.valor > 0)
      .sort((a, b) => b.valor - a.valor);

    const topSpender = spendsList[0] || null;
    const lowestSpender = spendsList[spendsList.length - 1] || null;

    return { spendsList, incomesList, totalSpends, totalIncomes, topSpender, lowestSpender };
  }, [lancamentos, categories]);

  // --- PATRIMÔNIO COMPILATION ---
  const patrimonioStats = useMemo(() => {
    // Current total investments applied
    const totalCustodiaInvest = investimentos.reduce((acc, i) => acc + i.valorAplicado, 0);
    // Total inside caixinhas
    const totalCaixinhas = caixinhas.reduce((acc, c) => acc + c.valorAtual, 0);
    // Standard liquid budget available currently (all time incomes minus all time expenses minus nested moneyboxes)
    let totalAllIncomes = 0;
    let totalAllExpenses = 0;
    lancamentos.forEach(l => {
      if (l.tipo === '+') totalAllIncomes += l.valor;
      else totalAllExpenses += l.valor;
    });
    
    // Balance excluding caixinhas, as calculated in dashboard
    const saldoDisponivel = totalAllIncomes - totalAllExpenses - totalCaixinhas;
    const patrimonioConsolidado = saldoDisponivel + totalCaixinhas + totalCustodiaInvest;

    // Approximate Month over Month historical data based on past snapshots or transactions
    const monthsKeys: string[] = [];
    const today = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const mKey = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
      monthsKeys.push(mKey);
    }

    const evolucaoMeses = monthsKeys.map(m => {
      // incomes and spends up to that month
      let incUpToMonth = 0;
      let expUpToMonth = 0;
      lancamentos.forEach(l => {
        if (l.data <= `${m}-31`) {
          if (l.tipo === '+') incUpToMonth += l.valor;
          else expUpToMonth += l.valor;
        }
      });
      // approximate month patrimonio with custody ratio
      const monthLiquidoApprox = incUpToMonth - expUpToMonth;
      return {
        mes: m,
        patrimonio: monthLiquidoApprox + (totalCustodiaInvest * 0.8) // weight back-calc
      };
    });

    return { totalCustodiaInvest, totalCaixinhas, saldoDisponivel, patrimonioConsolidado, evolucaoMeses };
  }, [investimentos, caixinhas, lancamentos]);

  // --- DÍZIMO COMPILATION ---
  const dizimoStats = useMemo(() => {
    // Collect tithes linked to dízimo category "cat-diz"
    const dizimoLancamentos = lancamentos.filter(l => l.categoriaId === 'cat-diz');
    const totalDizimoPago = dizimoLancamentos.reduce((acc, l) => acc + l.valor, 0);

    const porMembro = {
      Ivan: dizimoLancamentos.filter(l => l.descricao.toLowerCase().includes('ivan') || l.subcategoriaId === 'sub-diz-i').reduce((acc, l) => acc + l.valor, 0),
      Veronica: dizimoLancamentos.filter(l => l.descricao.toLowerCase().includes('veronica') || l.descricao.toLowerCase().includes('verônica') || l.subcategoriaId === 'sub-diz-v').reduce((acc, l) => acc + l.valor, 0),
      Nicoli: dizimoLancamentos.filter(l => l.descricao.toLowerCase().includes('nicoli') || l.subcategoriaId === 'sub-diz-n').reduce((acc, l) => acc + l.valor, 0),
      Outros: 0
    };
    porMembro.Outros = totalDizimoPago - (porMembro.Ivan + porMembro.Veronica + porMembro.Nicoli);

    // Dízimo target: 10% of total incomes
    const totalIncomes = lancamentos.filter(l => l.tipo === '+').reduce((acc, l) => acc + l.valor, 0);
    const dizimoEsperado = totalIncomes * 0.1;
    const dizimoDiferencaPendente = Math.max(0, dizimoEsperado - totalDizimoPago);

    return { totalDizimoPago, porMembro, dizimoEsperado, dizimoDiferencaPendente, dizimoLancamentos };
  }, [lancamentos]);

  // --- CONTAS A PAGAR COMPILATION ---
  const contasStats = useMemo(() => {
    const pendentes = contasAPagar.filter(c => c.status === 'Pendente');
    const pagas = contasAPagar.filter(c => c.status === 'Pago');
    
    // Check overdue
    const todayStr = new Date().toISOString().split('T')[0];
    const vencidas = pendentes.filter(c => c.proximoVencimento < todayStr);
    const futuras = pendentes.filter(c => c.proximoVencimento >= todayStr);

    const somaVencidas = vencidas.reduce((acc, c) => acc + c.valorBase, 0);
    const somaFuturas = futuras.reduce((acc, c) => acc + c.valorBase, 0);
    const somaPagas = pagas.reduce((acc, c) => acc + c.valorBase, 0);

    return { pendentes, pagas, vencidas, futuras, somaVencidas, somaFuturas, somaPagas };
  }, [contasAPagar]);

  // --- COMBUSTÍVEL STATISTICS ---
  const combustivelStats = useMemo(() => {
    // Refueling records are lancamentos with category Transporte (cat-tra) and subcombustivel (sub-gas) or tagged carroKm
    const refuelLancamentos = lancamentos.filter(l => l.carroKm && l.tipo === '-');
    const totalRefuelSpent = refuelLancamentos.reduce((acc, l) => acc + l.valor, 0);

    let custoPorKm = 0;
    let kmRodadoTotal = 0;

    if (gasolinaLogs.length > 1) {
      const sortedGas = [...gasolinaLogs].sort((a, b) => a.km - b.km);
      const minKm = sortedGas[0].km;
      const maxKm = sortedGas[sortedGas.length - 1].km;
      kmRodadoTotal = maxKm - minKm;

      if (kmRodadoTotal > 0) {
        custoPorKm = totalRefuelSpent / kmRodadoTotal;
      }
    }

    return { totalRefuelSpent, refuelLancamentos, kmRodadoTotal, custoPorKm };
  }, [lancamentos, gasolinaLogs]);

  return (
    <div className="space-y-6">
      
      {/* Report Header Menu */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-white/5 gap-4">
        <div>
          <h2 className="text-base font-bold bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent uppercase tracking-wider flex items-center">
            <FileText className="w-5 h-5 mr-2 text-[#FF3B8E]" />
            Relatórios & Auditoria Inteligente
          </h2>
          <p className="text-[10px] text-white/40 uppercase tracking-widest mt-0.5">Visão analítica instantânea do ecossistema Danasa</p>
        </div>

        {/* Sub-tabs Selection bar */}
        <div className="flex overflow-x-auto gap-1 bg-black/30 p-1 border border-white/5 rounded-xl scrollbar-none shrink-0 w-full md:w-auto">
          {(['financeiro', 'categorias', 'patrimonio', 'dizimo', 'contas', 'combustivel'] as SubRelatorio[]).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveSubTab(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer select-none ${
                activeSubTab === tab
                  ? 'bg-gradient-to-tr from-[#FF3B8E]/10 to-[#3B82F6]/10 border border-[#FF3B8E]/30 text-pink-400'
                  : 'text-white/40 hover:text-white/70 border border-transparent'
              }`}
            >
              {tab === 'contas' ? 'Contas' : tab === 'dizimo' ? 'Dízimos' : tab}
            </button>
          ))}
        </div>
      </div>

      {/* --- SUBTAB CONTENT RENDERERS --- */}

      {/* 1) FINANCEIRO */}
      {activeSubTab === 'financeiro' && (
        <div className="space-y-5">
          {/* Top Filter Selection */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 glass-panel flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-2.5">
              <Filter className="w-4 h-4 text-[#3B82F6]" />
              <span className="text-xs font-bold text-white uppercase">Intervalo do Exercício</span>
              <div className="flex rounded-lg bg-black/40 p-0.5 border border-white/5">
                {(['mensal', 'trimestral', 'anual', 'personalizado'] as const).map(tipo => (
                  <button
                    key={tipo}
                    onClick={() => setPeriodoTipo(tipo)}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase ${
                      periodoTipo === tipo ? 'bg-[#FF3B8E]/20 text-[#FF3B8E]' : 'text-white/45'
                    }`}
                  >
                    {tipo}
                  </button>
                ))}
              </div>
            </div>

            {/* Sub-selectors */}
            <div className="flex items-center space-x-2">
              {periodoTipo === 'mensal' && (
                <input
                  type="month"
                  value={selectedMonthRel}
                  onChange={e => setSelectedMonthRel(e.target.value)}
                  className="bg-black/35 border border-white/10 text-xs font-mono font-bold text-pink-400 rounded-lg px-2 py-1 w-32 outline-none focus:border-[#FF3B8E]"
                />
              )}
              {periodoTipo === 'anual' && (
                <select
                  value={selectedYearRel}
                  onChange={e => setSelectedYearRel(e.target.value)}
                  className="bg-slate-900 border border-white/10 text-xs font-mono text-pink-400 rounded-lg px-2 py-1 outline-none"
                >
                  {['2025', '2026', '2027'].map(yr => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
              )}
              {periodoTipo === 'personalizado' && (
                <div className="flex items-center space-x-1.5 text-xs">
                  <input
                    type="date"
                    value={dateStartRel}
                    onChange={e => setDateStartRel(e.target.value)}
                    className="bg-black/35 border border-white/10 text-[10px] font-mono rounded-lg px-2 py-1 outline-none text-white"
                  />
                  <span className="text-white/40">até</span>
                  <input
                    type="date"
                    value={dateEndRel}
                    onChange={e => setDateEndRel(e.target.value)}
                    className="bg-black/35 border border-white/10 text-[10px] font-mono rounded-lg px-2 py-1 outline-none text-white"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Metric Dashboard */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 glass-panel flex flex-col justify-center">
              <span className="text-[10px] text-white/40 font-bold uppercase tracking-widest flex items-center">
                <ArrowUpRight className="w-3.5 h-3.5 text-[#3B82F6] mr-1.5" /> Entradas Período
              </span>
              <div className="font-mono text-xl font-bold text-[#3B82F6] mt-2">
                +R$ {financeiroStats.entradas.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 glass-panel flex flex-col justify-center">
              <span className="text-[10px] text-white/40 font-bold uppercase tracking-widest flex items-center">
                <ArrowDownRight className="w-3.5 h-3.5 text-[#FF3B8E] mr-1.5" /> Saídas Período
              </span>
              <div className="font-mono text-xl font-bold text-[#FF3B8E] mt-2">
                -R$ {financeiroStats.saidas.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 glass-panel-neon-pink flex flex-col justify-center">
              <span className="text-[10px] text-pink-400 font-bold uppercase tracking-widest flex items-center">
                <DollarSign className="w-3.5 h-3.5 text-pink-500 mr-1.5" /> Balanço Líquido
              </span>
              <div className={`font-mono text-xl font-bold mt-2 ${financeiroStats.saldo >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                R$ {financeiroStats.saldo.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 glass-panel flex flex-col justify-center">
              <span className="text-[10px] text-white/40 font-bold uppercase tracking-widest flex items-center">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400 mr-1.5" /> Margem Salva
              </span>
              <div className="font-mono text-xl font-bold text-emerald-400 mt-2">
                {financeiroStats.taxaEconomia.toFixed(1)}% economizado
              </div>
            </div>
          </div>

          {/* Transactions List */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 glass-panel">
            <span className="text-xs font-bold text-white block mb-4 uppercase tracking-wider">Itemização de Lançamentos No Período ({filteredLancamentos.length})</span>
            {filteredLancamentos.length === 0 ? (
              <div className="text-xs text-white/45 text-center py-8">Nenhuma transação efetuada sob os filtros escolhidos.</div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {filteredLancamentos.map(l => (
                  <div key={l.id} className="bg-black/20 hover:bg-white/5 transition-colors border border-white/5 rounded-xl p-3 flex justify-between items-center text-xs">
                    <div className="space-y-0.5">
                      <span className="font-semibold text-white block">{l.descricao}</span>
                      <div className="font-mono text-[9px] text-white/40 flex items-center space-x-2">
                        <span>{l.data}</span>
                        <span className="h-2 w-px bg-white/10" />
                        <span>Portador: {l.responsavel}</span>
                      </div>
                    </div>
                    <span className={`font-mono font-bold ${l.tipo === '+' ? 'text-[#3B82F6]' : 'text-[#FF3B8E]'}`}>
                      {l.tipo}R$ {l.valor.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2) CATEGORIAS */}
      {activeSubTab === 'categorias' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Onde Gastamos */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 glass-panel space-y-4">
              <span className="text-xs font-bold text-[#FF3B8E] flex items-center uppercase tracking-wider">
                <ArrowDownRight className="w-4 h-4 mr-1.5 text-[#FF3B8E]" />
                Onde Gastamos (Despesas por Categoria)
              </span>
              
              {categoriasAggregate.spendsList.length === 0 ? (
                <div className="text-xs text-white/45 text-center py-6">Sem estatísticas de despesa registradas.</div>
              ) : (
                <div className="space-y-3.5">
                  {categoriasAggregate.spendsList.map(cat => (
                    <div key={cat.id} className="space-y-1 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-white font-medium flex items-center">
                          <span className="w-2.5 h-2.5 rounded-full mr-2" style={{ backgroundColor: cat.cor }} />
                          {cat.nome}
                        </span>
                        <div className="font-mono text-white/50">
                          <span className="text-[#FF3B8E] font-bold mr-1.5">R$ {cat.valor.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                          ({cat.percentual.toFixed(1)}%)
                        </div>
                      </div>
                      <div className="h-1.5 w-full bg-black/40 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${cat.percentual}%`, backgroundColor: cat.cor }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Onde Economizamos */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 glass-panel space-y-4">
              <span className="text-xs font-bold text-[#3B82F6] flex items-center uppercase tracking-wider">
                <ArrowUpRight className="w-4 h-4 mr-1.5 text-[#3B82F6]" />
                Origem das Receitas (Entradas por Categoria)
              </span>
              
              {categoriasAggregate.incomesList.length === 0 ? (
                <div className="text-xs text-white/45 text-center py-6">Sem estatísticas de receita registradas.</div>
              ) : (
                <div className="space-y-3.5">
                  {categoriasAggregate.incomesList.map(cat => (
                    <div key={cat.id} className="space-y-1 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-white font-medium flex items-center">
                          <span className="w-2.5 h-2.5 rounded-full mr-2" style={{ backgroundColor: cat.cor }} />
                          {cat.nome}
                        </span>
                        <div className="font-mono text-white/50">
                          <span className="text-[#3B82F6] font-bold mr-1.5">R$ {cat.valor.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                          ({cat.percentual.toFixed(1)}%)
                        </div>
                      </div>
                      <div className="h-1.5 w-full bg-black/40 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${cat.percentual}%`, backgroundColor: cat.cor }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Core insights */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 glass-panel grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div className="flex items-start space-x-3.5">
              <div className="p-2.5 rounded-xl bg-[#FF3B8E]/10 border border-[#FF3B8E]/20 text-[#FF3B8E]">
                <ArrowDownRight className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-white/40 uppercase block font-bold">Maior Ralo de Caixa (Foco de controle)</span>
                <span className="text-sm font-semibold text-white mt-1 block">
                  {categoriasAggregate.topSpender ? `${categoriasAggregate.topSpender.nome} • R$ ${categoriasAggregate.topSpender.valor.toLocaleString('pt-BR', {minimumFractionDigits: 2})}` : 'Nenhum'}
                </span>
                <p className="text-[10px] text-white/40 mt-1">Este setor representa o maior volume de saída.</p>
              </div>
            </div>

            <div className="flex items-start space-x-3.5">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <ArrowUpRight className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-white/40 uppercase block font-bold">Setor de Economia e Foco Líquido</span>
                <span className="text-sm font-semibold text-white mt-1 block">
                  {categoriasAggregate.lowestSpender ? `${categoriasAggregate.lowestSpender.nome} • R$ ${categoriasAggregate.lowestSpender.valor.toLocaleString('pt-BR', {minimumFractionDigits: 2})}` : 'Nenhum'}
                </span>
                <p className="text-[10px] text-white/40 mt-1">Este setor de custos é o mais contido da casa.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3) PATRIMÔNIO */}
      {activeSubTab === 'patrimonio' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center md:col-span-1">
              <span className="text-[10px] text-white/40 block font-bold tracking-widest uppercase">Patrimônio Consolidado</span>
              <h5 className="font-mono text-xl font-bold text-pink-400 mt-2">
                R$ {patrimonioStats.patrimonioConsolidado.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
              </h5>
              <p className="text-[9px] text-white/30 mt-1.5 font-mono">
                Dinheiro ({patrimonioStats.saldoDisponivel.toLocaleString('pt-BR', {maximumFractionDigits: 0})}) + 
                Caixinhas ({patrimonioStats.totalCaixinhas.toLocaleString('pt-BR', {maximumFractionDigits: 0})}) + 
                Investimentos ({patrimonioStats.totalCustodiaInvest.toLocaleString('pt-BR', {maximumFractionDigits: 0})})
              </p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
              <span className="text-[10px] text-white/40 block font-bold tracking-widest uppercase">Disponível em Contas</span>
              <h5 className="font-mono text-xl font-bold text-white mt-2">
                R$ {patrimonioStats.saldoDisponivel.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
              </h5>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
              <span className="text-[10px] text-white/40 block font-bold tracking-widest uppercase">Guardado nas Caixinhas</span>
              <h5 className="font-mono text-xl font-bold text-[#3B82F6] mt-2">
                R$ {patrimonioStats.totalCaixinhas.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
              </h5>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
              <span className="text-[10px] text-white/40 block font-bold tracking-widest uppercase font-sans">Aplicações Financeiras</span>
              <h5 className="font-mono text-xl font-bold text-emerald-400 mt-2">
                R$ {patrimonioStats.totalCustodiaInvest.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
              </h5>
            </div>
          </div>

          {/* Patrimônio Chronological Evolution */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 glass-panel space-y-4">
            <span className="text-xs font-bold text-white uppercase block tracking-wider">Evolução Patrimonial Estimada (Últimos 6 meses)</span>
            
            <div className="space-y-3.5 pt-2">
              {patrimonioStats.evolucaoMeses.map((month, index) => {
                // Find previous month if index is not first
                const prev = index > 0 ? patrimonioStats.evolucaoMeses[index - 1].patrimonio : month.patrimonio;
                const change = month.patrimonio - prev;
                return (
                  <div key={month.mes} className="flex items-center justify-between font-mono text-xs hover:bg-white/5 p-2 rounded-xl transition-colors">
                    <span className="text-white/60 font-medium font-sans">{month.mes}</span>
                    <div className="flex items-center space-x-6">
                      <span className="text-white font-bold">R$ {month.patrimonio.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded ${change >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-[#FF3B8E]'}`}>
                        {change >= 0 ? '+' : ''}{change.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 4) DÍZIMO */}
      {activeSubTab === 'dizimo' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-center text-center">
              <span className="text-[10px] text-white/40 uppercase font-bold tracking-widest">Total Priscilado Dízimo</span>
              <div className="font-mono text-xl font-bold text-pink-400 mt-2">
                R$ {dizimoStats.totalDizimoPago.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-center text-center">
              <span className="text-[10px] text-white/40 uppercase font-bold tracking-widest">Alvo Dízimo Ideal (10%)</span>
              <div className="font-mono text-xl font-bold text-[#3B82F6] mt-2">
                R$ {dizimoStats.dizimoEsperado.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-center text-center">
              <span className="text-[10px] text-white/40 uppercase font-bold tracking-widest">Ajuste de Saldo Pendente</span>
              <div className={`font-mono text-xl font-bold mt-2 ${dizimoStats.dizimoDiferencaPendente <= 1 ? 'text-emerald-400' : 'text-red-400 animate-pulse'}`}>
                R$ {dizimoStats.dizimoDiferencaPendente.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Split por Membro */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 glass-panel space-y-4">
              <span className="text-xs font-bold text-white uppercase block">Dízimo Realizado Por Usuário</span>
              <div className="space-y-3.5 pt-2 text-xs font-mono">
                {Object.entries(dizimoStats.porMembro).map(([membro, valor]) => {
                  const numValue = Number(valor);
                  const percentage = dizimoStats.totalDizimoPago > 0 ? (numValue / dizimoStats.totalDizimoPago) * 100 : 0;
                  return (
                    <div key={membro} className="space-y-1">
                      <div className="flex justify-between font-sans">
                        <span className="font-semibold text-white">{membro}</span>
                        <span className="text-pink-400 font-bold">
                          R$ {numValue.toLocaleString('pt-BR', {minimumFractionDigits: 2})} ({percentage.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-black/40 rounded-full overflow-hidden">
                        <div className="h-full rounded-full bg-[#FF3B8E]" style={{ width: `${percentage}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Dízimo Logs History */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 glass-panel space-y-4">
              <span className="text-xs font-bold text-white uppercase block">Histórico de Devoluções</span>
              {dizimoStats.dizimoLancamentos.length === 0 ? (
                <div className="text-xs text-white/45 text-center py-8">Nenhum lançamento de dízimo encontrado.</div>
              ) : (
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1 text-xs">
                  {dizimoStats.dizimoLancamentos.map(dl => (
                    <div key={dl.id} className="bg-black/20 border border-white/5 p-2 rounded-xl flex justify-between">
                      <div>
                        <span className="font-semibold text-white block">{dl.descricao}</span>
                        <span className="font-mono text-[9px] text-white/40">{dl.data} • Responsável: {dl.responsavel}</span>
                      </div>
                      <span className="font-mono font-bold text-pink-400">R$ {dl.valor.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5) CONTAS A PAGAR */}
      {activeSubTab === 'contas' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
              <span className="text-[10px] text-white/40 uppercase font-bold tracking-widest block">Compromissos Vencidos</span>
              <h5 className="font-mono text-xl font-bold text-[#FF3B8E] mt-2">
                R$ {contasStats.somaVencidas.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
              </h5>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
              <span className="text-[10px] text-white/40 uppercase font-bold tracking-widest block">Próximos Vencimentos</span>
              <h5 className="font-mono text-xl font-bold text-[#3B82F6] mt-2">
                R$ {contasStats.somaFuturas.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
              </h5>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
              <span className="text-[10px] text-white/40 uppercase font-bold tracking-widest block">Contas Liquidadas/Pagas</span>
              <h5 className="font-mono text-xl font-bold text-emerald-400 mt-2">
                R$ {contasStats.somaPagas.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
              </h5>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 glass-panel space-y-4">
            <span className="text-xs font-bold text-white uppercase block">Auditoria de Contas Pendentes</span>
            {contasStats.pendentes.length === 0 ? (
              <div className="text-xs text-white/45 text-center py-6">Excelente! Nenhuma conta pendente indexada no momento.</div>
            ) : (
              <div className="overflow-x-auto text-xs">
                <table className="w-full text-left text-xs divide-y divide-white/5">
                  <thead>
                    <tr className="text-white/40 uppercase text-[9px] font-mono font-bold">
                      <th className="pb-2">Credor / Conta</th>
                      <th className="pb-2 text-center">Vencimento</th>
                      <th className="pb-2 text-right">Valor base</th>
                      <th className="pb-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono">
                    {contasStats.pendentes.map(p => (
                      <tr key={p.id} className="hover:bg-white/5">
                        <td className="py-2.5 font-sans font-semibold text-white">{p.nome}</td>
                        <td className="py-2.5 text-center">{p.proximoVencimento}</td>
                        <td className="py-2.5 text-right text-pink-400 font-bold">R$ {p.valorBase.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</td>
                        <td className="py-2.5 text-center">
                          <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${p.proximoVencimento < new Date().toISOString().split('T')[0] ? 'bg-red-500/15 text-red-400 animate-pulse' : 'bg-blue-500/15 text-blue-400'}`}>
                            {p.proximoVencimento < new Date().toISOString().split('T')[0] ? 'VENCIDA' : 'FUTURA'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 6) COMBUSTÍVEL */}
      {activeSubTab === 'combustivel' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
              <span className="text-[10px] text-white/40 font-bold tracking-widest block font-sans">VALOR TOTAL EM COMBUSTÍVEL</span>
              <h5 className="font-mono text-xl font-bold text-pink-400 mt-2">
                R$ {combustivelStats.totalRefuelSpent.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
              </h5>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
              <span className="text-[10px] text-white/40 font-bold tracking-widest block font-sans">EFICIÊNCIA DE CUSTO VEICULAR</span>
              <h5 className="font-mono text-xl font-bold text-blue-400 mt-2">
                {combustivelStats.custoPorKm > 0 ? `R$ ${combustivelStats.custoPorKm.toFixed(2)} / KM` : 'N/A (Faltam medições KM)'}
              </h5>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 glass-panel space-y-4">
            <span className="text-xs font-bold text-white uppercase block">Histórico de Abastecimentos com KM</span>
            {combustivelStats.refuelLancamentos.length === 0 ? (
              <div className="text-xs text-white/45 text-center py-6">Nenhum abastecimento mapeado com KM do veículo.</div>
            ) : (
              <div className="space-y-2 text-xs font-mono max-h-52 overflow-y-auto pr-1">
                {combustivelStats.refuelLancamentos.map(rl => (
                  <div key={rl.id} className="bg-black/25 border border-white/5 p-2 rounded-xl flex justify-between items-center">
                    <div>
                      <span className="font-semibold text-white font-sans block">{rl.descricao}</span>
                      <span className="text-[9px] text-white/40">{rl.data} • Registrado {rl.carroKm} KM</span>
                    </div>
                    <span className="font-bold text-[#FF3B8E]">R$ {rl.valor.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
