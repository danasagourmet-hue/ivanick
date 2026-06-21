import React, {useState, useMemo} from 'react';
import {CreditCard, Plus, Trash2, Calendar, Sparkles, Check, DollarSign, ArrowDown, ListFilter, AlertCircle, ShoppingBag} from 'lucide-react';
import {CartaoCredito, Lancamento, Responsavel, Categoria} from '../types';
import {db} from '../services/db';

interface CartoesTabProps {
  cartoes: CartaoCredito[];
  categories: Categoria[];
  responsavel: Responsavel;
  onRefresh: () => void;
}

export const CartoesTab: React.FC<CartoesTabProps> = ({
  cartoes,
  categories,
  responsavel,
  onRefresh,
}) => {
  const [showAddCard, setShowAddCard] = useState(false);
  const [showAddPurchase, setShowAddPurchase] = useState(false);

  // New Card State
  const [cardNome, setCardNome] = useState('');
  const [limiteTotal, setLimiteTotal] = useState('');
  const [limiteDisponivel, setLimiteDisponivel] = useState('');
  const [fechamento, setFechamento] = useState('5');
  const [vencimento, setVencimento] = useState('15');

  // Purchase State
  const [selectedCardId, setSelectedCardId] = useState('');
  const [compraDescricao, setCompraDescricao] = useState('');
  const [valorTotal, setValorTotal] = useState('');
  const [numParcelas, setNumParcelas] = useState('1');
  const [selectedCatId, setSelectedCatId] = useState('');
  const [compraData, setCompraData] = useState(() => new Date().toISOString().split('T')[0]);
  const [compraResponsavel, setCompraResponsavel] = useState<Responsavel>(responsavel);

  // Stats
  const totalLimites = useMemo(() => {
    return cartoes.reduce((acc, c) => acc + c.limiteTotal, 0);
  }, [cartoes]);

  const totalDisponivel = useMemo(() => {
    return cartoes.reduce((acc, c) => acc + c.limiteDisponivel, 0);
  }, [cartoes]);

  const totalGasto = totalLimites - totalDisponivel;

  // Handle Add Card
  const handleSaveCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardNome || !limiteTotal) return;

    const limitVal = parseFloat(limiteTotal);
    const availVal = parseFloat(limiteDisponivel || limiteTotal);

    const newCard: CartaoCredito = {
      id: `card-${Date.now()}`,
      nome: cardNome,
      limiteTotal: limitVal,
      limiteDisponivel: availVal,
      fechamento: parseInt(fechamento),
      vencimento: parseInt(vencimento)
    };

    db.saveCartao(newCard, responsavel);
    
    // Clean
    setCardNome('');
    setLimiteTotal('');
    setLimiteDisponivel('');
    setFechamento('5');
    setVencimento('15');
    setShowAddCard(false);
    onRefresh();
  };

  // Delete Card
  const handleDeleteCard = (id: string) => {
    if (confirm('Deseja excluir as configurações deste cartão de crédito? Isso não afetará os lançamentos já gerados.')) {
      db.deleteCartao(id, responsavel);
      onRefresh();
    }
  };

  // Helper to add months to date
  const addMonthsToDate = (dateStr: string, months: number): string => {
    const d = new Date(dateStr + 'T00:00:00');
    d.setMonth(d.getMonth() + months);
    
    const year = d.getFullYear();
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Handle Installments Generation (Compra Parcelada)
  const handleSavePurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCardId || !compraDescricao || !valorTotal) return;

    const card = cartoes.find(c => c.id === selectedCardId);
    if (!card) return;

    const totalVal = parseFloat(valorTotal);
    const n = parseInt(numParcelas || '1');
    const installmentVal = parseFloat((totalVal / n).toFixed(2));

    // Save transaction for each installment
    for (let i = 1; i <= n; i++) {
      const dueDateForInstallment = addMonthsToDate(compraData, i - 1);
      
      const newLanc: Lancamento = {
        id: `lanc-card-${card.id}-${Date.now()}-${i}`,
        tipo: '-',
        valor: installmentVal,
        descricao: `${compraDescricao} (${i}/${n})`,
        categoriaId: selectedCatId || 'cat-out',
        subcategoriaId: 'sub-gen',
        responsavel: compraResponsavel,
        data: dueDateForInstallment,
        pago: true, // credit card expense is recorded on card
        observacao: `Fatura Cartão: ${card.nome} • Parcela ${i} de ${n}`,
        criadoEm: new Date().toISOString(),
        atualizadoEm: new Date().toISOString()
      };

      db.saveLancamento(newLanc, compraResponsavel);
    }

    // Deduct total purchase cost from Credit Card Available Limit
    const updatedCard: CartaoCredito = {
      ...card,
      limiteDisponivel: Math.max(0, card.limiteDisponivel - totalVal)
    };
    db.saveCartao(updatedCard, compraResponsavel);

    // Reset Form
    setCompraDescricao('');
    setValorTotal('');
    setNumParcelas('1');
    setSelectedCatId('');
    setShowAddPurchase(false);
    onRefresh();

    alert(`Sucesso! ${n} parcelas registradas automaticamente nas faturas futuras do cartão ${card.nome}.`);
  };

  return (
    <div className="space-y-6">
      
      {/* Cards Limit Meters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-5 flex flex-col justify-center glass-panel">
          <span className="text-[10px] text-white/40 uppercase font-bold tracking-widest flex items-center">
            <CreditCard className="w-3.5 h-3.5 text-[#3B82F6] mr-1.5" />
            Limite Total Integrado
          </span>
          <div className="font-mono text-2xl font-semibold text-white mt-1">
            R$ {totalLimites.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
          </div>
          <p className="text-[10px] text-white/40 mt-1">Soma de limites de todos os cartões cadastrados</p>
        </div>

        <div className="bg-white/5 backdrop-blur-xl border border-white/10 border-l-4 border-l-[#3B82F6] rounded-2xl p-5 flex flex-col justify-center glass-panel">
          <span className="text-[10px] text-white/40 uppercase font-bold tracking-widest flex items-center">
            <Check className="w-3.5 h-3.5 text-emerald-400 mr-1.5" />
            Limite Disponível Real
          </span>
          <div className="font-mono text-2xl font-semibold text-emerald-400 mt-1">
            R$ {totalDisponivel.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
          </div>
          <p className="text-[10px] text-emerald-400/70 mt-1">Margem de segurança para novas compras</p>
        </div>

        <div className="bg-white/5 backdrop-blur-xl border border-white/10 border-l-4 border-l-[#FF3B8E] rounded-2xl p-5 flex flex-col justify-center glass-panel-neon-pink">
          <span className="text-[10px] text-pink-400 uppercase font-bold tracking-widest flex items-center">
            <ShoppingBag className="w-3.5 h-3.5 text-[#FF3B8E] mr-1.5" />
            Fatura Consolidada Prevista
          </span>
          <div className="font-mono text-2xl font-semibold text-pink-400 mt-1">
            R$ {totalGasto.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
          </div>
          <p className="text-[10px] text-pink-400/70 mt-1">Diferença de limite em uso pelos cartões</p>
        </div>

      </div>

      {/* Main Grid Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* Left: Cards List */}
        <div className="lg:col-span-7 bg-white/5 border border-white/10 rounded-2xl p-5 glass-panel space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-white/5">
            <div>
              <h3 className="text-sm font-semibold text-white tracking-tight">Cartões de Crédito Configurados</h3>
              <p className="text-[10px] text-white/40">Fatura mensal e fatiamento automático de limites</p>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={() => setShowAddCard(!showAddCard)}
                className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-full py-1.5 px-3.5 text-[10px] font-extrabold uppercase tracking-wide text-white transition-all flex items-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Novo Cartão</span>
              </button>
              
              <button
                onClick={() => setShowAddPurchase(!showAddPurchase)}
                className="bg-gradient-to-r from-[#FF3B8E] to-[#3B82F6] text-white text-[10px] uppercase font-extrabold tracking-widest rounded-full py-1.5 px-3.5 hover:scale-[1.02] active:scale-95 transition-all flex items-center space-x-1.5 shadow-[0_0_15px_rgba(255,59,142,0.25)]"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Lançar Parcelado</span>
              </button>
            </div>
          </div>

          {cartoes.length === 0 ? (
            <div className="text-xs text-center text-white/45 py-12">Nenhum cartão configurado ainda. Insira acima.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {cartoes.map(card => {
                const usedLimit = card.limiteTotal - card.limiteDisponivel;
                const percentUsed = card.limiteTotal > 0 ? (usedLimit / card.limiteTotal) * 100 : 0;
                
                return (
                  <div key={card.id} className="bg-black/30 border border-white/5 rounded-xl p-4 space-y-4 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-[#3B82F6]/5 to-[#FF3B8E]/5 blur-lg rounded-full pointer-events-none" />
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="font-bold text-sm text-white block">{card.nome}</span>
                        <div className="text-[9px] text-white/40 font-mono mt-1 flex uppercase space-x-2">
                          <span>Fechamento: Dia {card.fechamento}</span>
                          <span className="h-2.5 w-px bg-white/10" />
                          <span>Vencimento: Dia {card.vencimento}</span>
                        </div>
                      </div>
                      
                      <button
                        onClick={() => handleDeleteCard(card.id)}
                        className="text-white/20 hover:text-red-400 p-1 rounded-md transition-colors"
                        title="Deletar este cartão"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-mono">
                        <span className="text-white/40">Utilizado</span>
                        <span className="text-white font-semibold">
                          R$ {usedLimit.toLocaleString('pt-BR', {minimumFractionDigits: 2})} / R$ {card.limiteTotal.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-black/40 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full bg-gradient-to-r from-[#FF3B8E] to-[#3B82F6] transition-all`} 
                          style={{width: `${percentUsed}%`}} 
                        />
                      </div>
                      <div className="flex justify-between text-[9px] text-white/40 font-mono pt-0.5">
                        <span>Disponível</span>
                        <span className="text-[#3B82F6] font-bold">R$ {card.limiteDisponivel.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right side forms */}
        <div className="lg:col-span-5 space-y-5">
          
          {/* Add Credit Card Form */}
          {showAddCard && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 glass-panel space-y-4 animate-fade-in">
              <span className="text-xs font-bold text-gradient-pink block uppercase tracking-wider">CONFIGURAR CARTÃO DE CRÉDITO</span>
              <form onSubmit={handleSaveCard} className="space-y-3 text-xs">
                <div>
                  <label className="block text-[10px] text-white/40 uppercase mb-1">Nome do Cartão (Bandeira / Banco)</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Nubank Black, XP Visa"
                    value={cardNome}
                    onChange={e => setCardNome(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white focus:outline-none focus:border-[#FF3B8E]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-white/40 uppercase mb-1">Limite do Cartão (R$)</label>
                    <input
                      type="number"
                      required
                      placeholder="5000"
                      value={limiteTotal}
                      onChange={e => {
                        setLimiteTotal(e.target.value);
                        if (!limiteDisponivel) setLimiteDisponivel(e.target.value);
                      }}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white font-mono focus:outline-none focus:border-[#FF3B8E]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-white/40 uppercase mb-1">Disponível Atualmente</label>
                    <input
                      type="number"
                      placeholder="Disponível"
                      value={limiteDisponivel}
                      onChange={e => setLimiteDisponivel(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white font-mono focus:outline-none focus:border-[#FF3B8E]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-white/40 uppercase mb-1">Fechamento (Dia)</label>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      placeholder="5"
                      value={fechamento}
                      onChange={e => setFechamento(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white font-mono focus:outline-none focus:border-[#FF3B8E]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-white/40 uppercase mb-1">Vencimento (Dia)</label>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      placeholder="15"
                      value={vencimento}
                      onChange={e => setVencimento(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white font-mono focus:outline-none focus:border-[#FF3B8E]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#3B82F6] hover:bg-[#3B82F6]/90 text-white font-bold py-2 rounded-xl uppercase tracking-wider transition-all"
                >
                  Confirmar Cartão
                </button>
              </form>
            </div>
          )}

          {/* New Installment Purchase Form */}
          {showAddPurchase && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 glass-panel space-y-4 animate-fade-in">
              <span className="text-xs font-bold text-gradient-pink block uppercase tracking-wider flex items-center">
                <Sparkles className="w-3.5 h-3.5 mr-1.5 text-[#FF3B8E] animate-pulse" />
                LANÇAR COMPRA PARCELADA NO CARTÃO
              </span>
              
              {cartoes.length === 0 ? (
                <div className="text-xs text-white/45 text-center">Cadastre um cartão antes de lançar parcelamentos.</div>
              ) : (
                <form onSubmit={handleSavePurchase} className="space-y-3.5 text-xs">
                  <div>
                    <label className="block text-[10px] text-white/40 uppercase mb-1">Selecionar Cartão de Crédito</label>
                    <select
                      required
                      value={selectedCardId}
                      onChange={e => setSelectedCardId(e.target.value)}
                      className="w-full bg-slate-900 border border-white/10 rounded-xl py-2 px-3 text-white focus:outline-none focus:border-[#FF3B8E]"
                    >
                      <option value="">Selecione um cartão</option>
                      {cartoes.map(c => (
                        <option key={c.id} value={c.id}>{c.nome} (Disp: R$ {c.limiteDisponivel})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] text-white/40 uppercase mb-1">Descrição Comercial</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Passagem Aérea POA, Geladeira"
                      value={compraDescricao}
                      onChange={e => setCompraDescricao(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white focus:outline-none focus:border-[#FF3B8E]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-white/40 uppercase mb-1">Valor Total (R$)</label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        placeholder="Ex: 1200,00"
                        value={valorTotal}
                        onChange={e => setValorTotal(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white font-mono text-pink-400 font-bold focus:outline-none focus:border-[#FF3B8E]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-white/40 uppercase mb-1">Parcelas (Vezes)</label>
                      <select
                        value={numParcelas}
                        onChange={e => setNumParcelas(e.target.value)}
                        className="w-full bg-slate-900 border border-white/10 rounded-xl py-2 px-3 text-white font-mono focus:outline-none focus:border-[#FF3B8E]"
                      >
                        {[1, 2, 3, 4, 5, 6, 10, 12, 18, 24].map(num => (
                          <option key={num} value={num}>{num}x s/ juros</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-white/40 uppercase mb-1">Categoria Contábil</label>
                      <select
                        value={selectedCatId}
                        onChange={e => setSelectedCatId(e.target.value)}
                        className="w-full bg-slate-900 border border-white/10 rounded-xl py-2 px-3 text-white focus:outline-none focus:border-[#FF3B8E]"
                      >
                        <option value="">Selecione categoria</option>
                        {categories.filter(c => c.tipo !== '+').map(cat => (
                          <option key={cat.id} value={cat.id}>{cat.nome}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] text-white/40 uppercase mb-1">Data Primeira Fatura</label>
                      <input
                        type="date"
                        required
                        value={compraData}
                        onChange={e => setCompraData(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-xl py-1.5 px-3 text-white focus:outline-none focus:border-[#FF3B8E]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-white/40 uppercase mb-1">Portador da Compra</label>
                      <select
                        value={compraResponsavel}
                        onChange={e => setCompraResponsavel(e.target.value as any)}
                        className="w-full bg-slate-900 border border-white/10 rounded-xl py-2 px-3 text-white focus:outline-none focus:border-[#FF3B8E]"
                      >
                        <option value="F">Familiar (Geral)</option>
                        <option value="I">Ivan</option>
                        <option value="V">Verônica</option>
                        <option value="N">Nicoli</option>
                      </select>
                    </div>
                    <div className="flex items-end">
                      <button
                        type="submit"
                        className="w-full bg-gradient-to-r from-[#FF3B8E] to-[#3B82F6] text-white font-extrabold uppercase py-2.5 rounded-xl text-[10px] tracking-wider transition-all"
                      >
                        Confirmar Parcelas
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Quick Notice Card */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 glass-panel flex items-start space-x-3 text-xs text-white/60">
            <AlertCircle className="w-5 h-5 text-[#3B82F6] shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-white block">Como funciona o parcelamento automático?</span>
              <p className="mt-1 leading-relaxed">
                Ao registrar uma compra parcelada, o sistema divide o valor total pelo número de parcelas escolhidas e autogera sequencialmente os lançamentos para cada mês futuro correspondente, facilitando a visualização exata do fluxo de caixa previsível.
              </p>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
