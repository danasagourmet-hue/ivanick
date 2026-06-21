/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useState, useEffect, useMemo} from 'react';
import {
  Wallet,
  LayoutDashboard,
  Calendar as CalendarIcon,
  TrendingUp,
  Settings,
  X,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  Search,
  SlidersHorizontal,
  FolderOpen,
  User,
  Heart,
  CreditCard,
  Fuel,
  Info,
  ChevronRight,
  ChevronDown,
  Bell,
  RefreshCw,
  FolderPlus,
  Save,
  Check,
  AlertCircle,
  HelpCircle,
  Share2,
  Trash2,
  Download,
  Upload,
  CalendarRange,
  LineChart,
  PieChart,
  FileText,
  LogOut
} from 'lucide-react';
import {db} from './services/db';
import {
  Categoria,
  Subcategoria,
  Lancamento,
  AgendaItem,
  AuditLog,
  Caixinha,
  ContaAPagar,
  CartaoCredito,
  Investimento,
  RegistroGasolina,
  SnapshotMes,
  Responsavel
} from './types';
import FinanceForm from './components/FinanceForm';
import AIAssistant from './components/AIAssistant';
import AgendaCalendar from './components/AgendaCalendar';
import { InvestimentosTab } from './components/InvestimentosTab';
import { CartoesTab } from './components/CartoesTab';
import { RelatoriosTab } from './components/RelatoriosTab';
import CategoriasConfig from './components/CategoriasConfig';
import {getVersiculoDoDia, verificarEventosEspeciais, EventoEspecial} from './utils/helpers';
import * as XLSX from 'xlsx';

export default function App() {
  // Gatekeeper Password state (as requested: single password 312)
  const [passcode, setPasscode] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(() => {
    return localStorage.getItem('danasa_unlocked') === '312';
  });
  const [loginError, setLoginError] = useState(false);

  // Layout View: automatically recognized and responsive
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleResize(); // run on mount
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Database standard States
  const [categories, setCategories] = useState<Categoria[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategoria[]>([]);
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [agendaItems, setAgendaItems] = useState<AgendaItem[]>([]);
  const [caixinhas, setCaixinhas] = useState<Caixinha[]>([]);
  const [contasAPagar, setContasAPagar] = useState<ContaAPagar[]>([]);
  const [cartoes, setCartoes] = useState<CartaoCredito[]>([]);
  const [gasolinaLogs, setGasolinaLogs] = useState<RegistroGasolina[]>([]);
  const [investimentos, setInvestimentos] = useState<Investimento[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [lixeira, setLixeira] = useState<any[]>([]);

  // Selected Date context
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
  });

  const currentRealMonthStr = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
  }, []);

  const allowedMobileMonths = useMemo(() => {
    const now = new Date();
    const currYear = now.getFullYear();
    const currMonth = now.getMonth();
    
    const prevDate = new Date(currYear, currMonth - 1, 1);
    const prevMonthStr = `${prevDate.getFullYear()}-${(prevDate.getMonth() + 1).toString().padStart(2, '0')}`;
    
    const currMonthStr = `${currYear}-${(currMonth + 1).toString().padStart(2, '0')}`;
    
    const nextDate = new Date(currYear, currMonth + 1, 1);
    const nextMonthStr = `${nextDate.getFullYear()}-${(nextDate.getMonth() + 1).toString().padStart(2, '0')}`;
    
    return [nextMonthStr, currMonthStr, prevMonthStr];
  }, []);

  // Flow controllers
  const [currentTab, setCurrentTab] = useState<'dashboard' | 'lancamentos' | 'agenda' | 'desempenho' | 'caixinhas' | 'dizimo' | 'contas' | 'gasolina' | 'ajustes' | 'investimentos' | 'cartoes' | 'relatorios'>('dashboard');
  const [isNewLancFormOpen, setIsNewLancFormOpen] = useState(false);
  const [currentSpenderUser, setCurrentSpenderUser] = useState<Responsavel>('F');
  const [editingLancamento, setEditingLancamento] = useState<Lancamento | null>(null);

  useEffect(() => {
    if (isMobile && !['lancamentos', 'agenda', 'ajustes'].includes(currentTab)) {
      setCurrentTab('lancamentos');
    }
  }, [isMobile, currentTab]);

  // Custom states for month selection dropdown and contas filter
  const [isDropdownMonthOpen, setIsDropdownMonthOpen] = useState(false);
  const [contasFilter, setContasFilter] = useState<'all' | 'assinaturas' | 'dividas'>('all');

  // New item creators
  const [showAddCaixinha, setShowAddCaixinha] = useState(false);
  const [newBoxNome, setNewBoxNome] = useState('');
  const [newBoxTarget, setNewBoxTarget] = useState('');

  const [showAddConta, setShowAddConta] = useState(false);
  const [newContaNome, setNewContaNome] = useState('');
  const [newContaTipo, setNewContaTipo] = useState<'fixa' | 'parcelada'>('fixa');
  const [newContaCat, setNewContaCat] = useState('');
  const [newContaValor, setNewContaValor] = useState('');
  const [newContaVenc, setNewContaVenc] = useState('');
  const [newContaParcA, setNewContaParcA] = useState('1');
  const [newContaParcT, setNewContaParcT] = useState('12');
  const [newContaTotalN, setNewContaTotalN] = useState('');

  const [showAddInvest, setShowAddInvest] = useState(false);
  const [newInvNome, setNewInvNome] = useState('');
  const [newInvTipo, setNewInvTipo] = useState<any>('CDB');
  const [newInvVal, setNewInvVal] = useState('');
  const [newInvRend, setNewInvRend] = useState('');

  // AI Forecast Simulation state
  const [isAiForecastLoading, setIsAiForecastLoading] = useState(false);
  const [forecastResult, setForecastResult] = useState<any>(null);

  // Search/Filters inside Transactions tab
  const [searchDesc, setSearchDesc] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [filterSub, setFilterSub] = useState('');
  const [filterOrigin, setFilterOrigin] = useState('');
  const [filterTipo, setFilterTipo] = useState('');
  const [sortBy, setSortBy] = useState<'data' | 'valor'>('data');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Load and subscribe database values
  const reloadAllData = () => {
    setCategories(db.getCategorias());
    setSubcategories(db.getSubcategorias());
    setLancamentos(db.getLancamentos());
    setAgendaItems(db.getAgendaItems());
    setCaixinhas(db.getCaixinhas());
    setContasAPagar(db.getContasAPagar());
    setCartoes(db.getCartoes());
    setGasolinaLogs(db.getGasolinaLogs());
    setInvestimentos(db.getInvestimentos());
    setLixeira(db.getLixeira());
    // Directly fetch local audit logs
    const val = localStorage.getItem('danasa_audit_logs');
    if (val) {
      try {
        setAuditLogs(JSON.parse(val));
      } catch {
        setAuditLogs([]);
      }
    }
  };

  useEffect(() => {
    reloadAllData();
  }, []);

  // Passcode gating actions
  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode === '312') {
      localStorage.setItem('danasa_unlocked', '312');
      setIsUnlocked(true);
      setLoginError(false);
      reloadAllData();
    } else {
      setLoginError(true);
      setPasscode('');
    }
  };

  const handleLock = () => {
    localStorage.removeItem('danasa_unlocked');
    setIsUnlocked(false);
  };

  // Special Calendar/Holiday alerts for matching day of current selected month
  const specialCelebration = useMemo((): EventoEspecial => {
    const today = new Date();
    const mm = (today.getMonth() + 1).toString().padStart(2, '0');
    const dd = today.getDate().toString().padStart(2, '0');
    const currentTodayStr = `${today.getFullYear()}-${mm}-${dd}`;
    return verificarEventosEspeciais(currentTodayStr);
  }, [selectedMonth]);

  // Income / Expense analysis calculations for Selected Month
  const currentMonthLancamentos = useMemo(() => {
    return lancamentos.filter(l => l.data.startsWith(selectedMonth));
  }, [lancamentos, selectedMonth]);

  const stats = useMemo(() => {
    let entradas = 0;
    let saidas = 0;
    let gasolinaGasto = 0;

    currentMonthLancamentos.forEach(l => {
      if (l.tipo === '+') {
        entradas += l.valor;
      } else {
        saidas += l.valor;
      }
      if (l.carroKm) {
        gasolinaGasto += l.valor;
      }
    });

    // Moneybox deposits are already handled. If using a moneybox withdrawal, it doesn't count standard expenses
    const caixinhasSoma = caixinhas.reduce((sum, item) => sum + item.valorAtual, 0);

    return {
      entradas,
      saidas,
      saldo: entradas - saidas,
      gasolinaGasto,
      caixinhasSoma,
    };
  }, [currentMonthLancamentos, caixinhas]);

  // Compiled all-time unique months
  const uniqueMonths = useMemo(() => {
    const monthsSet = new Set<string>();
    const todayStr = new Date().toISOString().substring(0, 7);
    monthsSet.add(todayStr);
    
    lancamentos.forEach(l => {
      if (l.data && l.data.length >= 7) {
        monthsSet.add(l.data.substring(0, 7));
      }
    });
    return Array.from(monthsSet).sort((a, b) => b.localeCompare(a));
  }, [lancamentos]);

  // Translate month date "YYYY-MM" to Portuguese formatted month name
  const formatMonthName = (monthStr: string) => {
    if (!monthStr || !monthStr.includes('-')) return monthStr;
    const [year, month] = monthStr.split('-');
    const monthNames = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];
    const monthIndex = parseInt(month, 10) - 1;
    if (monthIndex >= 0 && monthIndex < 12) {
      return `${monthNames[monthIndex]} de ${year}`;
    }
    return monthStr;
  };

  // Comprehensive patrimonio calculations
  const patrimonioConsolidadoStats = useMemo(() => {
    let totalAllIncomes = 0;
    let totalAllExpenses = 0;
    lancamentos.forEach(l => {
      if (l.tipo === '+') totalAllIncomes += l.valor;
      else totalAllExpenses += l.valor;
    });
    
    const totalCaixinhas = caixinhas.reduce((sum, c) => sum + c.valorAtual, 0);
    const saldoLivreDinheiro = totalAllIncomes - totalAllExpenses - totalCaixinhas;
    const totalInvestimentos = investimentos.reduce((sum, i) => sum + i.valorAplicado, 0);
    const patrimonioConsolidado = saldoLivreDinheiro + totalCaixinhas + totalInvestimentos;

    return {
      saldoLivreDinheiro,
      totalCaixinhas,
      totalInvestimentos,
      patrimonioConsolidado,
    };
  }, [lancamentos, caixinhas, investimentos]);

  // Calculate notifications of items due in the coming 5 days
  const pendingBillsNotifications = useMemo(() => {
    const today = new Date();
    return contasAPagar.filter(c => {
      if (c.status === 'Pago') return false;
      const dueDate = new Date(c.proximoVencimento + 'T12:00:00');
      const timeDiff = dueDate.getTime() - today.getTime();
      const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
      return daysDiff >= 0 && daysDiff <= 5;
    });
  }, [contasAPagar]);

  // Filtered accounts list based on selected state (all | assinaturas | dividas)
  const filteredContasAPagar = useMemo(() => {
    if (contasFilter === 'assinaturas') {
      return contasAPagar.filter(c => c.categoria.toLowerCase().includes('assinatura'));
    }
    if (contasFilter === 'dividas') {
      return contasAPagar.filter(c => c.tipo === 'parcelada');
    }
    return contasAPagar;
  }, [contasAPagar, contasFilter]);

  // Pay/Receitas triggers for future payments vs contas a pagar trigger
  const triggerSaveLancamento = (lanc: Lancamento, keepFormOpen: boolean) => {
    const todayStr = new Date().toISOString().split('T')[0];
    
    // Check if kilometer log is triggered
    if (lanc.carroKm) {
      const gLog: RegistroGasolina = {
        id: `gas-${Date.now()}`,
        data: lanc.data,
        km: lanc.carroKm,
        valor: lanc.valor,
        descricao: lanc.descricao,
      };
      db.saveGasolinaLog(gLog, currentSpenderUser);
    }

    // Checking if future payment: places into Contas A Pagar automatically!
    if (lanc.data > todayStr) {
      const newBill: ContaAPagar = {
        id: `bill-auto-${Date.now()}`,
        nome: lanc.descricao,
        tipo: 'fixa',
        categoria: categories.find(c => c.id === lanc.categoriaId)?.nome || 'Geral',
        valorBase: lanc.valor,
        proximoVencimento: lanc.data,
        status: 'Pendente',
      };
      db.saveContaAPagar(newBill, currentSpenderUser);
    } else {
      // Normal immediate transaction posting
      // Deduct from linked Caixinha if indicated: withdraws cash without adding expense
      if (lanc.usarCaixinhaId) {
        const matchingBox = caixinhas.find(b => b.id === lanc.usarCaixinhaId);
        if (matchingBox) {
          const updatedBox = {
            ...matchingBox,
            valorAtual: Math.max(0, matchingBox.valorAtual - lanc.valor),
          };
          db.saveCaixinha(updatedBox, currentSpenderUser);
        }
      }
      db.saveLancamento(lanc, currentSpenderUser);
    }

    reloadAllData();
    if (!keepFormOpen) {
      setIsNewLancFormOpen(false);
      setEditingLancamento(null);
    }
  };

  // Run AI forecasts projection handler
  const buildForecastPrediction = async () => {
    setIsAiForecastLoading(true);
    try {
      const res = await fetch('/api/ai/forecast', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          lancamentos,
          categorias: categories,
          subcategorias: subcategories,
          mesSelecionado: selectedMonth,
        }),
      });
      if (res.ok) {
        const obj = await res.json();
        setForecastResult(obj);
      } else {
        alert('Falha ao comunicar com o engenho de previsão inteligente.');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsAiForecastLoading(false);
    }
  };

  // Fuel analytics calculation
  const fuelStats = useMemo(() => {
    if (gasolinaLogs.length < 2) return {custoMedio: 0, totalKm: 0};
    const totalSpent = gasolinaLogs.reduce((acc, log) => acc + log.valor, 0);
    const sortedLogs = [...gasolinaLogs].sort((a,b) => a.km - b.km);
    const minKm = sortedLogs[0].km;
    const maxKm = sortedLogs[sortedLogs.length - 1].km;
    const kmDiff = maxKm - minKm;
    const costPerKm = kmDiff > 0 ? totalSpent / kmDiff : 0;
    return {
      custoMedio: costPerKm,
      totalKm: kmDiff,
    };
  }, [gasolinaLogs]);

  // Dízimo computations: 10% of total inputs (receitas) since last dízimo matching date
  const dizimoCalculos = useMemo(() => {
    // Find last dízimo payment date
    const dízimoLancimentos = lancamentos
      .filter(l => l.categoriaId === 'cat-diz')
      .sort((a,b) => b.data.localeCompare(a.data));
    const lastDizimoDate = dízimoLancimentos.length > 0 ? dízimoLancimentos[0].data : '2024-01-01';

    // Sum matching inputs (plus '+') since last dízimo payment grouped by member
    const somaIvan = lancamentos
      .filter(l => l.tipo === '+' && l.responsavel === 'I' && l.data >= lastDizimoDate)
      .reduce((acc, current) => acc + current.valor, 0);

    const somaVeronica = lancamentos
      .filter(l => l.tipo === '+' && l.responsavel === 'V' && l.data >= lastDizimoDate)
      .reduce((acc, current) => acc + current.valor, 0);

    const somaNicoli = lancamentos
      .filter(l => l.tipo === '+' && l.responsavel === 'N' && l.data >= lastDizimoDate)
      .reduce((acc, current) => acc + current.valor, 0);

    return {
      ivanPagar: somaIvan * 0.1,
      veronicaPagar: somaVeronica * 0.1,
      nicoliPagar: somaNicoli * 0.1,
      somaIvanRecebida: somaIvan,
      somaVeronicaRecebida: somaVeronica,
      somaNicoliRecebida: somaNicoli,
      ultimaBaixa: lastDizimoDate,
    };
  }, [lancamentos]);

  // CSV backup loader exporter
  const handleExportCSV = () => {
    const sheetData = lancamentos.map(l => ({
      ID: l.id,
      Tipo: l.tipo === '+' ? 'RECEITA' : 'DESPESA',
      Valor: l.valor,
      Descrição: l.descricao,
      Categoria: categories.find(c => c.id === l.categoriaId)?.nome || l.categoriaId,
      Subcategoria: subcategories.find(s => s.id === l.subcategoriaId)?.nome || l.subcategoriaId,
      Responsável: l.responsavel,
      Data: l.data,
      Observação: l.observacao || '',
    }));
    const worksheet = XLSX.utils.json_to_sheet(sheetData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Lançamentos Danasa");
    XLSX.writeFile(workbook, "Danasa_Backup_Lançamentos.xlsx");
    db.logAudit('adicionar', currentSpenderUser, 'Efetuou download de planilha Excel contendo os registros do sistema.');
  };

  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = (event) => {
        if (event.target?.result) {
          const success = db.importSystemData(event.target.result as string, currentSpenderUser);
          if (success) {
            alert('Banco de dados restaurado com sucesso!');
            reloadAllData();
          } else {
            alert('Arquivo inválido. Por favor envie o arquivo JSON de backup correto do sistema Danasa.');
          }
        }
      };
    }
  };

  // Transaction Lists search, filters and sort logic
  const filteredLancamentosList = useMemo(() => {
    return lancamentos
      .filter(l => {
        // Description search
        if (searchDesc && !l.descricao.toLowerCase().includes(searchDesc.toLowerCase())) return false;
        // Category selection
        if (filterCat && l.categoriaId !== filterCat) return false;
        // Subcategory selection
        if (filterSub && l.subcategoriaId !== filterSub) return false;
        // Spender user source filtering
        if (filterOrigin && l.responsavel !== filterOrigin) return false;
        // Type filter +/-
        if (filterTipo && l.tipo !== filterTipo) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'data') {
          if (a.data === b.data) {
            // Se as datas do pagamento são iguais, ordena pelo timestamp de criação (criadoEm) para organizar por data e hora
            const timeA = a.criadoEm || '';
            const timeB = b.criadoEm || '';
            return sortOrder === 'asc' ? timeA.localeCompare(timeB) : timeB.localeCompare(timeA);
          }
          return sortOrder === 'asc' ? a.data.localeCompare(b.data) : b.data.localeCompare(a.data);
        } else {
          return sortOrder === 'asc' ? a.valor - b.valor : b.valor - a.valor;
        }
      });
  }, [lancamentos, searchDesc, filterCat, filterSub, filterOrigin, filterTipo, sortBy, sortOrder]);

  const currentVersiculo = useMemo(() => {
    return getVersiculoDoDia();
  }, []);

  // Quick Action triggers
  const handleCreateBox = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBoxNome.trim()) return;
    const newBox: Caixinha = {
      id: `box-${Date.now()}`,
      nome: newBoxNome.trim(),
      valorAlvo: newBoxTarget ? parseFloat(newBoxTarget) : undefined,
      valorAtual: 0,
    };
    db.saveCaixinha(newBox, currentSpenderUser);
    setNewBoxNome('');
    setNewBoxTarget('');
    setShowAddCaixinha(false);
    reloadAllData();
  };

  const handleCreateInvestment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInvNome.trim() || !newInvVal) return;
    const newInv: Investimento = {
      id: `inv-${Date.now()}`,
      nome: newInvNome.trim(),
      tipo: newInvTipo,
      valorAplicado: parseFloat(newInvVal),
      rendimento: parseFloat(newInvRend) || 0,
    };
    db.saveInvestimento(newInv, currentSpenderUser);
    setNewInvNome('');
    setNewInvVal('');
    setNewInvRend('');
    setShowAddInvest(false);
    reloadAllData();
  };

  const handleCreateBill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContaNome.trim() || !newContaValor || !newContaVenc) return;
    const val = parseFloat(newContaValor);
    
    // Installment/Parcel definitions
    const totalP = newContaTipo === 'parcelada' ? parseInt(newContaParcT) : undefined;
    const valTotalN = newContaTipo === 'parcelada' && newContaTotalN ? parseFloat(newContaTotalN) : val * (totalP || 1);

    const checkBill: ContaAPagar = {
      id: `bll-${Date.now()}`,
      nome: newContaNome.trim(),
      tipo: newContaTipo,
      categoria: newContaCat || 'Assinatura',
      valorBase: val,
      proximoVencimento: newContaVenc,
      parcelaAtual: newContaTipo === 'parcelada' ? parseInt(newContaParcA) : undefined,
      totalParcelas: totalP,
      valorTotalNegociado: valTotalN,
      status: 'Pendente',
    };

    db.saveContaAPagar(checkBill, currentSpenderUser);
    setNewContaNome('');
    setNewContaValor('');
    setNewContaVenc('');
    setShowAddConta(false);
    reloadAllData();
  };

  const handlePagarConta = (id: string) => {
    const bill = contasAPagar.find(c => c.id === id);
    if (!bill) return;

    // Transfer the payment automatically to transaction list so everything synchronizes!
    const matchingCategory = categories.find(c => c.nome.toLowerCase() === bill.categoria.toLowerCase())?.id || 'cat-out';
    const transactionObj: Lancamento = {
      id: `lanc-bill-${Date.now()}`,
      tipo: '-',
      valor: bill.valorBase,
      descricao: `Pago: ${bill.nome}`,
      categoriaId: matchingCategory,
      subcategoriaId: '',
      responsavel: currentSpenderUser,
      data: new Date().toISOString().split('T')[0],
      pago: true,
      observacao: `Liquidação de conta registrada em Contas a Pagar: ${bill.tipo}`,
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    };

    db.saveLancamento(transactionObj, currentSpenderUser);

    // Turn bill status to 'Pago'
    const updated: ContaAPagar = {
      ...bill,
      status: 'Pago',
    };
    db.saveContaAPagar(updated, currentSpenderUser);
    reloadAllData();
  };

  const handleCreateMonthlySnapshot = () => {
    const freshSnapshot: SnapshotMes = {
      id: `snap-${selectedMonth}`,
      mes: selectedMonth,
      entradas: stats.entradas,
      saidas: stats.saidas,
      saldoFinal: stats.saldo,
      dadosJson: JSON.stringify(currentMonthLancamentos),
      criadoEm: new Date().toISOString(),
    };
    db.saveSnapshot(freshSnapshot);
    alert(`Fotografia de segurança gerada com sucesso para o mês de ${selectedMonth}!`);
    reloadAllData();
  };


  // --- VISUAL ELEMENTS AND GATING INTERFACE ---
  if (!isUnlocked) {
    return (
      <div className="min-h-screen bg-[#030712] relative overflow-hidden flex items-center justify-center p-4">
        {/* Futurist background high-end neon glowing blobs */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#ff3b8e] rounded-full blur-[140px] opacity-15" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-[#3b82f6] rounded-full blur-[140px] opacity-15" />

        <div className="w-full max-w-sm glass-panel py-8 px-6 rounded-3xl text-center relative border border-white/5 shadow-2xl">
          <div className="flex justify-center mb-4">
            <div className="relative p-4 rounded-2xl bg-gradient-to-tr from-pink-500/10 to-blue-500/10 border border-white/10 glow-pulse-pink">
              <Wallet className="w-10 h-10 text-pink-400" />
            </div>
          </div>
          <h1 className="text-xl font-extrabold tracking-tight font-sans text-gradient-pink">Família Danasa</h1>

          <form onSubmit={handleUnlock} className="mt-8 space-y-4">
            <div>
              <label className="block text-xs text-gray-500 mb-2 uppercase font-mono">Senha de Acesso Única</label>
              <input
                type="password"
                required
                maxLength={4}
                placeholder="••••"
                value={passcode}
                onChange={e => setPasscode(e.target.value)}
                className="w-full text-center text-xl tracking-widest font-bold font-mono bg-black/50 border border-gray-800 focus:border-pink-500 rounded-xl py-3 text-pink-400 focus:outline-none focus:ring-1 focus:ring-pink-500 transition-all placeholder:text-gray-800"
              />
            </div>

            {loginError && (
              <div className="text-xs text-red-400 font-semibold bg-red-950/20 py-1.5 px-3 rounded-lg border border-red-500/10">
                Senha incorreta. Verifique e tente novamente.
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-pink-500 hover:bg-pink-600 font-bold py-3 text-white rounded-xl transition-all cursor-pointer shadow-lg shadow-pink-500/25 active:scale-95"
            >
              Acessar Painel
            </button>
          </form>

          <div className="mt-8 text-[10px] text-gray-600 font-mono">
            Ambiente Seguro & Conexões Supabase Ativas
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen md:h-screen md:overflow-hidden bg-[#030712] text-white relative overflow-x-hidden flex flex-col md:flex-row font-sans">
      
      {/* Background Glows */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#3B82F6]/10 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/4 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-[#FF3B8E]/10 blur-[100px] rounded-full translate-y-1/3 -translate-x-1/4 pointer-events-none" />

      {/* --- SIDEBAR LATERAL COM SÍMBOLOS (NO EMOJIS) --- */}
      <aside className="hidden md:flex md:w-20 lg:w-24 shrink-0 md:border-r border-white/5 bg-black/40 md:flex-col items-center justify-between md:py-8 z-20 glass-panel md:h-screen md:sticky md:top-0">
        
        {/* Brand visual logo as clicking Wallet icon button for new transaction overlay */}
        <div className="flex md:flex-col items-center space-x-2 md:space-x-0 md:space-y-4">
          <button
            title="Adicionar Novo Lançamento"
            onClick={() => {
              setEditingLancamento(null);
              setIsNewLancFormOpen(true);
            }}
            className="w-10 h-10 rounded-xl bg-[#ff3b8e]/10 border border-[#ff3b8e]/30 flex items-center justify-center glow-pulse-pink hover:bg-[#ff3b8e]/20 hover:scale-105 active:scale-95 transition-all cursor-pointer group"
          >
            <Wallet className="w-5 h-5 text-pink-400 group-hover:text-pink-300" />
          </button>
          <span className="md:hidden text-xs font-extrabold text-gradient-pink">Família Danasa</span>
        </div>

        {/* Navigation Elements - Optimized smaller size & tighter spacing */}
        <nav className="flex md:flex-col overflow-x-auto md:overflow-x-visible space-x-1 md:space-x-0 md:space-y-1.5 py-1 md:py-0 w-full items-center justify-center">
          
          {isMobile ? (
            <>
              {/* 1. Lançamentos */}
              <button
                title="Lançamentos Financeiros"
                onClick={() => setCurrentTab('lancamentos')}
                className={`w-9 h-9 flex items-center justify-center rounded-lg transition-all border shrink-0 ${
                  currentTab === 'lancamentos'
                    ? 'bg-gradient-to-tr from-pink-500/20 to-blue-500/20 border-pink-500/50 text-pink-400'
                    : 'border-transparent text-gray-400 hover:text-gray-200'
                }`}
              >
                <Wallet className="w-4.5 h-4.5" />
              </button>

              {/* 2. Agenda */}
              <button
                title="Agenda & Calendário"
                onClick={() => setCurrentTab('agenda')}
                className={`w-9 h-9 flex items-center justify-center rounded-lg transition-all border shrink-0 ${
                  currentTab === 'agenda'
                    ? 'bg-gradient-to-tr from-pink-500/20 to-blue-500/20 border-pink-500/50 text-pink-400'
                    : 'border-transparent text-gray-400 hover:text-gray-200'
                }`}
              >
                <CalendarIcon className="w-4.5 h-4.5" />
              </button>

              {/* 3. Configurações/Ajustes */}
              <button
                title="Ajustes & Configurações"
                onClick={() => setCurrentTab('ajustes')}
                className={`w-9 h-9 flex items-center justify-center rounded-lg transition-all border shrink-0 ${
                  currentTab === 'ajustes'
                    ? 'bg-gradient-to-tr from-pink-500/20 to-blue-500/20 border-pink-500/50 text-pink-400'
                    : 'border-transparent text-gray-400 hover:text-gray-200'
                }`}
              >
                <Settings className="w-4.5 h-4.5" />
              </button>

              {/* 4. Adicionar Novo Lançamento */}
              <button
                title="Adicionar Novo Lançamento"
                onClick={() => {
                  setEditingLancamento(null);
                  setIsNewLancFormOpen(true);
                }}
                className="w-9 h-9 flex items-center justify-center rounded-lg transition-all border border-[#ff3b8e]/35 bg-[#ff3b8e]/10 text-pink-400 shrink-0 hover:bg-[#ff3b8e]/25 hover:scale-105 active:scale-95"
              >
                <Plus className="w-4.5 h-4.5" />
              </button>
            </>
          ) : (
            <>
              <button
                title="Dashboard Principal"
                onClick={() => setCurrentTab('dashboard')}
                className={`w-9 h-9 flex items-center justify-center rounded-lg transition-all border shrink-0 ${
                  currentTab === 'dashboard'
                    ? 'bg-gradient-to-tr from-pink-500/20 to-blue-500/20 border-pink-500/50 text-pink-400'
                    : 'border-transparent text-gray-400 hover:text-gray-200'
                }`}
              >
                <LayoutDashboard className="w-4.5 h-4.5" />
              </button>

              <button
                title="Lançamentos Financeiros"
                onClick={() => setCurrentTab('lancamentos')}
                className={`w-9 h-9 flex items-center justify-center rounded-lg transition-all border shrink-0 ${
                  currentTab === 'lancamentos'
                    ? 'bg-gradient-to-tr from-pink-500/20 to-blue-500/20 border-pink-500/50 text-pink-400'
                    : 'border-transparent text-gray-400 hover:text-gray-200'
                }`}
              >
                <Wallet className="w-4.5 h-4.5" />
              </button>

              <button
                title="Agenda & Calendário"
                onClick={() => {
                  setCurrentTab('agenda');
                }}
                className={`w-9 h-9 flex items-center justify-center rounded-lg transition-all border shrink-0 ${
                  currentTab === 'agenda'
                    ? 'bg-gradient-to-tr from-pink-500/20 to-blue-500/20 border-pink-500/50 text-pink-400'
                    : 'border-transparent text-gray-400 hover:text-gray-200'
                }`}
              >
                <CalendarIcon className="w-4.5 h-4.5" />
              </button>

              <button
                title="Performance & Análise"
                onClick={() => setCurrentTab('desempenho')}
                className={`w-9 h-9 flex items-center justify-center rounded-lg transition-all border shrink-0 ${
                  currentTab === 'desempenho'
                    ? 'bg-gradient-to-tr from-pink-500/20 to-blue-500/20 border-pink-500/50 text-pink-400'
                    : 'border-transparent text-gray-400 hover:text-gray-200'
                }`}
              >
                <TrendingUp className="w-4.5 h-4.5" />
              </button>

              <button
                title="Investimentos"
                onClick={() => setCurrentTab('investimentos')}
                className={`w-9 h-9 flex items-center justify-center rounded-lg transition-all border shrink-0 ${
                  currentTab === 'investimentos'
                    ? 'bg-gradient-to-tr from-pink-500/20 to-blue-500/20 border-pink-500/50 text-pink-400'
                    : 'border-transparent text-gray-400 hover:text-gray-200'
                }`}
              >
                <LineChart className="w-4.5 h-4.5" />
              </button>

              <button
                title="Contas a Pagar/Receber"
                onClick={() => setCurrentTab('contas')}
                className={`w-9 h-9 flex items-center justify-center rounded-lg transition-all border shrink-0 ${
                  currentTab === 'contas'
                    ? 'bg-gradient-to-tr from-pink-500/20 to-blue-500/20 border-pink-500/50 text-pink-400'
                    : 'border-transparent text-gray-400 hover:text-gray-200'
                }`}
              >
                <Wallet className="w-4.5 h-4.5" />
              </button>

              <button
                title="Cartões de Crédito"
                onClick={() => setCurrentTab('cartoes')}
                className={`w-9 h-9 flex items-center justify-center rounded-lg transition-all border shrink-0 ${
                  currentTab === 'cartoes'
                    ? 'bg-gradient-to-tr from-pink-500/20 to-blue-500/20 border-pink-500/50 text-pink-400'
                    : 'border-transparent text-gray-400 hover:text-gray-200'
                }`}
              >
                <CreditCard className="w-4.5 h-4.5" />
              </button>

              <button
                title="Seção Dízimos"
                onClick={() => setCurrentTab('dizimo')}
                className={`w-9 h-9 flex items-center justify-center rounded-lg transition-all border shrink-0 ${
                  currentTab === 'dizimo'
                    ? 'bg-gradient-to-tr from-pink-500/20 to-blue-500/20 border-pink-500/50 text-pink-400'
                    : 'border-transparent text-gray-400 hover:text-gray-200'
                }`}
              >
                <Heart className="w-4.5 h-4.5" />
              </button>

              <button
                title="Combustível"
                onClick={() => setCurrentTab('gasolina')}
                className={`w-9 h-9 flex items-center justify-center rounded-lg transition-all border shrink-0 ${
                  currentTab === 'gasolina'
                    ? 'bg-gradient-to-tr from-pink-500/20 to-blue-500/20 border-pink-500/50 text-pink-400'
                    : 'border-transparent text-gray-400 hover:text-gray-200'
                }`}
              >
                <Fuel className="w-4.5 h-4.5" />
              </button>

              <button
                title="Relatórios & Estatísticas"
                onClick={() => setCurrentTab('relatorios')}
                className={`w-9 h-9 flex items-center justify-center rounded-lg transition-all border shrink-0 ${
                  currentTab === 'relatorios'
                    ? 'bg-gradient-to-tr from-pink-500/20 to-blue-500/20 border-pink-500/50 text-pink-400'
                    : 'border-transparent text-gray-400 hover:text-gray-200'
                }`}
              >
                <FileText className="w-4.5 h-4.5" />
              </button>

              <button
                title="Ajustes & Configurações"
                onClick={() => setCurrentTab('ajustes')}
                className={`w-9 h-9 flex items-center justify-center rounded-lg transition-all border shrink-0 ${
                  currentTab === 'ajustes'
                    ? 'bg-gradient-to-tr from-pink-500/20 to-blue-500/20 border-pink-500/50 text-pink-400'
                    : 'border-transparent text-gray-400 hover:text-gray-200'
                }`}
              >
                <Settings className="w-4.5 h-4.5" />
              </button>
            </>
          )}

        </nav>

        {/* Lock button area - manual mobile/desktop button removed */}
        <div className="hidden md:flex flex-col items-center space-y-4">
          <button
            id="lock-btn"
            onClick={handleLock}
            className="text-xs text-gray-500 hover:text-red-400 cursor-pointer font-semibold transition-colors"
          >
            Sair
          </button>
        </div>
      </aside>

      {/* Main content viewport */}
      <main className={`flex-1 flex flex-col min-w-0 min-h-0 w-full overflow-y-auto ${isMobile ? 'bg-[#030712] p-4 pb-28' : 'p-6 md:p-8'}`}>
        
        {/* TOPBAR HEADER NOBRE */}
        <header id="header-danasa" className="flex flex-col md:flex-row items-start md:items-center justify-between pb-6 mb-6 border-b border-white/5 gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl md:text-2xl font-bold tracking-tight bg-gradient-to-r from-white via-white/80 to-white/50 bg-clip-text text-transparent">FAMÍLIA DANASA</h1>
              <div className="h-2 w-2 rounded-full bg-[#FF3B8E] animate-pulse shadow-[0_0_8px_#FF3B8E]" title="Conexão operacional ativa" />
            </div>
          </div>

          {/* Quick selectors: Month changer & Active User Indicator */}
          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            
            {/* Notification Bell Popover */}
            {!isMobile && (
              <div className="relative">
                <button
                  title="Notificações"
                  onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                  className="relative p-2 bg-gradient-to-tr from-[#3B82F6]/10 to-[#FF3B8E]/10 border border-gray-900 rounded-xl hover:scale-105 active:scale-95 transition-all text-gray-300 hover:text-white cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {pendingBillsNotifications.length > 0 && (
                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-pink-500 animate-pulse ring-2 ring-black" />
                  )}
                </button>

                {isNotificationsOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsNotificationsOpen(false)} />
                    <div className="absolute right-0 mt-2 w-72 bg-slate-900/95 border border-gray-900 rounded-xl shadow-2xl p-4 z-50 animate-fade-in divide-y divide-gray-900">
                      <div className="pb-2 mb-2 flex items-center justify-between">
                        <span className="text-xs font-bold text-pink-400 font-mono">Notificações</span>
                        <span className="text-[9px] font-mono text-gray-400 bg-white/5 px-2 py-0.5 rounded-full">
                          {pendingBillsNotifications.length} Contas
                        </span>
                      </div>
                      {pendingBillsNotifications.length === 0 ? (
                        <div className="text-xs text-center text-white/40 py-4">Tudo em dia! Sem contas próximas.</div>
                      ) : (
                        <div className="max-h-60 overflow-y-auto space-y-2 pt-2 scrollbar-thin">
                          {pendingBillsNotifications.map(bill => (
                            <div key={bill.id} className="text-[11px] bg-black/30 p-2 rounded-lg border border-gray-900">
                              <div className="font-semibold text-white">{bill.nome}</div>
                              <div className="flex justify-between items-center mt-1 font-mono text-gray-400 text-[10px]">
                                <span>Vencimento: {bill.proximoVencimento}</span>
                                <span className="text-pink-400">R$ {bill.valorBase.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Selected Month Changer */}
            <div className="relative">
              <button
                onClick={() => setIsDropdownMonthOpen(!isDropdownMonthOpen)}
                className="flex items-center space-x-2 bg-gradient-to-tr from-[#3B82F6]/10 to-[#FF3B8E]/10 border border-gray-900 rounded-xl px-4 py-2 text-xs font-bold text-pink-400 hover:scale-102 active:scale-98 transition-all cursor-pointer backdrop-blur-xl"
              >
                <span className="capitalize">{formatMonthName(selectedMonth)}</span>
                <ChevronDown className="w-3.5 h-3.5 text-pink-400" />
              </button>

              {isDropdownMonthOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsDropdownMonthOpen(false)} />
                  <div className="absolute right-0 mt-2 w-52 bg-slate-900/95 border border-gray-900 rounded-xl shadow-2xl p-1 z-50 animate-fade-in divide-y divide-gray-900 max-h-60 overflow-y-auto">
                    {(isMobile ? allowedMobileMonths : uniqueMonths).map(m => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setSelectedMonth(m);
                          setIsDropdownMonthOpen(false);
                        }}
                        className={`w-full text-left px-3.5 py-2 text-xs rounded-lg transition-colors cursor-pointer flex justify-between items-center ${
                          selectedMonth === m
                            ? 'bg-pink-500/10 text-pink-400 font-bold'
                            : 'text-white/70 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <span className="capitalize">{formatMonthName(m)}</span>
                        {selectedMonth === m && <Check className="w-3.5 h-3.5 text-pink-400" />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Sair/Logout option on Mobile */}
            {isMobile && (
              <button
                title="Sair do painel"
                onClick={handleLock}
                className="p-2 bg-gradient-to-tr from-pink-500/10 to-blue-500/10 border border-gray-900 rounded-xl hover:scale-105 active:scale-95 transition-all text-gray-400 hover:text-red-400 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}

            {/* Launch launcher modal shortcut */}
            <button
              id="novo-lancamento-btn"
              onClick={() => {
                setEditingLancamento(null);
                setIsNewLancFormOpen(true);
              }}
              className="hidden md:flex items-center space-x-1.5 font-extrabold uppercase tracking-widest bg-gradient-to-r from-[#FF3B8E] to-[#3B82F6] text-[10px] text-white px-5 py-2.5 rounded-full shadow-[0_0_20px_rgba(255,59,142,0.3)] transition-all hover:scale-105 active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4 border-w-3" />
              <span>Novo Lançamento</span>
            </button>
          </div>
        </header>



        {/* Special celebration matching alerts (Nov 15, Feb 21 birthdays / 結婚 anniversary dia 7) */}
        {specialCelebration.tipo && (
          <div className="bg-gradient-to-tr from-red-500/10 via-pink-500/10 to-blue-500/15 border border-pink-500/20 rounded-2xl p-4 mb-6 animate-pulse hover:animate-none flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-3.5">
              <span className="text-2xl">💖</span>
              <div>
                <h4 className="text-xs font-extrabold uppercase text-pink-400 tracking-wider">Compromisso Celebração Especial</h4>
                <p className="text-xs text-gray-200 mt-1 font-medium">{specialCelebration.mensagem}</p>
              </div>
            </div>
            {specialCelebration.bodas && (
              <div className="bg-black/60 p-2.5 px-4 rounded-xl text-center border border-pink-500/20">
                <span className="text-[10px] text-gray-500 font-mono block uppercase">Bodas Atuais</span>
                <span className="text-xs font-bold text-pink-400">{specialCelebration.bodas}</span>
                <p className="text-[9px] text-gray-400 mt-0.5">{specialCelebration.tempoCasamento} unidos!</p>
              </div>
            )}
          </div>
        )}

        {/* --- DYNAMIC VIEWPORT TABS ROUTER --- */}
        <div className="flex-1">
          {/* A. MOBILE VIEW - Gated and simplified representation */}
          {isMobile ? (
            <div className="space-y-4">
              
              {/* IF TABS ARE CORRESPONDING: */}
              {currentTab === 'lancamentos' && (
                <div className="space-y-4 animate-fadeIn">
                  
                  {/* Daily Versículo Widget (Semente do Dia) */}
                  <div className="bg-gradient-to-tr from-pink-950/15 via-black/40 to-blue-950/15 p-4 rounded-2xl border border-gray-900 relative overflow-hidden">
                    <div className="absolute top-1 right-2 p-1 font-mono text-[8px] text-[#ff3b8e]/40 uppercase tracking-widest">
                      Semente do Dia
                    </div>
                    <div className="flex items-start space-x-2.5">
                      <span role="img" aria-label="pigeon" className="text-base shrink-0">🕊️</span>
                      <div>
                        <p className="text-xs italic text-gray-300 leading-relaxed">"{currentVersiculo.texto}"</p>
                        <span className="text-[10px] font-bold text-pink-400 mt-1 block font-mono">— {currentVersiculo.ref}</span>
                      </div>
                    </div>
                  </div>

                  {/* Financial Pocket Quick balance statistics: mobile displays requested top cards of current available money */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-gray-950/60 p-3.5 rounded-xl border border-gray-900">
                      <span className="text-[9px] text-gray-500 uppercase font-mono block">Saldo Atual (Livre)</span>
                      <span className="text-lg font-black font-mono text-gradient-pink">
                        R$ {stats.saldo.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                      </span>
                      <p className="text-[8px] text-gray-500 mt-1 block font-mono">Exclui poupança/caixinhas</p>
                    </div>

                    <div className="bg-gray-950/60 p-3.5 rounded-xl border border-gray-900">
                      <span className="text-[9px] text-gray-500 uppercase font-mono block">Entradas / Saídas</span>
                      <div className="space-y-1 mt-1 text-xs font-mono font-bold">
                        <div className="text-emerald-400 font-mono">+{stats.entradas.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</div>
                        <div className="text-red-400 font-mono">-{stats.saidas.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</div>
                      </div>
                    </div>
                  </div>



                  {/* Table listings on mobile with custom action items */}
                  <div className="bg-black/40 border border-gray-900 rounded-2xl overflow-hidden glass-panel">
                    <div className="flex items-center justify-between p-4 border-b border-gray-900 bg-black/20">
                      <span className="text-[10px] text-white/40 font-bold uppercase tracking-widest font-mono">Registros ({filteredLancamentosList.length})</span>
                    </div>

                    {filteredLancamentosList.length === 0 ? (
                      <div className="text-xs text-center text-white/45 py-12">Nenhum lançamento encontrado.</div>
                    ) : (
                      <div className="divide-y divide-gray-900">
                        {filteredLancamentosList.map(item => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between p-3 hover:bg-gray-900/30 transition-colors text-xs"
                          >
                            <div className="flex items-start space-x-2.5 min-w-0">
                              <span
                                className={`h-6 w-6 rounded-full flex items-center justify-center font-bold font-mono text-[9px] uppercase shrink-0 ${
                                  item.tipo === '+' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                                }`}
                              >
                                {item.responsavel}
                              </span>
                              <div className="min-w-0">
                                <div className="font-semibold text-gray-200 truncate">{item.descricao}</div>
                                <div className="text-[10px] text-gray-400 font-mono mt-0.5 flex flex-wrap gap-1">
                                  <span>{item.data}</span>
                                  <span>•</span>
                                  <span className="text-pink-400 bg-pink-950/15 py-0.2 px-1 rounded font-bold text-[8px] uppercase">
                                    {categories.find(c => c.id === item.categoriaId)?.nome || 'Outros'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center space-x-2 shrink-0">
                              <div className="text-right">
                                <span
                                  className={`font-mono text-xs font-bold block ${
                                    item.tipo === '+' ? 'text-emerald-400' : 'text-red-400'
                                  }`}
                                >
                                  {item.tipo}R$ {item.valor.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                                </span>
                              </div>

                              {selectedMonth === currentRealMonthStr && (
                                <div className="flex space-x-0.5">
                                  <button
                                    id={`edit-lanc-m-${item.id}`}
                                    onClick={() => {
                                      setEditingLancamento(item);
                                      setIsNewLancFormOpen(true);
                                    }}
                                    className="text-[10px] bg-gray-900 hover:bg-pink-500/10 hover:text-pink-400 border border-gray-850 px-1.5 py-1 rounded transition-colors font-bold cursor-pointer"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    id={`del-lanc-m-${item.id}`}
                                    onClick={() => {
                                      if (confirm('Tem certeza de colocar esse lançamento na lixeira?')) {
                                        db.deleteLancamento(item.id, currentSpenderUser);
                                        reloadAllData();
                                      }
                                    }}
                                    className="text-[10px] text-red-500 bg-red-950/10 hover:bg-red-500 hover:text-white px-1.5 py-1 rounded transition-colors cursor-pointer"
                                  >
                                    Del
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                </div>
              )}

              {/* Agenda (eventos e tarefas, não exibir contas) */}
              {currentTab === 'agenda' && (
                <div className="animate-fadeIn">
                  <AgendaCalendar
                    agendaItems={agendaItems}
                    lancamentos={lancamentos}
                    onAddAgendaItem={(item) => {
                      db.saveAgendaItem(item, currentSpenderUser);
                      reloadAllData();
                    }}
                    onDeleteAgendaItem={(id) => {
                      db.deleteAgendaItem(id, currentSpenderUser);
                      reloadAllData();
                    }}
                    currentResponsavel={currentSpenderUser}
                    isMobile={true}
                  />
                </div>
              )}

              {/* Ajustes / Configurações */}
              {currentTab === 'ajustes' && (
                <div className="space-y-6 animate-fadeIn">
                  <CategoriasConfig
                    categories={categories}
                    subcategories={subcategories}
                    onRefresh={reloadAllData}
                    currentResponsavel={currentSpenderUser}
                  />

                  {/* Backup Actions / Trash on mobile */}
                  <div className="bg-gray-950/40 border border-gray-900 rounded-2xl p-4 text-xs font-sans space-y-4">
                    <div>
                      <span className="text-xs font-bold text-gray-200 uppercase pb-2 block border-b border-gray-900">Backup & Importação Integrada</span>
                      <p className="text-gray-400 text-[11px] leading-relaxed mt-2">
                        Exportar backup criptografado do sistema ou restaure a partir de um arquivo JSON.
                      </p>
                      
                      <div className="flex gap-2 pt-2">
                        <button
                          onClick={handleExportCSV}
                          className="flex items-center space-x-1 cursor-pointer bg-pink-500/20 text-pink-400 border border-pink-500/30 rounded-xl px-3 py-2 font-semibold"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Backup</span>
                        </button>

                        <label className="flex items-center space-x-1 cursor-pointer bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-xl px-3 py-2 font-semibold">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Restaurar</span>
                          <input
                            type="file"
                            accept=".json"
                            onChange={handleImportJsonFile}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    <div className="border-t border-gray-900 pt-3 flex justify-between items-center">
                      <span className="text-xs font-bold text-gray-200 uppercase">Recycle Bin (Lixeira)</span>
                      {lixeira.length > 0 && (
                        <button
                          onClick={() => {
                            if (confirm('Tem certeza de esvaziar permanentemente toda a lixeira?')) {
                              db.esvaziarLixeira(currentSpenderUser);
                              reloadAllData();
                            }
                          }}
                          className="text-red-400 hover:text-red-300 font-semibold cursor-pointer"
                        >
                          Esvaziar
                        </button>
                      )}
                    </div>

                    {lixeira.length === 0 ? (
                      <div className="text-center py-4 text-gray-500 text-[11px]">Lixeira vazia.</div>
                    ) : (
                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                        {lixeira.map(trash => (
                          <div key={trash.id} className="bg-black/45 p-2 rounded border border-gray-900 flex justify-between items-center text-[11px]">
                            <span className="text-gray-300 truncate">"{trash.dados.nome || trash.dados.descricao || trash.dados.titulo || 'Item'}"</span>
                            <button
                              onClick={() => {
                                db.restoreItem(trash.id, currentSpenderUser);
                                reloadAllData();
                              }}
                              className="text-blue-400 hover:underline cursor-pointer"
                            >
                              Restaurar
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

            </div>
          ) : (
            // B. PC VIEW - Fully integrated multi-functional module sheets
            <div>
              
              {/* Tab Router Render Panels */}
              {currentTab === 'dashboard' && (
                <div className="space-y-6">
                  
                  {/* Daily Versículo Widget (Somente no Dashboard) */}
                  <div className="bg-gradient-to-tr from-pink-950/15 via-black/40 to-blue-950/15 p-4 rounded-2xl border border-white/5 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-2 font-mono text-[9px] text-[#ff3b8e]/30 uppercase tracking-widest">
                      Semente do Dia
                    </div>
                    <div className="flex items-start space-x-3">
                      <span role="img" aria-label="pigeon" className="text-lg">🕊️</span>
                      <div>
                        <p className="text-xs italic text-gray-300">"{currentVersiculo.texto}"</p>
                        <span className="text-[10px] font-bold text-pink-400 mt-1.5 block font-mono">— {currentVersiculo.ref}</span>
                      </div>
                    </div>
                  </div>

                  {/* Patrimônio Consolidado Hero Dashboard Card with Custom Breakdown */}
                  <div className="bg-gradient-to-r from-pink-500/5 via-purple-500/5 to-blue-500/5 border border-white/10 rounded-2xl p-6 relative overflow-hidden shadow-xl backdrop-blur-xl">
                    <div className="absolute right-3 top-3 opacity-10 font-mono text-[9px] text-[#FF3B8E] tracking-widest">PATRIMÔNIO CONSOLIDADO</div>
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                      <div>
                        <span className="text-[10px] text-pink-400 uppercase font-black tracking-widest block mb-1">Patrimônio Consolidado Familiar (Consolidação de Ativos)</span>
                        <div className="font-mono text-3xl font-black text-white flex items-baseline">
                          R$ {patrimonioConsolidadoStats.patrimonioConsolidado.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                          <span className="ml-2 text-xs font-normal text-white/50">(Soma Global)</span>
                        </div>
                        <p className="text-xs text-white/40 mt-1.5 font-sans">
                          Soma global unificando saldos livres de circulação diária, caixinhas digitais de investimento programado e aplicações financeiras ativas em custódia.
                        </p>
                      </div>

                      {/* Explicit components breakdown badge grid */}
                      <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto shrink-0">
                        <div className="bg-black/40 border border-white/5 p-3 rounded-xl min-w-[130px]">
                          <span className="text-[9px] text-white/40 block font-bold uppercase">💵 Dinheiro Livre</span>
                          <span className="font-mono text-xs font-extrabold text-white">
                            R$ {patrimonioConsolidadoStats.saldoLivreDinheiro.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                          </span>
                        </div>
                        <div className="bg-black/40 border border-white/5 p-3 rounded-xl min-w-[130px]">
                          <span className="text-[9px] text-white/40 block font-bold uppercase">📦 Nas Caixinhas</span>
                          <span className="font-mono text-xs font-extrabold text-[#3B82F6]">
                            R$ {patrimonioConsolidadoStats.totalCaixinhas.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                          </span>
                        </div>
                        <div className="bg-black/40 border border-white/5 p-3 rounded-xl min-w-[130px]">
                          <span className="text-[9px] text-white/40 block font-bold uppercase">📈 Investido</span>
                          <span className="font-mono text-xs font-extrabold text-emerald-400">
                            R$ {patrimonioConsolidadoStats.totalInvestimentos.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Cards Row */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
                    <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-5 flex flex-col justify-center glass-panel">
                      <span className="text-[10px] text-white/40 uppercase font-bold tracking-widest">Saldo Atual Disponível</span>
                      <div className="font-mono text-2xl font-semibold text-gradient-pink mt-1">
                        R$ {stats.saldo.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                      </div>
                      <p className="text-[10px] text-white/40 mt-2 font-mono">Exclui valores de caixinha</p>
                    </div>

                    <div className="bg-white/5 backdrop-blur-xl border border-white/10 border-l-4 border-l-[#3B82F6] rounded-2xl p-5 flex flex-col justify-center glass-panel">
                      <span className="text-[10px] text-white/40 uppercase font-bold tracking-widest">Total Entradas</span>
                      <div className="font-mono text-2xl font-semibold text-[#3B82F6] mt-1">
                        +R$ {stats.entradas.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                      </div>
                      <p className="text-[10px] text-white/40 mt-2">Valores creditados no mês</p>
                    </div>

                    <div className="bg-white/5 backdrop-blur-xl border border-white/10 border-l-4 border-l-[#FF3B8E] rounded-2xl p-5 flex flex-col justify-center glass-panel">
                      <span className="text-[10px] text-white/40 uppercase font-bold tracking-widest">Total Saídas</span>
                      <div className="font-mono text-2xl font-semibold text-[#FF3B8E] mt-1">
                        -R$ {stats.saidas.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                      </div>
                      <p className="text-[10px] text-white/40 mt-2">Débito total consolidado</p>
                    </div>

                    <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-5 flex flex-col justify-center glass-panel-neon-pink">
                      <span className="text-[10px] text-pink-400 uppercase font-bold tracking-widest">Guardado na Caixinha</span>
                      <div className="font-mono text-2xl font-semibold text-pink-400 mt-1">
                        R$ {stats.caixinhasSoma.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                      </div>
                      <p className="text-[10px] text-pink-400/55 mt-2">Investimentos e reservas</p>
                    </div>
                  </div>

                  {/* Insights Section with Automatic Analysis and evolution chart */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Insights Box */}
                    <div className="col-span-1 bg-gray-950/40 p-5 rounded-2xl border border-gray-900 glass-panel">
                      <div className="flex items-center space-x-1.5 pb-3 border-b border-gray-900 mb-3 text-pink-400">
                        <Sparkles className="w-4 h-4" />
                        <span className="text-xs font-extrabold uppercase font-sans">Análise Automatizada de Hábitos (IA)</span>
                      </div>
                      
                      {isAiForecastLoading ? (
                        <div className="py-12 text-center text-xs text-blue-400 font-mono animate-pulse">
                          Consolidadando lançamentos em modelos de inteligência artificial...
                        </div>
                      ) : forecastResult ? (
                        <div className="space-y-3 test-xs">
                          <div>
                            <span className="text-[10px] uppercase font-mono text-blue-400">Projeção Próximos Gastos</span>
                            <p className="text-xs font-mono text-gray-300 mt-1">Previsão Entradas: R$ {forecastResult.previsaoEntradas}</p>
                            <p className="text-xs font-mono text-gray-300">Previsão Saídas do Período: R$ {forecastResult.previsaoSaidas}</p>
                          </div>

                          <div>
                            <span className="text-[10px] uppercase font-mono text-pink-400">Possíveis Gargalos</span>
                            <ul className="list-disc pl-4 text-xs text-gray-400 space-y-1 mt-1">
                              {forecastResult.maioresGargalos?.map((item: string, idx: number) => (
                                <li key={idx}>{item}</li>
                              ))}
                            </ul>
                          </div>

                          <div>
                            <span className="text-[10px] uppercase font-mono text-emerald-400">Gestão de Alocação recomendada</span>
                            <p className="text-[11px] text-gray-400 mt-1">{forecastResult.recomendacaoInvestimento}</p>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <p className="text-xs text-gray-500 mb-3">Gere previsões baseadas no histórico real de gastos da Família.</p>
                          <button
                            id="run-forecast-btn"
                            onClick={buildForecastPrediction}
                            className="text-xs font-bold border border-pink-500/30 text-pink-400 py-2 px-4 rounded-xl hover:bg-pink-500/10 cursor-pointer transition-all"
                          >
                            Executar Análise de Hábitos
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Evolução / Gastos Categories division chart list */}
                    <div className="col-span-2 bg-gray-950/40 p-5 rounded-2xl border border-gray-900 glass-panel">
                      <span className="text-xs text-gray-300 font-bold uppercase block pb-3 border-b border-gray-900">Onde foi meu Dinheiro? (Distribuição Categorias)</span>
                      
                      {currentMonthLancamentos.length === 0 ? (
                        <div className="p-12 text-center text-xs text-gray-500">Nenhum lançamento correspondente cadastrado neste mês para gráfico.</div>
                      ) : (
                        <div className="space-y-4 pt-3.5">
                          {/* Render Categories and Subcategories weight */}
                          {categories.map(cat => {
                            const matchLancs = currentMonthLancamentos.filter(l => l.categoriaId === cat.id && l.tipo === '-');
                            const sum = matchLancs.reduce((acc, current) => acc + current.valor, 0);
                            if (sum === 0) return null;
                            const perc = (sum / (stats.saidas || 1)) * 100;
                            return (
                              <div key={cat.id} className="space-y-1">
                                <div className="flex items-center justify-between text-xs font-mono">
                                  <span className="flex items-center text-gray-200">
                                    <span className="w-2.5 h-2.5 rounded mr-1.5" style={{backgroundColor: cat.cor}} />
                                    {cat.nome}
                                  </span>
                                  <span className="text-gray-400">R$ {sum.toLocaleString('pt-BR', {minimumFractionDigits: 2})} ({perc.toFixed(1)}%)</span>
                                </div>
                                <div className="w-full bg-black/60 h-1.5 rounded-full overflow-hidden">
                                  <div className="h-full rounded-full transition-all" style={{width: `${perc}%`, backgroundColor: cat.cor}} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                </div>
              )}

              {currentTab === 'lancamentos' && (
                <div className="space-y-4">
                  {/* Search filters toolbar pane */}
                  <div className="bg-gray-95 /40 border border-gray-900 p-4 rounded-2xl grid grid-cols-2 md:grid-cols-6 gap-3 text-xs glass-panel">
                    <div className="col-span-2 relative">
                      <Search className="w-4 h-4 text-gray-500 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="Pesquisar descrição..."
                        value={searchDesc}
                        onChange={e => setSearchDesc(e.target.value)}
                        className="w-full bg-black border border-gray-850 py-2.5 pl-9 pr-3 rounded-xl focus:outline-none"
                      />
                    </div>

                    <select
                      value={filterCat}
                      onChange={e => {
                        setFilterCat(e.target.value);
                        setFilterSub('');
                      }}
                      className="bg-black border border-gray-850 py-2 px-3 rounded-xl focus:outline-none"
                    >
                      <option value="">Todas Categorias</option>
                      {categories.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                    </select>

                    <select
                      value={filterSub}
                      onChange={e => setFilterSub(e.target.value)}
                      className="bg-black border border-gray-850 py-2 px-3 rounded-xl focus:outline-none"
                    >
                      <option value="">Todas Subcategorias</option>
                      {subcategories.filter(s => !filterCat || s.categoriaId === filterCat).map(s => (
                        <option key={s.id} value={s.id}>{s.nome}</option>
                      ))}
                    </select>

                    <select
                      value={filterOrigin}
                      onChange={e => setFilterOrigin(e.target.value)}
                      className="bg-black border border-gray-850 py-2 px-3 rounded-xl focus:outline-none focus:border-pink-500"
                    >
                      <option value="">Todos Origem</option>
                      <option value="I">Ivan (I)</option>
                      <option value="V">Veronica (V)</option>
                      <option value="N">Nicoli (N)</option>
                      <option value="F">Família (F)</option>
                    </select>

                    <select
                      value={filterTipo}
                      onChange={e => setFilterTipo(e.target.value)}
                      className="bg-black border border-gray-850 py-2 px-3 rounded-xl focus:outline-none"
                    >
                      <option value="">Receita e Despesa</option>
                      <option value="+">Receita (+)</option>
                      <option value="-">Despesa (-)</option>
                    </select>
                  </div>

                  {/* Table listings */}
                  <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden glass-panel">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border-b border-white/5 bg-black/20 gap-3">
                      <div className="flex items-center space-x-3">
                        <span className="text-[10px] text-white/40 font-bold uppercase tracking-widest font-mono">Registros Financeiros ({filteredLancamentosList.length})</span>
                        <button
                          onClick={() => {
                            setEditingLancamento(null);
                            setIsNewLancFormOpen(true);
                          }}
                          className="bg-pink-500 hover:bg-pink-600 text-white px-3 py-1.5 rounded-xl font-bold font-sans flex items-center space-x-1.5 transition-all text-xs cursor-pointer shadow-[0_0_12px_rgba(255,59,142,0.3)] hover:scale-102 active:scale-98"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Adicionar Lançamento</span>
                        </button>
                      </div>
                      <div className="flex space-x-2 text-xs">
                        <button
                          onClick={() => {
                            setSortBy('data');
                            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                          }}
                          className={`py-1 px-3 border border-white/5 rounded-xl font-semibold transition-all cursor-pointer ${
                            sortBy === 'data' ? 'bg-[#FF3B8E]/10 text-[#FF3B8E] border-[#FF3B8E]/35 shadow-[0_0_8px_rgba(255,59,142,0.15)]' : 'text-white/40 hover:text-white/70'
                          }`}
                        >
                          Ordenar Data ({sortOrder})
                        </button>
                        <button
                          onClick={() => {
                            setSortBy('valor');
                            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                          }}
                          className={`py-1 px-3 border border-white/5 rounded-xl font-semibold transition-all ${
                            sortBy === 'valor' ? 'bg-[#FF3B8E]/10 text-[#FF3B8E] border-[#FF3B8E]/35 shadow-[0_0_8px_rgba(255,59,142,0.15)]' : 'text-white/40 hover:text-white/70'
                          }`}
                        >
                          Ordenar Valor ({sortOrder})
                        </button>
                      </div>
                    </div>

                    {filteredLancamentosList.length === 0 ? (
                      <div className="text-xs text-center text-white/45 py-12">Nenhum lançamento coincide com os filtros estabelecidos.</div>
                    ) : (
                      <div className="divide-y divide-white/5">
                        {filteredLancamentosList.map(item => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between p-3.5 hover:bg-white/5 transition-colors text-xs"
                          >
                            <div className="flex items-start space-x-3.5">
                              <span
                                className={`h-6 w-6 rounded-full flex items-center justify-center font-bold font-mono text-[9px] uppercase ${
                                  item.tipo === '+' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                                }`}
                              >
                                {item.responsavel}
                              </span>
                              <div>
                                <div className="font-semibold text-gray-150">{item.descricao}</div>
                                <div className="text-[10px] text-gray-400 font-mono mt-0.5 flex space-x-2">
                                  <span>{item.data}</span>
                                  <span>•</span>
                                  <span className="text-pink-400 bg-pink-950/10 py-0.5 px-1.5 rounded font-bold text-[9px] uppercase">
                                    {categories.find(c => c.id === item.categoriaId)?.nome || 'Outros'}
                                  </span>
                                  {item.vincularPessoa && <span>• Devendo: {item.vincularPessoa}</span>}
                                  {item.carroKm && <span>• Combustível ({item.carroKm} KM)</span>}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center space-x-4">
                              <span
                                className={`font-mono text-xs font-bold leading-none ${
                                  item.tipo === '+' ? 'text-emerald-400' : 'text-red-400'
                                }`}
                              >
                                {item.tipo}R$ {item.valor.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                              </span>

                              <div className="flex space-x-1">
                                <button
                                  id={`edit-lanc-pc-${item.id}`}
                                  onClick={() => {
                                    setEditingLancamento(item);
                                    setIsNewLancFormOpen(true);
                                  }}
                                  className="text-[10px] bg-gray-900 hover:bg-pink-500/10 hover:text-pink-400 border border-gray-850 px-2 py-1 rounded transition-colors font-bold cursor-pointer"
                                >
                                  Editar
                                </button>
                                <button
                                  id={`delete-lanc-pc-${item.id}`}
                                  onClick={() => {
                                    if (confirm('Tem certeza de colocar esse lançamento na lixeira?')) {
                                      db.deleteLancamento(item.id, currentSpenderUser);
                                      reloadAllData();
                                    }
                                  }}
                                  className="text-[10px] text-red-400 bg-red-950/10 hover:bg-red-500 hover:text-white px-2 py-1 rounded transition-colors cursor-pointer"
                                >
                                  Excluir
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                </div>
              )}

              {currentTab === 'agenda' && (
                <AgendaCalendar
                  agendaItems={agendaItems}
                  lancamentos={lancamentos}
                  onAddAgendaItem={(item) => {
                    db.saveAgendaItem(item, currentSpenderUser);
                    reloadAllData();
                  }}
                  onDeleteAgendaItem={(id) => {
                    db.deleteAgendaItem(id, currentSpenderUser);
                    reloadAllData();
                  }}
                  currentResponsavel={currentSpenderUser}
                />
              )}

              {currentTab === 'desempenho' && (
                <div className="space-y-6">
                  {/* Performance Analysis tabs - Separates month vs year */}
                  <div className="p-4 bg-gray-950/40 rounded-2xl border border-gray-900 glass-panel">
                    <span className="text-xs text-gray-500 font-mono uppercase tracking-widest block mb-4 text-center">Controle Consolidado e Evolução Patrimonial</span>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs divide-y md:divide-y-0 md:divide-x divide-gray-900">
                      
                      {/* Month column */}
                      <div className="space-y-3 pr-0 md:pr-6">
                        <span className="text-xs text-pink-400 font-extrabold pb-2 block border-b border-gray-900 uppercase">Resumo Mês ({selectedMonth})</span>
                        <div className="space-y-2 font-mono font-bold">
                          <div className="flex justify-between">
                            <span className="text-gray-400 font-sans font-normal">Entradas</span>
                            <span className="text-emerald-400">+R$ {stats.entradas.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400 font-sans font-normal">Saídas</span>
                            <span className="text-red-400">-R$ {stats.saidas.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                          </div>
                          <div className="flex justify-between border-t border-gray-900 pt-2 text-sm">
                            <span className="text-gray-300 font-sans">Saldo do Período</span>
                            <span className={stats.saldo >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                              R$ {stats.saldo.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Year column */}
                      <div className="space-y-3 pt-6 md:pt-0 pl-0 md:pl-6">
                        <span className="text-xs text-blue-400 font-extrabold pb-2 block border-b border-gray-900 uppercase">Resumo Acumulado de {selectedMonth.substring(0, 4)}</span>
                        
                        {(() => {
                          const yearPrefix = selectedMonth.substring(0, 4);
                          const yearLancs = lancamentos.filter(l => l.data.startsWith(yearPrefix));
                          let yrIn = 0;
                          let yrOut = 0;
                          yearLancs.forEach(l => {
                            if (l.tipo === '+') yrIn += l.valor;
                            else yrOut += l.valor;
                          });

                          return (
                            <div className="space-y-2 font-mono font-bold">
                              <div className="flex justify-between">
                                <span className="text-gray-400 font-sans font-normal">Soma Entradas</span>
                                <span className="text-emerald-400">+R$ {yrIn.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400 font-sans font-normal">Soma Saídas</span>
                                <span className="text-red-400">-R$ {yrOut.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                              </div>
                              <div className="flex justify-between border-t border-gray-900 pt-2 text-sm font-black">
                                <span className="text-gray-300 font-sans">Saldo Acumulado</span>
                                <span className={yrIn - yrOut >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                                  R$ {(yrIn - yrOut).toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                                </span>
                              </div>
                            </div>
                          );
                        })()}
                      </div>

                    </div>
                  </div>

                  {/* Detailed investments layout */}
                  <div className="bg-gray-95 /40 border border-gray-900 p-5 rounded-2xl glass-panel space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-gray-900">
                      <div className="flex items-center space-x-1.5 text-pink-400">
                        <SlidersHorizontal className="w-4 h-4" />
                        <span className="text-xs font-extrabold uppercase">Ativos Financeiros & Investimentos</span>
                      </div>
                      
                      <button
                        onClick={() => setShowAddInvest(true)}
                        className="bg-pink-500 hover:bg-pink-600 text-white rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                      >
                        + Novo Investimento
                      </button>
                    </div>

                    {investimentos.length === 0 ? (
                      <div className="text-xs text-gray-500 text-center py-6">Nenhum investimento indexado ainda. Registre acima.</div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {investimentos.map(inv => (
                          <div key={inv.id} className="bg-black/40 border border-gray-850 rounded-xl p-3 text-xs flex justify-between items-center">
                            <div>
                              <span className="font-bold text-gray-200">{inv.nome}</span>
                              <p className="text-[10px] text-gray-400 mt-0.5">{inv.tipo}</p>
                            </div>
                            <div className="text-right font-mono">
                              <span className="font-bold text-pink-400">R$ {inv.valorAplicado.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                              <p className="text-[10px] text-emerald-400">Rendimento +{inv.rendimento}%</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {currentTab === 'caixinhas' && (
                <div className="space-y-6">
                  {/* Caixinhas details */}
                  <div className="bg-gray-950/40 border border-gray-900 p-5 rounded-2xl glass-panel space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-gray-900">
                      <div>
                        <span className="text-xs font-extrabold uppercase text-pink-400 block">Reservas Financeiras Automáticas (Caixinhas)</span>
                        <p className="text-[10px] text-gray-550 mt-1">Crie depósitos para finalidades especiais. Retire valores sem somar à despesa do mês.</p>
                      </div>
                      <button
                        onClick={() => setShowAddCaixinha(true)}
                        className="bg-pink-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-pink-600 cursor-pointer"
                      >
                        Criar Caixinha
                      </button>
                    </div>

                    {caixinhas.length === 0 ? (
                      <div className="text-xs text-center text-gray-500 py-12">Nenhuma caixinha cadastrada. Crie uma acima para guardar valores!</div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {caixinhas.map(box => {
                          const progress = box.valorAlvo ? (box.valorAtual / box.valorAlvo) * 100 : 0;
                          return (
                            <div key={box.id} className="bg-black/40 p-4 border border-gray-850 rounded-xl text-xs space-y-3">
                              <div className="flex justify-between font-bold">
                                <span className="text-gray-250 text-sm">{box.nome}</span>
                                <div className="text-right font-mono">
                                  <span className="text-pink-400 text-sm">R$ {box.valorAtual.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                                  {box.valorAlvo && (
                                    <span className="text-gray-500 text-[10px] block font-normal">Limite Alvo: R$ {box.valorAlvo}</span>
                                  )}
                                </div>
                              </div>
                              {box.valorAlvo && (
                                <div className="space-y-1">
                                  <div className="w-full bg-black/60 h-1 rounded-full overflow-hidden">
                                    <div className="h-full rounded-full bg-gradient-to-r from-pink-500 to-blue-500 transition-all" style={{width: `${progress}%`}} />
                                  </div>
                                  <span className="text-[9px] font-mono text-gray-500 block text-right">{progress.toFixed(1)}% Completo</span>
                                </div>
                              )}

                              <div className="flex justify-end space-x-1">
                                <button
                                  onClick={() => {
                                    const amountStr = prompt('Quanto você deseja guardar nesta caixinha? (R$):');
                                    const num = parseFloat(amountStr || '0');
                                    if (num > 0) {
                                      const updated = {...box, valorAtual: box.valorAtual + num};
                                      db.saveCaixinha(updated, currentSpenderUser);
                                      
                                      // Add automatic launch reflecting cash migration!
                                      const automaticLanc: Lancamento = {
                                        id: `lanc-caixinha-${Date.now()}`,
                                        tipo: '-',
                                        valor: num,
                                        descricao: `Migrado para Caixinha: ${box.nome}`,
                                        categoriaId: 'cat-inv',
                                        subcategoriaId: 'sub-caix',
                                        responsavel: currentSpenderUser,
                                        data: new Date().toISOString().split('T')[0],
                                        pago: true,
                                        criadoEm: new Date().toISOString(),
                                        atualizadoEm: new Date().toISOString(),
                                      };
                                      db.saveLancamento(automaticLanc, currentSpenderUser);
                                      reloadAllData();
                                    }
                                  }}
                                  className="border border-pink-500/20 text-pink-400 hover:bg-pink-500/10 px-2 py-1 rounded text-[10px] font-semibold cursor-pointer"
                                >
                                  Depositar R$
                                </button>
                                <button
                                  onClick={() => {
                                    if (confirm('Deseja excluir permanentemente essa caixinha? O saldo voltará para livre.')) {
                                      db.deleteCaixinha(box.id, currentSpenderUser);
                                      reloadAllData();
                                    }
                                  }}
                                  className="text-red-500 hover:bg-red-950/20 px-2 py-1 rounded text-[10px]"
                                >
                                  Excluir
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {currentTab === 'dizimo' && (
                <div className="space-y-6">
                  {/* Dízimo calculations */}
                  <div className="bg-gray-950/40 border border-gray-900 p-5 rounded-2xl glass-panel space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Person Row cards */}
                      {[
                        {nome: 'Ivan', pagar: dizimoCalculos.ivanPagar, recebido: dizimoCalculos.somaIvanRecebida, key: 'sub-diz-i'},
                        {nome: 'Veronica', pagar: dizimoCalculos.veronicaPagar, recebido: dizimoCalculos.somaVeronicaRecebida, key: 'sub-diz-v'},
                        {nome: 'Nicoli', pagar: dizimoCalculos.nicoliPagar, recebido: dizimoCalculos.somaNicoliRecebida, key: 'sub-diz-n'},
                      ].map(person => (
                        <div key={person.nome} className="bg-black/40 border border-gray-850 rounded-2xl p-4 text-center">
                          <span className="text-sm font-bold text-gray-200">{person.nome}</span>
                          <div className="mt-4 space-y-1 bg-black/60 p-2.5 rounded-lg border border-gray-900">
                            <span className="text-[10px] text-gray-500 font-mono block">Acumulado Recebido</span>
                            <span className="font-mono text-gray-300">R$ {person.recebido.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                          </div>

                          <div className="mt-3.5 space-y-1 bg-pink-500/10 p-2.5 rounded-lg border border-pink-500/15">
                            <span className="text-[10px] text-pink-400 font-mono block">Dízimo Calculado (10%)</span>
                            <span className="font-black text-pink-400 font-mono text-sm">R$ {person.pagar.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                          </div>

                          <button
                            onClick={() => {
                              // Perform payment trigger
                              const doubleCheck = confirm(`Deseja baixar dízimo de R$ ${person.pagar} para ${person.nome}?`);
                              if (doubleCheck) {
                                const payload: Lancamento = {
                                  id: `lanc-diz-${Date.now()}`,
                                  tipo: '-',
                                  valor: person.pagar,
                                  descricao: `Baixa Dízimo: ${person.nome}`,
                                  categoriaId: 'cat-diz',
                                  subcategoriaId: person.key,
                                  responsavel: person.nome[0] as Responsavel,
                                  data: new Date().toISOString().split('T')[0],
                                  pago: true,
                                  criadoEm: new Date().toISOString(),
                                  updatedEm: new Date().toISOString(),
                                } as any;
                                db.saveLancamento(payload, currentSpenderUser);
                                reloadAllData();
                              }
                            }}
                            className="mt-4 w-full bg-pink-500 text-white font-bold py-1.5 text-xs rounded-lg shadow-lg hover:bg-pink-600 transition-colors"
                          >
                            Registrar Baixa Dízimo
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {currentTab === 'contas' && (
                <div className="space-y-6">
                  
                  {/* Account analysis metrics rows - Interactive Filters */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div 
                      onClick={() => setContasFilter('all')}
                      className={`cursor-pointer transition-all p-4 border rounded-xl hover:scale-102 active:scale-98 ${
                        contasFilter === 'all'
                          ? 'bg-gradient-to-tr from-pink-500/10 to-blue-500/10 border-pink-500/50 shadow-[#FF3B8E]/10 shadow-md'
                          : 'bg-gray-980/30 border-gray-900 hover:bg-white/5 hover:border-gray-800'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] text-gray-400 font-mono uppercase block">Total a Pagar (Ver Tudo)</span>
                        {contasFilter === 'all' && (
                          <span className="text-[9px] bg-pink-500/20 text-pink-400 px-1.5 py-0.5 rounded font-mono font-black animate-pulse">ATÍVO</span>
                        )}
                      </div>
                      <h5 className="font-mono text-xl font-bold text-pink-400 mt-1">
                        R$ {contasAPagar.filter(c => c.status === 'Pendente').reduce((acc, c) => acc + c.valorBase, 0).toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                      </h5>
                      <span className="text-[9px] text-gray-500 mt-1.5 block font-mono">Clique para mostrar todas</span>
                    </div>

                    <div 
                      onClick={() => setContasFilter('assinaturas')}
                      className={`cursor-pointer transition-all p-4 border rounded-xl hover:scale-102 active:scale-98 ${
                        contasFilter === 'assinaturas'
                          ? 'bg-gradient-to-tr from-[#3B82F6]/10 to-[#FF3B8E]/10 border-[#3B82F6]/50 shadow-[#3B82F6]/10 shadow-md'
                          : 'bg-gray-980/30 border-gray-900 hover:bg-white/5 hover:border-gray-800'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] text-gray-400 font-mono uppercase block">Total em Assinaturas</span>
                        {contasFilter === 'assinaturas' && (
                          <span className="text-[9px] bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded font-mono font-black animate-pulse">ATIVO</span>
                        )}
                      </div>
                      <h5 className="font-mono text-xl font-bold text-blue-400 mt-1">
                        R$ {contasAPagar.filter(c => c.categoria.toLowerCase() === 'assinaturas' || c.categoria.toLowerCase() === 'assinatura').reduce((acc, c) => acc + c.valorBase, 0).toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                      </h5>
                      <span className="text-[9px] text-gray-500 mt-1.5 block font-mono">Clique para filtrar assinaturas</span>
                    </div>

                    <div 
                      onClick={() => setContasFilter('dividas')}
                      className={`cursor-pointer transition-all p-4 border rounded-xl hover:scale-102 active:scale-98 ${
                        contasFilter === 'dividas'
                          ? 'bg-gradient-to-tr from-red-500/10 to-pink-500/10 border-red-500/50 shadow-red-500/10 shadow-md'
                          : 'bg-gray-980/30 border-gray-900 hover:bg-white/5 hover:border-gray-800'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] text-gray-400 font-mono uppercase block">Total em Dívidas</span>
                        {contasFilter === 'dividas' && (
                          <span className="text-[9px] bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded font-mono font-black animate-pulse">ATIVO</span>
                        )}
                      </div>
                      <h5 className="font-mono text-xl font-bold text-red-400 mt-1">
                        R$ {contasAPagar.filter(c => c.tipo === 'parcelada').reduce((acc, c) => acc + c.valorBase, 0).toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                      </h5>
                      <span className="text-[9px] text-gray-500 mt-1.5 block font-mono">Clique para filtrar dívidas</span>
                    </div>

                    <div className="bg-gray-980/30 p-4 border border-[#ff3b8e]/10 rounded-xl">
                      <span className="text-[10px] text-pink-400 font-mono uppercase block">Cartão Limite total / dIsp</span>
                      <div className="text-right mt-1 text-xs">
                        {cartoes.map(c => (
                          <div key={c.id}>
                            <span className="font-bold text-pink-400">{c.nome}: R$ {c.limiteDisponivel} / R$ {c.limiteTotal}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Accounts payables table */}
                  <div className="bg-gray-95 /40 border border-gray-900 p-5 rounded-2xl glass-panel space-y-4">
                    <div className="flex justify-between items-center pb-2 border-b border-gray-900">
                      <div className="flex items-center space-x-2.5">
                        <span className="text-xs font-bold text-gray-200 uppercase">Lista das Contas Agendadas</span>
                        {contasFilter !== 'all' && (
                          <span className="text-[9px] bg-pink-500/10 border border-pink-500/20 text-pink-400 font-extrabold uppercase px-2 py-0.5 rounded-full animate-pulse">
                            Filtro Ativo: {contasFilter === 'assinaturas' ? 'Assinaturas' : 'Dívidas'}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => setShowAddConta(true)}
                        className="bg-pink-500 text-white px-2.5 py-1 rounded text-xs font-bold hover:bg-pink-600 cursor-pointer"
                      >
                        + Cadastrar Conta
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs divide-y divide-gray-900">
                        <thead>
                          <tr className="text-gray-500 font-mono font-bold">
                            <th className="pb-2.5">Nome</th>
                            <th className="pb-2.5">Tipo</th>
                            <th className="pb-2.5">Categoria</th>
                            <th className="pb-2.5 text-right">Valor Base</th>
                            <th className="pb-2.5 text-center">Vencimento</th>
                            <th className="pb-2.5 text-center">Status</th>
                            <th className="pb-2.5 text-right">Ações</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-900">
                          {filteredContasAPagar.map(bill => (
                            <tr key={bill.id} className="hover:bg-white/5">
                              <td className="py-2.5 font-semibold text-gray-205">{bill.nome}</td>
                              <td className="py-2.5 capitalize">{bill.tipo}</td>
                              <td className="py-2.5">{bill.categoria}</td>
                              <td className="py-2.5 text-right font-mono text-pink-400">R$ {bill.valorBase.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</td>
                              <td className="py-2.5 text-center font-mono">{bill.proximoVencimento}</td>
                              <td className="py-2.5 text-center">
                                <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold leading-none inline-block ${
                                  bill.status === 'Pago' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400 animate-pulse'
                                }`}>
                                  {bill.status}
                                </span>
                              </td>
                              <td className="py-2.5 text-right">
                                {bill.status === 'Pendente' && (
                                  <button
                                    onClick={() => handlePagarConta(bill.id)}
                                    className="bg-emerald-500/20 hover:bg-emerald-500 text-emerald-400 hover:text-white rounded py-0.5 px-2 font-bold cursor-pointer transition-colors"
                                  >
                                    Dar Baixa
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {currentTab === 'gasolina' && (
                <div className="space-y-6">
                  {/* Gasolina logs statistics */}
                  <div className="bg-gray-950/40 border border-gray-900 p-5 rounded-2xl glass-panel space-y-4">
                    <div className="flex items-center space-x-1.5 text-pink-400 pb-3 border-b border-gray-900">
                      <Fuel className="w-5 h-5 text-pink-500" />
                      <span className="text-xs font-extrabold uppercase">Métricas Analíticas de Quilometragem Carro</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-black/40 p-4 border border-gray-850 rounded-xl text-center">
                        <span className="text-[10px] text-gray-500 font-mono block">CUSTO MÉDIO POR QUILÔMETRO (KM)</span>
                        <h5 className="font-mono text-xl font-bold text-pink-400 mt-2">
                          R$ {fuelStats.custoMedio.toLocaleString('pt-BR', {minimumFractionDigits: 2})} / KM
                        </h5>
                      </div>
                      <div className="bg-black/40 p-4 border border-gray-850 rounded-xl text-center">
                        <span className="text-[10px] text-gray-500 font-mono block">MÉTRICA QUILÔMETROS RODADOS REGISTRADOS</span>
                        <h5 className="font-mono text-xl font-bold text-blue-400 mt-2">
                          {fuelStats.totalKm} KM rodados no sistema
                        </h5>
                      </div>
                    </div>

                    {/* Fuel Logs Grid */}
                    <span className="text-[11px] text-gray-400 font-bold uppercase block mt-4 pb-2 border-b border-gray-900">Histórico de Abastecimentos</span>
                    {gasolinaLogs.length === 0 ? (
                      <div className="text-xs text-gray-500 text-center py-6">Nenhum registro de km de veículo registrado. Lançamentos em carros/combustível gravam aqui.</div>
                    ) : (
                      <div className="space-y-2 mt-2">
                        {gasolinaLogs.map(log => (
                          <div key={log.id} className="bg-black/20 p-2.5 rounded-lg border border-gray-900 flex justify-between items-center text-xs">
                            <div>
                              <span className="font-bold text-gray-300">{log.descricao}</span>
                              <p className="text-[10px] text-gray-500 mt-0.5 font-mono">{log.data}</p>
                            </div>
                            <div className="font-mono text-right">
                              <span className="text-pink-400 font-bold">R$ {log.valor}</span>
                              <p className="text-[10px] text-blue-400">{log.km} KM</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {currentTab === 'investimentos' && (
                <InvestimentosTab
                  investimentos={investimentos}
                  responsavel={currentSpenderUser}
                  onRefresh={reloadAllData}
                />
              )}

              {currentTab === 'cartoes' && (
                <CartoesTab
                  cartoes={cartoes}
                  categories={categories}
                  responsavel={currentSpenderUser}
                  onRefresh={reloadAllData}
                />
              )}

              {currentTab === 'relatorios' && (
                <RelatoriosTab
                  lancamentos={lancamentos}
                  categories={categories}
                  subcategories={subcategories}
                  investimentos={investimentos}
                  caixinhas={caixinhas}
                  contasAPagar={contasAPagar}
                  gasolinaLogs={gasolinaLogs}
                />
              )}

              {currentTab === 'ajustes' && (
                <div className="space-y-6">
                  
                  {/* Category and Subcategory Config Panel */}
                  <CategoriasConfig
                    categories={categories}
                    subcategories={subcategories}
                    onRefresh={reloadAllData}
                    currentResponsavel={currentSpenderUser}
                  />
                  
                  {/* Configurations adjustments layout */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Database operations export */}
                    <div className="bg-gray-950/40 border border-gray-900 p-5 rounded-2xl glass-panel space-y-4 text-xs">
                      <span className="text-xs font-bold text-gray-200 uppercase pb-2 block border-b border-gray-900">Backup & Importação Integrada</span>
                      <p className="text-gray-400 font-sans leading-relaxed">
                        Exportar backup criptografado do sistema contendo todas as tabelas (Lançamentos, Caixinhas, Calendário, Auditoria e Configurações) ou restaure a partir de um arquivo gerado para não quebrar dados históricos.
                      </p>

                      <div className="flex gap-2 pt-2">
                        <button
                          onClick={handleExportCSV}
                          className="flex items-center space-x-1.5 bg-pink-500/20 text-pink-400 border border-pink-500/30 rounded-xl px-4 py-2.5 font-semibold hover:bg-pink-500 hover:text-white transition-all cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                          <span>Fazer Backup (Excel)</span>
                        </button>

                        <div className="relative">
                          <label className="flex items-center space-x-1.5 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-xl px-4 py-2.5 font-semibold hover:bg-blue-500 hover:text-white transition-all cursor-pointer">
                            <Upload className="w-4 h-4" />
                            <span>Restaurar Backup</span>
                            <input
                              type="file"
                              accept=".json"
                              onChange={handleImportJsonFile}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>

                      <div className="border-t border-gray-900 pt-3.5 space-y-2">
                        <span className="text-[10px] text-gray-400 uppercase font-mono block">Segurança Patrimonial Permanente</span>
                        <button
                          onClick={handleCreateMonthlySnapshot}
                          className="w-full bg-pink-500 rounded-lg text-white font-bold py-1.5 hover:bg-pink-600 transition-colors cursor-pointer"
                        >
                          Criar Snapshot Fotográfico Total de {selectedMonth}
                        </button>
                      </div>
                    </div>

                    {/* Trash recycler container */}
                    <div className="bg-gray-950/40 border border-gray-900 p-5 rounded-2xl glass-panel space-y-4 text-xs">
                      <div className="flex justify-between items-center pb-2 border-b border-gray-900">
                        <span className="text-xs font-bold text-gray-200 uppercase">Recycle Bin (Lixeira Danasa)</span>
                        {lixeira.length > 0 && (
                          <button
                            onClick={() => {
                              if (confirm('Tem certeza de esvaziar permanentemente toda a lixeira?')) {
                                db.esvaziarLixeira(currentSpenderUser);
                                reloadAllData();
                              }
                            }}
                            className="text-red-400 hover:text-red-300 font-semibold cursor-pointer"
                          >
                            Esvaziar
                          </button>
                        )}
                      </div>

                      {lixeira.length === 0 ? (
                        <div className="text-center py-10 text-gray-500">Nada na lixeira. Tudo em conformidade.</div>
                      ) : (
                        <div className="space-y-2 max-h-56 overflow-y-auto">
                          {lixeira.map(trash => (
                            <div key={trash.id} className="bg-black/40 p-2.5 rounded border border-gray-850 flex justify-between items-center text-xs">
                              <div>
                                <span className="font-semibold text-gray-200 capitalize">{trash.tipo}: </span>
                                <span className="text-gray-400">"{trash.dados.nome || trash.dados.descricao || trash.dados.titulo || 'Item'}"</span>
                                <p className="text-[9px] text-gray-500 mt-0.5">Excluído por {trash.apagadoPor} em {trash.apagadoEm.substring(0, 10)}</p>
                              </div>
                              <button
                                onClick={() => {
                                  db.restoreItem(trash.id, currentSpenderUser);
                                  reloadAllData();
                                }}
                                className="bg-pink-500 text-white rounded text-[10px] font-bold px-2.5 py-0.5 cursor-pointer hover:bg-pink-600"
                              >
                                Restaurar
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Auditoria Logs Viewer */}
                  <div className="bg-gray-95 /40 border border-gray-900 p-5 rounded-2xl glass-panel space-y-3.5 text-xs">
                    <span className="text-xs font-bold text-gray-200 uppercase pb-2 block border-b border-gray-900">Auditoria Consolidada de Lançamentos (Histórico de alterações)</span>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {auditLogs.length === 0 ? (
                        <div className="text-center text-gray-500 py-6">Sem registros de alteração no momento.</div>
                      ) : (
                        auditLogs.map(log => (
                          <div key={log.id} className="bg-black/30 border border-gray-900 p-2 text-xs rounded font-sans leading-relaxed text-gray-300 hover:border-pink-500/10">
                            <div className="flex justify-between font-bold text-pink-400">
                              <span>Ação: {log.acao.toUpperCase()}</span>
                              <span className="font-mono text-gray-500">{new Date(log.dataHora).toLocaleString('pt-BR')}</span>
                            </div>
                            <p className="mt-1 font-semibold">{log.detalhes}</p>
                            <p className="text-[10px] text-gray-500">Operador: <span className="underline">{log.responsavel}</span></p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                </div>
              )}

            </div>
          )}
        </div>

      </main>

      {/* Mobile Bottom Navigation Bar styled dynamically */}
      {isMobile && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#030712]/95 border-t border-gray-900/60 backdrop-blur-lg px-6 py-2 pb-5 flex items-center justify-around shadow-[0_-10px_30px_rgba(0,0,0,0.8)]">
          {/* 1. Lançamentos */}
          <button
            onClick={() => setCurrentTab('lancamentos')}
            className={`flex flex-col items-center justify-center space-y-1 py-1.5 px-3 rounded-xl transition-all cursor-pointer ${
              currentTab === 'lancamentos' ? 'text-pink-500 font-extrabold bg-[#ff3b8e]/5' : 'text-gray-400 hover:text-gray-250'
            }`}
          >
            <Wallet className="w-5 h-5" />
            <span className="text-[9px] uppercase tracking-wider font-mono font-bold">Lançamentos</span>
          </button>

          {/* 2. Adicionar Lançamento */}
          {selectedMonth === currentRealMonthStr ? (
            <button
              title="Adicionar Lançamento"
              onClick={() => {
                setEditingLancamento(null);
                setIsNewLancFormOpen(true);
              }}
              className="flex flex-col items-center justify-center bg-gradient-to-tr from-[#ff3b8e] to-pink-600 text-white w-12 h-12 rounded-full shadow-[0_0_20px_rgba(255,59,142,0.45)] hover:scale-105 active:scale-95 transition-all cursor-pointer -mt-6 border border-pink-500/30"
            >
              <Plus className="w-6 h-6" />
            </button>
          ) : (
            <button
              disabled
              title="Edição e Adição bloqueadas para meses que não o atual"
              className="flex flex-col items-center justify-center bg-gray-950 text-gray-600 w-12 h-12 rounded-full -mt-6 border border-gray-900 cursor-not-allowed opacity-50"
            >
              <Plus className="w-6 h-6" />
            </button>
          )}

          {/* 3. Calendário (Agenda) */}
          <button
            onClick={() => setCurrentTab('agenda')}
            className={`flex flex-col items-center justify-center space-y-1 py-1.5 px-3 rounded-xl transition-all cursor-pointer ${
              currentTab === 'agenda' ? 'text-pink-500 font-extrabold bg-[#ff3b8e]/5' : 'text-gray-400 hover:text-gray-255'
            }`}
          >
            <CalendarIcon className="w-5 h-5" />
            <span className="text-[9px] uppercase tracking-wider font-mono font-bold">Calendário</span>
          </button>

          {/* 4. Configurações */}
          <button
            onClick={() => setCurrentTab('ajustes')}
            className={`flex flex-col items-center justify-center space-y-1 py-1.5 px-3 rounded-xl transition-all cursor-pointer ${
              currentTab === 'ajustes' ? 'text-pink-500 font-extrabold bg-[#ff3b8e]/5' : 'text-gray-400 hover:text-gray-255'
            }`}
          >
            <Settings className="w-5 h-5" />
            <span className="text-[9px] uppercase tracking-wider font-mono font-bold">Ajustes</span>
          </button>
        </div>
      )}

      {/* --- ADD / EDIT NEW BILL OR TRANSACTION OVERLAY MODAL --- */}
      {isNewLancFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-gray-950 border border-gray-850/60 rounded-3xl p-5 md:p-6 shadow-2xl relative overflow-y-auto max-h-[90vh] glass-panel">
            
            <div className="flex items-center justify-between pb-3 border-b border-gray-900 mb-4">
              <div>
                <h3 className="text-md md:text-lg font-black text-gradient-pink font-sans">
                  {editingLancamento ? 'Editar Lançamento' : 'Novo Lançamento'}
                </h3>
                <p className="text-[10px] text-gray-500 mt-0.5">Gestão de contabilidade integrada e preditiva</p>
              </div>
              <button
                id="close-modal-btn"
                onClick={() => {
                  setIsNewLancFormOpen(false);
                  setEditingLancamento(null);
                }}
                className="p-1 rounded-lg border border-gray-900 hover:text-[#ff3b8e] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <FinanceForm
              categories={categories}
              subcategories={subcategories}
              caixinhas={caixinhas}
              initialLancamento={editingLancamento || undefined}
              currentResponsavel={currentSpenderUser}
              onSave={triggerSaveLancamento}
              onCancel={() => {
                setIsNewLancFormOpen(false);
                setEditingLancamento(null);
              }}
            />
          </div>
        </div>
      )}

      {/* --- ADD NEW MONEYBOX MODAL OVERLAY --- */}
      {showAddCaixinha && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-gray-950 border border-gray-800 rounded-2xl p-5 shadow-2xl glass-panel">
            <h4 className="text-sm font-bold text-gray-100 mb-3 border-b border-gray-900 pb-2">Nova Caixinha</h4>
            <form onSubmit={handleCreateBox} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-400 mb-1">Nome da Caixinha</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Reserva Emergência, Carro Novo"
                  value={newBoxNome}
                  onChange={e => setNewBoxNome(e.target.value)}
                  className="w-full bg-black/50 border border-gray-800 rounded-lg p-2 text-white focus:outline-none focus:border-pink-500"
                />
              </div>
              <div>
                <label className="block text-gray-400 mb-1">Valor Alvo Opcional (R$)</label>
                <input
                  type="number"
                  placeholder="Ex: 5000"
                  value={newBoxTarget}
                  onChange={e => setNewBoxTarget(e.target.value)}
                  className="w-full bg-black/50 border border-gray-800 rounded-lg p-2 text-white focus:outline-none focus:border-pink-500"
                />
              </div>
              <div className="flex space-x-2 pt-2 text-right">
                <button
                  type="button"
                  onClick={() => setShowAddCaixinha(false)}
                  className="flex-1 py-1.5 border border-gray-800 text-gray-400 hover:text-white rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-1.5 bg-pink-500 text-white rounded-lg font-bold hover:bg-pink-600 cursor-pointer"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- ADD NEW ACCOUNT PAYABLE MODAL OVERLAY --- */}
      {showAddConta && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-gray-955 border border-gray-850/60 rounded-2xl p-5 shadow-2xl glass-panel">
            <h4 className="text-sm font-bold text-gray-150 mb-3 border-b border-gray-905 pb-2">Cadastrar Nova Conta</h4>
            
            <form onSubmit={handleCreateBill} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-gray-400 mb-1">Nome da Conta</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Aluguel, Parcela Notebook, Academia"
                  value={newContaNome}
                  onChange={e => setNewContaNome(e.target.value)}
                  className="w-full bg-black/50 border border-gray-800 rounded-lg p-2 focus:outline-none focus:border-pink-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-400 mb-1">Tipo de Despesa</label>
                  <select
                    value={newContaTipo}
                    onChange={e => setNewContaTipo(e.target.value as any)}
                    className="w-full bg-black/50 border border-gray-800 rounded-lg p-2"
                  >
                    <option value="fixa">Despesa Fixa / Recorrente</option>
                    <option value="parcelada">Compra Parcelada</option>
                  </select>
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Categoria</label>
                  <input
                    type="text"
                    placeholder="Ex: Assinatura, Casa"
                    value={newContaCat}
                    onChange={e => setNewContaCat(e.target.value)}
                    className="w-full bg-black/50 border border-gray-800 rounded-lg p-2 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-400 mb-1">Valor Parcela / Mês (R$)</label>
                  <input
                    type="number"
                    required
                    placeholder="0.00"
                    value={newContaValor}
                    onChange={e => setNewContaValor(e.target.value)}
                    className="w-full bg-black/50 border border-gray-800 rounded-lg p-2 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Próximo Vencimento</label>
                  <input
                    type="date"
                    required
                    value={newContaVenc}
                    onChange={e => setNewContaVenc(e.target.value)}
                    className="w-full bg-black/50 border border-gray-800 rounded-lg p-2 text-white"
                  />
                </div>
              </div>

              {newContaTipo === 'parcelada' && (
                <div className="grid grid-cols-3 gap-1 px-3.5 py-3 border border-pink-500/10 rounded-xl bg-pink-950/10">
                  <div>
                    <label className="block text-[10px] text-gray-400 mb-1">Parcela Atual</label>
                    <input
                      type="number"
                      value={newContaParcA}
                      onChange={e => setNewContaParcA(e.target.value)}
                      className="w-full bg-black border border-gray-800 rounded p-1 text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-400 mb-1">Total Parcelas</label>
                    <input
                      type="number"
                      value={newContaParcT}
                      onChange={e => setNewContaParcT(e.target.value)}
                      className="w-full bg-black border border-gray-800 rounded p-1 text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-400 mb-1">Valor Negociado</label>
                    <input
                      type="number"
                      placeholder="Total"
                      value={newContaTotalN}
                      onChange={e => setNewContaTotalN(e.target.value)}
                      className="w-full bg-black border border-gray-800 rounded p-1 text-center font-mono"
                    />
                  </div>
                </div>
              )}

              <div className="flex space-x-2 pt-2 text-right">
                <button
                  type="button"
                  onClick={() => setShowAddConta(false)}
                  className="flex-1 py-1.5 border border-gray-800 text-gray-400 hover:text-white rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-1.5 bg-pink-500 text-white rounded-lg font-bold hover:bg-pink-600 cursor-pointer"
                >
                  Confirmar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- ADD NEW INVESTMENT MODAL OVERLAY --- */}
      {showAddInvest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-gray-955 border border-gray-850/60 rounded-2xl p-5 shadow-2xl glass-panel">
            <h4 className="text-sm font-bold text-gray-150 mb-3 border-b border-gray-905 pb-2">Registrar Ativo de Investimento</h4>
            
            <form onSubmit={handleCreateInvestment} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-gray-400 mb-1">Nome do Ativo</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Tesouro Selic 2029, FII MXRF11"
                  value={newInvNome}
                  onChange={e => setNewInvNome(e.target.value)}
                  className="w-full bg-black/50 border border-gray-800 rounded-lg p-2 focus:outline-none focus:border-pink-500"
                />
              </div>

              <div>
                <label className="block text-gray-400 mb-1">Tipo de Ativo</label>
                <select
                  value={newInvTipo}
                  onChange={e => setNewInvTipo(e.target.value as any)}
                  className="w-full bg-black/50 border border-gray-800 rounded-lg p-2"
                >
                  <option value="Tesouro Direto">Tesouro Direto</option>
                  <option value="CDB">CDB / Renda Fixa</option>
                  <option value="Ações">Ações</option>
                  <option value="FIIs">Fundos Imobiliários (FIIs)</option>
                  <option value="Cripto">Criptomoedas</option>
                  <option value="Poupança">Poupança</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-400 mb-1">Valor Aplicado (R$)</label>
                  <input
                    type="number"
                    required
                    placeholder="0.00"
                    value={newInvVal}
                    onChange={e => setNewInvVal(e.target.value)}
                    className="w-full bg-black/50 border border-gray-800 rounded-lg p-2 focus:outline-none font-mono text-pink-400"
                  />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Rendimento Esperado (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Ex: 12.5"
                    value={newInvRend}
                    onChange={e => setNewInvRend(e.target.value)}
                    className="w-full bg-black/50 border border-gray-800 rounded-lg p-2 text-white font-mono text-emerald-400"
                  />
                </div>
              </div>

              <div className="flex space-x-2 pt-2 text-right">
                <button
                  type="button"
                  onClick={() => setShowAddInvest(false)}
                  className="flex-1 py-1.5 border border-gray-800 text-gray-400 hover:text-white rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-1.5 bg-pink-500 text-white rounded-lg font-bold hover:bg-pink-600 cursor-pointer"
                >
                  Confirmar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
