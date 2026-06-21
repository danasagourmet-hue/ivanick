/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useState, useEffect} from 'react';
import {Plus, Trash, Sparkles, PlusCircle, Check, Loader, Calendar as CalendarIcon, Volume2, HelpCircle} from 'lucide-react';
import {Categoria, Subcategoria, Lancamento, Responsavel, Caixinha} from '../types';
import {db} from '../services/db';
import AIAssistant from './AIAssistant';

interface FinanceFormProps {
  categories: Categoria[];
  subcategories: Subcategoria[];
  caixinhas: Caixinha[];
  initialLancamento?: Lancamento;
  onSave: (lanc: Lancamento, clearForm: boolean) => void;
  onCancel: () => void;
  currentResponsavel: string;
}

export default function FinanceForm({
  categories,
  subcategories,
  caixinhas,
  initialLancamento,
  onSave,
  onCancel,
  currentResponsavel,
}: FinanceFormProps) {
  // State for active entry tab/mode
  const [activeTab, setActiveTab] = useState<'manual' | 'voz'>('manual');

  // Core Form State
  const [tipo, setTipo] = useState<'+' | '-'>('-');
  const [valor, setValor] = useState<string>('');
  const [descricao, setDescricao] = useState<string>('');
  const [categoriaId, setCategoriaId] = useState<string>('');
  const [subcategoriaId, setSubcategoriaId] = useState<string>('');
  const [responsavel, setResponsavel] = useState<Responsavel>('F');
  const [pagoEm, setPagoEm] = useState<string>(new Date().toISOString().split('T')[0]);
  const [observacao, setObservacao] = useState<string>('');
  
  // Advanced features state
  const [vincularPessoa, setVincularPessoa] = useState<string>('');
  const [usarCaixinhaId, setUsarCaixinhaId] = useState<string>('');
  const [carroKm, setCarroKm] = useState<string>('');
  const [isLancarOutro, setIsLancarOutro] = useState<boolean>(false);

  // Toggle state to open discrete blocks
  const [showObsInput, setShowObsInput] = useState<boolean>(false);

  // IA helper states
  const [isAiPredicting, setIsAiPredicting] = useState<boolean>(false);
  const [aiTip, setAiTip] = useState<string | null>(null);

  // In-line categorisation creators
  const [isCreatingCat, setIsCreatingCat] = useState<boolean>(false);
  const [newCatNome, setNewCatNome] = useState<string>('');
  const [newCatCor, setNewCatCor] = useState<string>('#E2E8F0');

  const [isCreatingSub, setIsCreatingSub] = useState<boolean>(false);
  const [newSubNome, setNewSubNome] = useState<string>('');

  // Hydrate initial data if in Edit Mode
  useEffect(() => {
    if (initialLancamento) {
      setTipo(initialLancamento.tipo);
      setValor(initialLancamento.valor.toString());
      setDescricao(initialLancamento.descricao);
      setCategoriaId(initialLancamento.categoriaId);
      setSubcategoriaId(initialLancamento.subcategoriaId);
      setResponsavel(initialLancamento.responsavel);
      setPagoEm(initialLancamento.data);
      setObservacao(initialLancamento.observacao || '');
      setVincularPessoa(initialLancamento.vincularPessoa || '');
      setUsarCaixinhaId(initialLancamento.usarCaixinhaId || '');
      setCarroKm(initialLancamento.carroKm ? initialLancamento.carroKm.toString() : '');
      if (initialLancamento.observacao) {
        setShowObsInput(true);
      }
    } else {
      if (['I', 'V', 'N', 'F'].includes(currentResponsavel)) {
        setResponsavel(currentResponsavel as Responsavel);
      }
    }
  }, [initialLancamento, currentResponsavel]);

  // Run AI helper category predictor when description finishes typing (on blur)
  const handleDescriptionBlur = async () => {
    if (descricao.trim().length < 3 || isAiPredicting || initialLancamento) return;
    setIsAiPredicting(true);
    setAiTip(null);
    try {
      const res = await fetch('/api/ai/categorize', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          descricao,
          valor: parseFloat(valor) || 0,
          tipo,
          categorias: categories,
          subcategorias: subcategories,
        }),
      });

      if (res.ok) {
        const pred = await res.json();
        if (pred.categoriaId) {
          setCategoriaId(pred.categoriaId);
        }
        if (pred.subcategoriaId) {
          setSubcategoriaId(pred.subcategoriaId);
        }
        if (pred.justificativa) {
          setAiTip(pred.justificativa);
        }
      }
    } catch (e) {
      console.warn('AI suggestions offline:', e);
    } finally {
      setIsAiPredicting(false);
    }
  };

  // Filtered subcategories
  const filteredSubcategories = subcategories.filter(s => s.categoriaId === categoriaId);

  // Auto assign default category if none chosen
  useEffect(() => {
    if (!categoriaId && categories.length > 0) {
      const firstCat = categories.find(c => c.tipo === tipo || c.tipo === 'ambos');
      if (firstCat) {
        setCategoriaId(firstCat.id);
      }
    }
  }, [tipo, categories]);

  // Check if chosen category triggers fuel mileage
  const isCombustivelActive = () => {
    const activeSub = subcategories.find(s => s.id === subcategoriaId);
    return activeSub && activeSub.nome.toLowerCase().includes('combustível');
  };

  // Check if debt keyword triggers linking person
  const isDividaOuEmprestimo = () => {
    const descLower = descricao.toLowerCase();
    const selectedCatObj = categories.find(c => c.id === categoriaId);
    const selectedSubObj = subcategories.find(s => s.id === subcategoriaId);
    const catName = selectedCatObj?.nome.toLowerCase() || '';
    const subName = selectedSubObj?.nome.toLowerCase() || '';
    
    const keywords = ['dívida', 'divida', 'empréstimo', 'emprestimo', 'emprestar', 'ajuda', 'devedor', 'credo', 'cobrança', 'cobrar', 'emprestei', 'devo', 'acerto', 'pago a', 'recebido de'];
    return keywords.some(k => descLower.includes(k) || catName.includes(k) || subName.includes(k));
  };

  // Check if caixinha subcategory matches
  const isCaixinhaSelected = () => {
    const activeSub = subcategories.find(s => s.id === subcategoriaId);
    const activeCat = categories.find(c => c.id === categoriaId);
    return (
      (activeSub && activeSub.nome.toLowerCase().includes('caixinha')) ||
      (activeCat && activeCat.nome.toLowerCase().includes('caixinha'))
    );
  };

  // Create inline custom category
  const handleAddNewCategory = () => {
    if (!newCatNome.trim()) return;
    const newId = `cat-custom-${Date.now()}`;
    const newCat: Categoria = {
      id: newId,
      nome: newCatNome,
      tipo: tipo,
      cor: newCatCor,
    };
    db.saveCategoria(newCat, currentResponsavel);
    setCategoriaId(newId);
    setNewCatNome('');
    setIsCreatingCat(false);
  };

  // Create inline custom subcategory
  const handleAddNewSubcategory = () => {
    if (!newSubNome.trim() || !categoriaId) return;
    const newId = `sub-custom-${Date.now()}`;
    const newSub: Subcategoria = {
      id: newId,
      categoriaId: categoriaId,
      nome: newSubNome,
    };
    db.saveSubcategoria(newSub, currentResponsavel);
    setSubcategoriaId(newId);
    setNewSubNome('');
    setIsCreatingSub(false);
  };

  // Submit form payload
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const valFloat = parseFloat(valor);
    if (isNaN(valFloat) || valFloat <= 0) {
      alert('Insira um valor numérico válido maior que zero.');
      return;
    }
    if (!descricao.trim()) {
      alert('Preencha o campo de descrição.');
      return;
    }
    if (!categoriaId) {
      alert('Por favor, selecione uma categoria.');
      return;
    }

    const compiled: Lancamento = {
      id: initialLancamento?.id || `lanc-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      tipo,
      valor: valFloat,
      descricao: descricao.trim(),
      categoriaId,
      subcategoriaId: subcategoriaId || subcategories.find(s => s.categoriaId === categoriaId)?.id || '',
      responsavel,
      data: pagoEm,
      observacao: observacao.trim() || undefined,
      pago: true, 
      vincularPessoa: isDividaOuEmprestimo() && vincularPessoa.trim() ? vincularPessoa.trim() : undefined,
      usarCaixinhaId: isCaixinhaSelected() && usarCaixinhaId ? usarCaixinhaId : undefined,
      carroKm: isCombustivelActive() && carroKm ? parseInt(carroKm) : undefined,
      criadoEm: initialLancamento?.criadoEm || new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    };

    onSave(compiled, isLancarOutro);

    if (isLancarOutro) {
      setValor('');
      setDescricao('');
      setObservacao('');
      setVincularPessoa('');
      setCarroKm('');
      setUsarCaixinhaId('');
      setShowObsInput(false);
    }
  };

  // Callback for voice recognition (AIAssistant)
  const handleVoiceParsed = (parsed: any) => {
    if (parsed.tipo) setTipo(parsed.tipo);
    if (parsed.valor) setValor(parsed.valor.toString());
    if (parsed.descricao) setDescricao(parsed.descricao);
    if (parsed.categoriaId) setCategoriaId(parsed.categoriaId);
    if (parsed.subcategoriaId) setSubcategoriaId(parsed.subcategoriaId);
    if (parsed.responsavel) setResponsavel(parsed.responsavel);
    if (parsed.observacao) {
      setObservacao(parsed.observacao);
      setShowObsInput(true);
    }
    if (parsed.carroKm) setCarroKm(parsed.carroKm.toString());
    
    // Switch to manual mode so the user can verify fields and submit
    setActiveTab('manual');
    
    // Set a glowing alert tip
    setAiTip(`Voz interpretada! Revise os dados importados abaixo.`);
  };

  return (
    <div className="space-y-4 text-sm max-w-lg mx-auto">
      
      {/* Tab viewport switcher */}
      {activeTab === 'voz' ? (
        <div className="animate-fade-in py-1">
          <AIAssistant
            categorias={categories}
            subcategorias={subcategories}
            onResultParsed={handleVoiceParsed}
          />
        </div>
      ) : (
        <form id="finance-form" onSubmit={handleSubmit} className="space-y-4">
          
          {/* Símbolo (+/-) & Descrição & Valor Row */}
          <div className="flex items-center space-x-2 w-full">
            {/* Clickable symbol toggle before description */}
            <button
              title={tipo === '-' ? 'Lançar como Despesa. Toque para mudar para Receita.' : 'Lançar como Receita. Toque para mudar para Despesa.'}
              type="button"
              onClick={() => {
                setTipo(tipo === '-' ? '+' : '-');
                setCategoriaId(''); // reset to match new type
                setSubcategoriaId('');
              }}
              className={`w-12 h-12 flex items-center justify-center shrink-0 rounded-2xl font-bold font-mono text-lg border transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer ${
                tipo === '-'
                  ? 'bg-red-500/10 text-red-400 border-red-500/30 hover:bg-red-500/20 shadow-[0_0_12px_rgba(239,68,68,0.15)]'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20 shadow-[0_0_12px_rgba(16,185,129,0.15)]'
              }`}
            >
              {tipo}
            </button>

            {/* Description input */}
            <div className="flex-1">
              <input
                type="text"
                required
                placeholder="Descrição (ex: Compra Assaí, Pix)"
                value={descricao}
                onChange={e => setDescricao(e.target.value)}
                onBlur={handleDescriptionBlur}
                className="w-full bg-white/5 border border-white/10 focus:border-pink-500 focus:ring-1 focus:ring-pink-500/20 rounded-2xl py-3 px-4 focus:outline-none transition-colors text-white placeholder-white/20 font-medium"
              />
            </div>

            {/* Value input (R$) */}
            <div className="w-24 sm:w-28 shrink-0">
              <input
                type="number"
                step="0.01"
                required
                placeholder="0,00"
                value={valor}
                onChange={e => setValor(e.target.value)}
                className={`w-full bg-white/5 border border-white/10 focus:border-pink-500 focus:ring-1 focus:ring-pink-500/20 rounded-2xl py-3 px-3 text-center focus:outline-none transition-colors font-mono font-bold ${
                  tipo === '-' ? 'text-red-400' : 'text-emerald-400'
                }`}
              />
            </div>
          </div>

          {/* AI Suggestions tip */}
          {isAiPredicting ? (
            <div className="flex items-center space-x-2 text-xs text-blue-400 bg-blue-950/20 py-2 px-3 rounded-xl border border-blue-500/10 animate-pulse">
              <Loader className="w-3.5 h-3.5 animate-spin" />
              <span>Sugerindo categoria inteligente do Danasa...</span>
            </div>
          ) : aiTip ? (
            <div className="flex items-center justify-between text-xs text-pink-300 bg-pink-950/25 py-2 px-3 rounded-xl border border-pink-500/15 animate-fade-in">
              <div className="flex items-center space-x-1.5 min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-pink-500 shrink-0" />
                <span className="truncate">{aiTip}</span>
              </div>
              <button
                type="button"
                onClick={() => setAiTip(null)}
                className="text-[10px] text-gray-500 hover:text-gray-300 ml-1 shrink-0"
              >
                Dispensar
              </button>
            </div>
          ) : null}

          {/* ORIGEM (I V N F), CALENDÁRIO & OBS BUTTON ROW */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-black/20 p-2.5 border border-white/5 rounded-2xl">
            {/* Left alignment: Calendar and Origem badges */}
            <div className="flex items-center space-x-2">
              <div className="relative shrink-0" title="Alterar Data de Pagamento">
                <label className="w-9 h-9 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 active:scale-95 transition-all text-gray-300 hover:text-white cursor-pointer flex items-center justify-center">
                  <CalendarIcon className="w-4.5 h-4.5 text-pink-500" />
                  <input
                    type="date"
                    value={pagoEm}
                    onChange={e => setPagoEm(e.target.value)}
                    className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                    style={{ colorScheme: 'dark' }}
                  />
                </label>
              </div>

              {/* Responsive Badge Indicators for Spender/Origin */}
              <div className="flex space-x-1 shrink-0">
                {(['I', 'V', 'N', 'F'] as Responsavel[]).map(resp => {
                  const labelMap: Record<string, string> = {I: 'Ivan', V: 'Veronica', N: 'Nicoli', F: 'Família'};
                  const isSelected = responsavel === resp;
                  return (
                    <button
                      key={resp}
                      title={labelMap[resp]}
                      type="button"
                      onClick={() => setResponsavel(resp)}
                      className={`w-9 h-9 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center border ${
                        isSelected
                          ? 'bg-gradient-to-tr from-[#3B82F6]/25 to-[#FF3B8E]/25 text-pink-400 border-pink-500/40 shadow-[0_0_10px_rgba(255,59,142,0.15)] font-black scale-102'
                          : 'bg-black/30 text-gray-400 border-white/5 hover:text-gray-200 hover:bg-white/5'
                      }`}
                    >
                      {resp}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Display modified date in a gorgeous badge if not current day */}
            {pagoEm !== new Date().toISOString().split('T')[0] && (
              <div className="text-[10px] font-mono font-bold text-pink-400 bg-pink-500/10 border border-pink-500/20 px-2.5 py-1 rounded-xl shrink-0">
                Data: {pagoEm}
              </div>
            )}

            {/* Discrete Add Obs Button */}
            <button
              type="button"
              onClick={() => setShowObsInput(!showObsInput)}
              className={`px-3 py-1.5 h-9 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center space-x-1.5 ${
                showObsInput || observacao.trim()
                  ? 'bg-pink-500/10 text-pink-400 border-pink-500/30'
                  : 'bg-white/5 text-gray-400 border-white/10 hover:text-gray-200'
              }`}
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>Obs</span>
            </button>
          </div>

          {/* Dynamic Discrete Observation Input field (shows if clicked or has text) */}
          {(showObsInput || observacao.trim()) && (
            <div className="space-y-1 animate-fade-in">
              <label className="text-[10px] text-white/40 font-bold uppercase tracking-wider block">Observação</label>
              <input
                type="text"
                placeholder="Anotações ou observações discretas..."
                value={observacao}
                onChange={e => setObservacao(e.target.value)}
                className="w-full bg-white/5 border border-white/10 focus:border-pink-500 focus:ring-1 focus:ring-pink-500/20 rounded-xl py-2.5 px-3 focus:outline-none text-white text-xs"
              />
            </div>
          )}

          {/* DYNAMIC CATEGORIES - CUSTOM BADGE BADGES GRID SELECTOR */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-white/40 font-bold uppercase tracking-wider">Categoria</span>
              <button
                type="button"
                onClick={() => setIsCreatingCat(!isCreatingCat)}
                className="text-[10px] text-pink-400 hover:text-pink-300 flex items-center space-x-0.5 cursor-pointer"
              >
                <PlusCircle className="w-3 h-3" />
                <span>Nova Categoria</span>
              </button>
            </div>

            {isCreatingCat ? (
              <div className="space-y-2 p-3.5 rounded-2xl bg-black/50 border border-pink-500/20 animate-fade-in">
                <span className="text-[10px] text-gray-400 font-bold uppercase block">Criar Categoria</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Nome da categoria"
                    value={newCatNome}
                    onChange={e => setNewCatNome(e.target.value)}
                    className="flex-1 text-xs bg-white/5 border border-white/10 p-2 rounded-xl focus:outline-none focus:border-pink-500 text-white"
                  />
                  <input
                    type="color"
                    value={newCatCor}
                    onChange={e => setNewCatCor(e.target.value)}
                    className="w-8 h-8 bg-transparent border-none cursor-pointer p-0 shrink-0 self-center"
                  />
                </div>
                <div className="flex justify-end space-x-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setIsCreatingCat(false)}
                    className="px-2.5 py-1 border border-white/5 hover:bg-white/5 text-gray-400 rounded-lg"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleAddNewCategory}
                    className="bg-pink-500 text-white rounded-lg px-3 py-1 font-bold"
                  >
                    Salvar
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-1 scrollbar-thin">
                {categories
                  .filter(c => c.tipo === tipo || c.tipo === 'ambos')
                  .map(cat => {
                    const isSelected = categoriaId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setCategoriaId(cat.id);
                          setSubcategoriaId('');
                        }}
                        style={{
                          borderColor: isSelected ? cat.cor : 'rgba(255,255,255,0.06)',
                          backgroundColor: isSelected ? `${cat.cor}24` : 'rgba(0,0,0,0.25)',
                          color: isSelected ? cat.cor : 'rgba(255,255,255,0.5)',
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer hover:text-white hover:scale-103 active:scale-97 flex items-center space-x-1.5`}
                      >
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.cor }} />
                        <span>{cat.nome}</span>
                      </button>
                    );
                  })}
              </div>
            )}
          </div>

          {/* DYNAMIC SUBCATEGORIES - BADGES GRID SELECTOR */}
          <div className="space-y-2 border-t border-white/5 pt-3">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-white/40 font-bold uppercase tracking-wider">Subcategoria</span>
              <button
                type="button"
                disabled={!categoriaId}
                onClick={() => setIsCreatingSub(!isCreatingSub)}
                className="text-[10px] text-pink-400 hover:text-pink-300 disabled:opacity-30 disabled:pointer-events-none flex items-center space-x-0.5 cursor-pointer"
              >
                <PlusCircle className="w-3 h-3" />
                <span>Nova Subcategoria</span>
              </button>
            </div>

            {isCreatingSub ? (
              <div className="space-y-2 p-3.5 rounded-2xl bg-black/50 border border-pink-500/20 animate-fade-in">
                <span className="text-[10px] text-gray-400 font-bold uppercase block font-sans">Criar Subcategoria</span>
                <input
                  type="text"
                  placeholder="Nome da subcategoria"
                  value={newSubNome}
                  onChange={e => setNewSubNome(e.target.value)}
                  className="w-full text-xs bg-white/5 border border-white/10 p-2 rounded-xl focus:outline-none focus:border-pink-500 text-white"
                />
                <div className="flex justify-end space-x-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setIsCreatingSub(false)}
                    className="px-2.5 py-1 border border-white/5 hover:bg-white/5 text-gray-400 rounded-lg"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleAddNewSubcategory}
                    className="bg-pink-500 text-white rounded-lg px-3 py-1 font-bold"
                  >
                    Salvar
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-1 scrollbar-thin">
                {!categoriaId ? (
                  <span className="text-xs text-white/20 italic p-1">Selecione uma categoria primeiro</span>
                ) : filteredSubcategories.length === 0 ? (
                  <span className="text-xs text-white/20 italic p-1">Nenhuma subcategoria para esta categoria</span>
                ) : (
                  filteredSubcategories.map(sub => {
                    const isSelected = subcategoriaId === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setSubcategoriaId(sub.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-pink-500/15 border-pink-500/40 text-pink-400 shadow-[0_0_10px_rgba(255,59,142,0.1)]'
                            : 'bg-black/25 border-white/5 text-white/50 hover:text-white/80'
                        }`}
                      >
                        {sub.nome}
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* DYNAMIC CAIXINHAS (shows ONLY if selected Category/Subcategory is "Caixinha") */}
          {isCaixinhaSelected() && (
            <div className="space-y-2 border-t border-white/5 pt-3 animate-fade-in">
              <span className="text-[10px] text-white/40 font-bold uppercase tracking-wider block">Escolha de qual caixinha o valor sairia/entraria</span>
              {caixinhas.length === 0 ? (
                <span className="text-xs text-white/20 italic">Nenhuma caixinha configurada no momento.</span>
              ) : (
                <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto p-1">
                  {caixinhas.map(box => {
                    const isSelected = usarCaixinhaId === box.id;
                    return (
                      <button
                        key={box.id}
                        type="button"
                        onClick={() => setUsarCaixinhaId(usarCaixinhaId === box.id ? '' : box.id)}
                        className={`p-3 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-blue-500/15 border-blue-500/40 text-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.1)] scale-102 font-bold'
                            : 'bg-black/25 border-white/5 text-white/60 hover:text-white/90 hover:bg-black/40'
                        }`}
                      >
                        <span className="text-xs font-bold leading-tight truncate">{box.nome}</span>
                        <span className="text-[10px] font-mono mt-1 opacity-75">Saldo: R$ {box.valorAtual.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* DYNAMIC VINCULAR PESSOA (shows ONLY if payment of debt, loans/emprestimos keyword is present) */}
          {isDividaOuEmprestimo() && (
            <div className="space-y-1.5 border-t border-white/5 pt-3 animate-fade-in">
              <label className="text-[10px] text-pink-400 font-bold uppercase tracking-wider block">Pessoa Vinculada (Dívidas / Empréstimos)</label>
              <input
                type="text"
                placeholder="Ex: João Silva, Oficina V"
                value={vincularPessoa}
                onChange={e => setVincularPessoa(e.target.value)}
                className="w-full bg-white/5 border border-pink-500/20 focus:border-pink-500 focus:ring-1 focus:ring-pink-500/20 rounded-xl py-2.5 px-3 focus:outline-none text-white text-xs font-semibold placeholder-white/20"
              />
            </div>
          )}

          {/* DYNAMIC KM REGISTRY (shows ONLY if subcategory is combustível) */}
          {isCombustivelActive() && (
            <div className="space-y-1.5 border-t border-white/5 pt-3 animate-fade-in">
              <label className="text-[10px] text-pink-400 font-bold uppercase tracking-wider flex items-center space-x-1">
                <Sparkles className="w-3.5 h-3.5 text-pink-500 animate-pulse shrink-0" />
                <span>Quilometragem Atual do Veículo (Combustível)</span>
              </label>
              <input
                type="number"
                placeholder="Ex para cálculo de autonomia: 45780"
                value={carroKm}
                onChange={e => setCarroKm(e.target.value)}
                className="w-full bg-white/5 border border-pink-500/20 focus:border-pink-500 focus:ring-1 focus:ring-pink-500/20 rounded-xl py-2.5 px-3 focus:outline-none text-xs text-pink-300 font-mono"
              />
            </div>
          )}
        </form>
      )}

      {/* FIXED BOTTOM EMBEDDED NAVIGATION BAR: manual | voz | salvar e outro | salvar e fechar */}
      <div className="border-t border-white/5 pt-4 mt-6">
        <div className="grid grid-cols-4 gap-2 bg-black/60 border border-white/10 p-1.5 rounded-2xl backdrop-blur-md shadow-lg">
          
          {/* MENU BUTTON 1: Manual */}
          <button
            title="Preencher manualmente os dados da transação"
            type="button"
            onClick={() => setActiveTab('manual')}
            className={`py-2 px-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex flex-col items-center justify-center space-y-1 ${
              activeTab === 'manual'
                ? 'bg-gradient-to-tr from-[#3B82F6]/15 to-[#FF3B8E]/15 text-pink-400 border border-pink-500/35 shadow-[0_0_12px_rgba(255,59,142,0.15)] scale-102'
                : 'border border-transparent text-gray-400 hover:text-gray-200 hover:bg-white/5'
            }`}
          >
            <Check className="w-4 h-4 shrink-0" />
            <span className="text-[10px]">Manual</span>
          </button>

          {/* MENU BUTTON 2: Voz */}
          <button
            title="Ditar transação inteligente (Microfone)"
            type="button"
            onClick={() => setActiveTab('voz')}
            className={`py-2 px-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex flex-col items-center justify-center space-y-1 ${
              activeTab === 'voz'
                ? 'bg-gradient-to-tr from-[#3B82F6]/15 to-[#FF3B8E]/15 text-pink-400 border border-pink-500/35 shadow-[0_0_12px_rgba(255,59,142,0.15)] scale-102'
                : 'border border-transparent text-gray-400 hover:text-gray-200 hover:bg-white/5'
            }`}
          >
            <Volume2 className="w-4 h-4 shrink-0" />
            <span className="text-[10px]">Voz (Mic)</span>
          </button>

          {/* MENU BUTTON 3: Salvar e Outro */}
          <button
            title="Salvar lançamento atual e manter tela aberta para outro"
            type="button"
            onClick={() => {
              setIsLancarOutro(true);
              setTimeout(() => {
                const formElement = document.getElementById('finance-form') as HTMLFormElement;
                if (formElement) formElement.requestSubmit();
              }, 50);
            }}
            disabled={activeTab === 'voz'}
            className="py-2 px-1 rounded-xl text-xs font-bold border border-white/5 bg-white/5 text-pink-400 hover:bg-pink-500/10 disabled:opacity-20 disabled:pointer-events-none transition-all cursor-pointer flex flex-col items-center justify-center space-y-1"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span className="text-[10px]">Salvar +1</span>
          </button>

          {/* MENU BUTTON 4: Salvar e Fechar */}
          <button
            title="Salvar lançamento atual e fechar a janela"
            type="button"
            onClick={() => {
              setIsLancarOutro(false);
              setTimeout(() => {
                const formElement = document.getElementById('finance-form') as HTMLFormElement;
                if (formElement) formElement.requestSubmit();
              }, 50);
            }}
            disabled={activeTab === 'voz'}
            className="py-2 px-1 rounded-xl text-xs font-bold bg-pink-500 text-white hover:bg-pink-600 active:scale-95 disabled:opacity-20 disabled:pointer-events-none shadow-lg shadow-pink-500/20 transition-all cursor-pointer flex flex-col items-center justify-center space-y-1"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span className="text-[10px]">Lançar</span>
          </button>
        </div>
      </div>

    </div>
  );
}
