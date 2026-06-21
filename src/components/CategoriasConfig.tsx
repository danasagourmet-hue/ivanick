/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useState} from 'react';
import {Categoria, Subcategoria} from '../types';
import {db} from '../services/db';
import {Plus, Trash, Edit, Check, X, Sparkles, FolderPlus, Tag, PlusCircle} from 'lucide-react';

interface CategoriasConfigProps {
  categories: Categoria[];
  subcategories: Subcategoria[];
  onRefresh: () => void;
  currentResponsavel: string;
}

export default function CategoriasConfig({
  categories,
  subcategories,
  onRefresh,
  currentResponsavel,
}: CategoriasConfigProps) {
  // Selected Category for details/subcategories management
  const [selectedCatId, setSelectedCatId] = useState<string>('');

  // Editing Category state
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatNome, setEditCatNome] = useState<string>('');
  const [editCatTipo, setEditCatTipo] = useState<'+' | '-' | 'ambos'>('-');
  const [editCatCor, setEditCatCor] = useState<string>('#9CA3AF');

  // Creating Category state
  const [showAddCat, setShowAddCat] = useState<boolean>(false);
  const [newCatNome, setNewCatNome] = useState<string>('');
  const [newCatTipo, setNewCatTipo] = useState<'+' | '-' | 'ambos'>('-');
  const [newCatCor, setNewCatCor] = useState<string>('#10B981');

  // Editing Subcategory state
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [editSubNome, setEditSubNome] = useState<string>('');

  // Creating Subcategory state
  const [showAddSub, setShowAddSub] = useState<boolean>(false);
  const [newSubNome, setNewSubNome] = useState<string>('');

  // Save Category Edit or New
  const handleSaveCategory = (catId?: string) => {
    if (catId) {
      // Editing
      if (!editCatNome.trim()) return;
      const target = categories.find(c => c.id === catId);
      if (!target) return;

      const updated: Categoria = {
        ...target,
        nome: editCatNome.trim(),
        tipo: editCatTipo,
        cor: editCatCor,
      };
      db.saveCategoria(updated, currentResponsavel);
      setEditingCatId(null);
    } else {
      // Creating
      if (!newCatNome.trim()) return;
      const newId = `cat-gen-${Date.now()}`;
      const created: Categoria = {
        id: newId,
        nome: newCatNome.trim(),
        tipo: newCatTipo,
        cor: newCatCor,
      };
      db.saveCategoria(created, currentResponsavel);
      setNewCatNome('');
      setShowAddCat(false);
      setSelectedCatId(newId); // select newly created category
    }
    onRefresh();
  };

  // Delete Category
  const handleDeleteCategory = (catId: string) => {
    const cat = categories.find(c => c.id === catId);
    if (!cat) return;
    const countSubs = subcategories.filter(s => s.categoriaId === catId).length;
    
    if (confirm(`Tem certeza de que deseja mover a categoria "${cat.nome}" para a lixeira? Isto arquivará ${countSubs} subcategoria(s) associada(s).`)) {
      db.deleteCategoria(catId, currentResponsavel);
      if (selectedCatId === catId) setSelectedCatId('');
      onRefresh();
    }
  };

  // Save Subcategory Edit or New
  const handleSaveSubcategory = (subId?: string) => {
    if (subId) {
      if (!editSubNome.trim()) return;
      const target = subcategories.find(s => s.id === subId);
      if (!target) return;

      const updated: Subcategoria = {
        ...target,
        nome: editSubNome.trim(),
      };
      db.saveSubcategoria(updated, currentResponsavel);
      setEditingSubId(null);
    } else {
      if (!newSubNome.trim() || !selectedCatId) return;
      const newId = `sub-gen-${Date.now()}`;
      const created: Subcategoria = {
        id: newId,
        categoriaId: selectedCatId,
        nome: newSubNome.trim(),
      };
      db.saveSubcategoria(created, currentResponsavel);
      setNewSubNome('');
      setShowAddSub(false);
    }
    onRefresh();
  };

  // Delete Subcategory
  const handleDeleteSubcategory = (subId: string) => {
    const sub = subcategories.find(s => s.id === subId);
    if (!sub) return;

    if (confirm(`Tem certeza de que deseja remover a subcategoria "${sub.nome}"?`)) {
      db.deleteSubcategoria(subId, currentResponsavel);
      onRefresh();
    }
  };

  return (
    <div className="bg-gray-950/40 border border-gray-900 rounded-2xl p-5 md:p-6 glass-panel space-y-4">
      
      {/* Title */}
      <div className="flex items-center justify-between pb-3 border-b border-white/5">
        <div className="flex items-center space-x-2">
          <Tag className="w-4.5 h-4.5 text-pink-500" />
          <span className="text-xs font-black text-gray-200 uppercase tracking-widest font-sans">Configuração de Categorias & Subcategorias</span>
        </div>
        
        <button
          onClick={() => {
            setShowAddCat(!showAddCat);
            setNewCatNome('');
          }}
          className="flex items-center space-x-1.5 bg-pink-500/15 text-pink-400 border border-pink-500/30 rounded-xl px-3 py-1.5 text-xs font-bold hover:bg-pink-500 hover:text-white transition-all cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Nova Categoria</span>
        </button>
      </div>

      {/* Grid containing Category management and Subcategory management side-by-side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        
        {/* VIEW 1: Categories List & Creation */}
        <div className="space-y-3">
          <span className="text-[10px] text-white/40 font-bold uppercase tracking-wider block font-mono">1. Selecione ou Crie a Categoria</span>
          
          {/* Create Category Block */}
          {showAddCat && (
            <div className="p-3 bg-black/40 border border-pink-500/15 rounded-xl space-y-3 animate-fade-in text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-pink-400 font-sans flex items-center space-x-1">
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>Cadastrar Nova Categoria</span>
                </span>
                <button onClick={() => setShowAddCat(false)} className="text-gray-500 hover:text-gray-300">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2">
                <div>
                  <label className="block text-[9px] text-gray-400 uppercase mb-1">Nome</label>
                  <input
                    type="text"
                    placeholder="Ex: Pets, Educação, Casa"
                    value={newCatNome}
                    onChange={e => setNewCatNome(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 p-2 rounded-lg text-xs text-white focus:outline-none focus:border-pink-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[9px] text-gray-400 uppercase mb-1">Fluxo</label>
                    <select
                      value={newCatTipo}
                      onChange={e => setNewCatTipo(e.target.value as any)}
                      className="w-full bg-slate-900 border border-white/10 p-2 rounded-lg text-xs text-white focus:outline-none"
                    >
                      <option value="-">Despesa (-)</option>
                      <option value="+">Receita (+)</option>
                      <option value="ambos">Ambos (±)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[9px] text-gray-400 uppercase mb-1">Identidade (Cor)</label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="color"
                        value={newCatCor}
                        onChange={e => setNewCatCor(e.target.value)}
                        className="w-8 h-8 rounded-lg bg-transparent border-none cursor-pointer p-0"
                      />
                      <span className="text-[10px] font-mono text-gray-400 uppercase">{newCatCor}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleSaveCategory()}
                  className="w-full bg-pink-500 text-white rounded-lg py-2 font-bold hover:bg-pink-600 transition-colors"
                >
                  Confirmar Cadastro
                </button>
              </div>
            </div>
          )}

          {/* List of categories */}
          <div className="space-y-1.5 max-h-72 overflow-y-auto scrollbar-thin pr-1">
            {categories.map(cat => {
              const isSelected = selectedCatId === cat.id;
              const isEditing = editingCatId === cat.id;

              return (
                <div
                  key={cat.id}
                  style={{
                    borderColor: isSelected ? cat.cor : 'rgba(255,255,255,0.05)',
                  }}
                  className={`p-2.5 rounded-xl border flex flex-col justify-between transition-all cursor-pointer ${
                    isSelected ? 'bg-white/5' : 'bg-black/20 hover:bg-black/35'
                  }`}
                  onClick={() => {
                    if (!isEditing) {
                      setSelectedCatId(cat.id);
                    }
                  }}
                >
                  {isEditing ? (
                    <div className="space-y-2 text-xs" onClick={e => e.stopPropagation()}>
                      <input
                        type="text"
                        value={editCatNome}
                        onChange={e => setEditCatNome(e.target.value)}
                        className="w-full bg-black border border-white/10 p-1.5 rounded text-white"
                      />
                      <div className="flex justify-between items-center">
                        <select
                          value={editCatTipo}
                          onChange={e => setEditCatTipo(e.target.value as any)}
                          className="bg-slate-950 text-white p-1 rounded font-mono text-[10px]"
                        >
                          <option value="-">Despesa</option>
                          <option value="+">Receita</option>
                          <option value="ambos">Ambos</option>
                        </select>
                        <input
                          type="color"
                          value={editCatCor}
                          onChange={e => setEditCatCor(e.target.value)}
                          className="w-6 h-6 bg-transparent"
                        />
                        <div className="flex space-x-1">
                          <button
                            onClick={() => handleSaveCategory(cat.id)}
                            className="p-1 text-emerald-400 hover:text-emerald-300"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setEditingCatId(null)}
                            className="p-1 text-red-400 hover:text-red-300"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.cor }} />
                        <span className="font-bold text-gray-200 truncate font-sans text-xs">{cat.nome}</span>
                        <span className="text-[9px] font-mono opacity-50 px-1.5 py-0.5 rounded bg-white/5">
                          {cat.tipo === '+' ? 'RECIT' : cat.tipo === '-' ? 'DESP' : 'AMBOS'}
                        </span>
                      </div>

                      <div className="flex items-center space-x-1 shrink-0" onClick={e => e.stopPropagation()}>
                        <button
                          title="Editar"
                          onClick={() => {
                            setEditingCatId(cat.id);
                            setEditCatNome(cat.nome);
                            setEditCatTipo(cat.tipo);
                            setEditCatCor(cat.cor);
                          }}
                          className="p-1 hover:text-pink-400 text-gray-500 transition-colors"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          title="Excluir"
                          onClick={() => handleDeleteCategory(cat.id)}
                          className="p-1 hover:text-red-400 text-gray-500 transition-colors"
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* VIEW 2: Subcategories of selected Category */}
        <div className="space-y-3">
          <span className="text-[10px] text-white/40 font-bold uppercase tracking-wider block font-mono">2. Gerencie Subcategorias</span>

          {selectedCatId ? (
            <div className="space-y-3 animate-fade-in text-xs">
              
              {/* Selected title indicator */}
              <div className="bg-black/30 border border-white/5 p-2.5 rounded-xl flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: categories.find(c => c.id === selectedCatId)?.cor }} />
                  <span className="font-bold text-gray-200 uppercase tracking-wide">
                    {categories.find(c => c.id === selectedCatId)?.nome}
                  </span>
                </div>

                <button
                  onClick={() => {
                    setShowAddSub(!showAddSub);
                    setNewSubNome('');
                  }}
                  className="text-pink-400 hover:text-pink-300 font-bold flex items-center space-x-1"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Subcategoria</span>
                </button>
              </div>

              {/* Add Subcategory field */}
              {showAddSub && (
                <div className="p-2 bg-black/40 border border-white/10 rounded-xl flex gap-1.5 animate-fade-in">
                  <input
                    type="text"
                    required
                    placeholder="Nome da subcategoria"
                    value={newSubNome}
                    onChange={e => setNewSubNome(e.target.value)}
                    className="flex-1 bg-white/5 border border-white/10 p-1.5 rounded-lg text-xs text-white focus:outline-none focus:border-pink-500"
                  />
                  <button
                    onClick={() => handleSaveSubcategory()}
                    className="bg-pink-500 hover:bg-pink-600 text-white rounded-lg p-2 font-bold flex items-center justify-center shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setShowAddSub(false)}
                    className="border border-white/10 hover:bg-white/5 text-gray-400 rounded-lg p-2"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Subcategories items */}
              <div className="space-y-1 max-h-72 overflow-y-auto scrollbar-thin pr-1">
                {subcategories.filter(s => s.categoriaId === selectedCatId).length === 0 ? (
                  <div className="text-center text-gray-500 italic py-10">Crie a primeira subcategoria acima!</div>
                ) : (
                  subcategories
                    .filter(s => s.categoriaId === selectedCatId)
                    .map(sub => {
                      const isSubEditing = editingSubId === sub.id;

                      return (
                        <div key={sub.id} className="p-2 bg-white/5 border border-white/5 rounded-xl flex items-center justify-between">
                          {isSubEditing ? (
                            <div className="flex gap-1.5 w-full">
                              <input
                                type="text"
                                value={editSubNome}
                                onChange={e => setEditSubNome(e.target.value)}
                                className="flex-1 bg-black border border-white/10 p-1.5 rounded text-xs text-white"
                              />
                              <button
                                onClick={() => handleSaveSubcategory(sub.id)}
                                className="text-emerald-400 p-1"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setEditingSubId(null)}
                                className="text-red-400 p-1"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <>
                              <span className="text-gray-300 font-medium font-sans">{sub.nome}</span>
                              <div className="flex items-center space-x-1 shrink-0">
                                <button
                                  onClick={() => {
                                    setEditingSubId(sub.id);
                                    setEditSubNome(sub.nome);
                                  }}
                                  className="p-1 hover:text-pink-400 text-gray-500 transition-colors"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteSubcategory(sub.id)}
                                  className="p-1 hover:text-red-400 text-gray-500 transition-colors"
                                >
                                  <Trash className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })
                )}
              </div>

            </div>
          ) : (
            <div className="text-center text-gray-500 py-16 italic border border-dashed border-white/5 rounded-xl">
              Selecione uma categoria à esquerda para gerenciar suas subcategorias
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
