/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {createClient, SupabaseClient} from '@supabase/supabase-js';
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
} from '../types';

// Default categories and subcategories
const DEFAULT_CATEGORIAS: Categoria[] = [
  {id: 'cat-rec', nome: 'Receitas', tipo: '+', cor: '#10B981'},
  {id: 'cat-ali', nome: 'Alimentação', tipo: '-', cor: '#EF4444'},
  {id: 'cat-tra', nome: 'Transporte', tipo: '-', cor: '#F59E0B'},
  {id: 'cat-mor', nome: 'Moradia', tipo: '-', cor: '#3B82F6'},
  {id: 'cat-laz', nome: 'Lazer', tipo: '-', cor: '#EC4899'},
  {id: 'cat-sau', nome: 'Saúde', tipo: '-', cor: '#A78BFA'},
  {id: 'cat-diz', nome: 'Dízimo', tipo: '-', cor: '#EAB308'},
  {id: 'cat-ass', nome: 'Assinaturas', tipo: '-', cor: '#FF6B6B'},
  {id: 'cat-inv', nome: 'Investimentos', tipo: 'ambos', cor: '#06B6D4'},
  {id: 'cat-out', nome: 'Outros', tipo: 'ambos', cor: '#9CA3AF'},
];

const DEFAULT_SUBCATEGORIAS: Subcategoria[] = [
  {id: 'sub-sal', categoriaId: 'cat-rec', nome: 'Salário'},
  {id: 'sub-inv-ent', categoriaId: 'cat-rec', nome: 'Rendimentos'},
  {id: 'sub-ext', categoriaId: 'cat-rec', nome: 'Renda Extra'},
  {id: 'sub-sup', categoriaId: 'cat-ali', nome: 'Supermercado'},
  {id: 'sub-del', categoriaId: 'cat-ali', nome: 'Delivery'},
  {id: 'sub-res', categoriaId: 'cat-ali', nome: 'Restaurante'},
  {id: 'sub-gas', categoriaId: 'cat-tra', nome: 'Combustível'}, // Triggers gasolina KM logging!
  {id: 'sub-ubr', categoriaId: 'cat-tra', nome: 'Uber / Táxi'},
  {id: 'sub-man', categoriaId: 'cat-tra', nome: 'Manutenção Carro'},
  {id: 'sub-alu', categoriaId: 'cat-mor', nome: 'Aluguel / Prestação'},
  {id: 'sub-ene', categoriaId: 'cat-mor', nome: 'Energia'},
  {id: 'sub-agu', categoriaId: 'cat-mor', nome: 'Água'},
  {id: 'sub-int', categoriaId: 'cat-mor', nome: 'Internet'},
  {id: 'sub-con', categoriaId: 'cat-mor', nome: 'Condomínio'},
  {id: 'sub-cin', categoriaId: 'cat-laz', nome: 'Cinema / Streaming'},
  {id: 'sub-via', categoriaId: 'cat-laz', nome: 'Viagem'},
  {id: 'sub-par', categoriaId: 'cat-laz', nome: 'Passeios'},
  {id: 'sub-far', categoriaId: 'cat-sau', nome: 'Farmácia'},
  {id: 'sub-con-med', categoriaId: 'cat-sau', nome: 'Consulta'},
  {id: 'sub-pla', categoriaId: 'cat-sau', nome: 'Plano de Saúde'},
  {id: 'sub-diz-i', categoriaId: 'cat-diz', nome: 'Ivan dízimo'},
  {id: 'sub-diz-v', categoriaId: 'cat-diz', nome: 'Veronica dízimo'},
  {id: 'sub-diz-n', categoriaId: 'cat-diz', nome: 'Nicoli dízimo'},
  {id: 'sub-net', categoriaId: 'cat-ass', nome: 'Netflix / Spotify'},
  {id: 'sub-sma', categoriaId: 'cat-ass', nome: 'Academia'},
  {id: 'sub-caix', categoriaId: 'cat-inv', nome: 'Caixinha'},
  {id: 'sub-aco', categoriaId: 'cat-inv', nome: 'Ações'},
  {id: 'sub-gen', categoriaId: 'cat-out', nome: 'Geral'},
];

class DBManager {
  private supabase: SupabaseClient | null = null;
  private isConnectedToSupabase = false;
  private isTestingConnection = false;

  constructor() {
    this.initializeConnection();
  }

  // Fetch credentials from Express backend and initialize Supabase
  private async initializeConnection() {
    if (this.isTestingConnection) return;
    this.isTestingConnection = true;
    try {
      const res = await fetch('/api/supabase/config');
      if (res.ok) {
        const config = await res.json();
        if (config.supabaseUrl && config.supabaseAnonKey) {
          this.supabase = createClient(config.supabaseUrl, config.supabaseAnonKey);
          // Try a quick test of connection
          const {data, error} = await this.supabase!.from('categorias').select('count', {count: 'exact', head: true});
          if (!error) {
            this.isConnectedToSupabase = true;
            console.log('Successfully connected to Supabase persistent cloud database.');
          } else {
            console.warn('Supabase keys present, but table query returned error. Falling back to local storage mirror.', error);
          }
        }
      }
    } catch (e) {
      console.warn('Could not contact config endpoint or connect to Supabase. Operating in ultra-secure LocalStorage mode.', e);
    } finally {
      this.isTestingConnection = false;
    }
  }

  public isSupabaseActive(): boolean {
    return this.isConnectedToSupabase;
  }

  // --- GENERIC LOCALSTORAGE GET & SET WITH MIRROR FALLBACKS ---
  private getLocal<T>(key: string, defaultValue: T): T {
    const val = localStorage.getItem(`danasa_${key}`);
    if (!val) {
      this.setLocal(key, defaultValue);
      return defaultValue;
    }
    try {
      return JSON.parse(val) as T;
    } catch {
      return defaultValue;
    }
  }

  private setLocal<T>(key: string, data: T): void {
    localStorage.setItem(`danasa_${key}`, JSON.stringify(data));
  }

  // --- AUDIT SYSTEM ---
  public async logAudit(
    acao: 'adicionar' | 'editar' | 'excluir',
    responsavel: string,
    detalhes: string,
    lancamentoId?: string,
    valorAntigo?: string,
    valorNovo?: string,
    campoAlterado?: string
  ) {
    const log: AuditLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      lancamentoId,
      acao,
      dataHora: new Date().toISOString(),
      responsavel: responsavel || 'Família',
      valorAntigo,
      valorNovo,
      campoAlterado,
      detalhes,
    };

    const logs = this.getLocal<AuditLog[]>('audit_logs', []);
    logs.unshift(log);
    this.setLocal('audit_logs', logs);

    // Save of Audit logs in Supabase if active
    if (this.isConnectedToSupabase && this.supabase) {
      try {
        await this.supabase.from('audit_logs').insert([log]);
      } catch (err) {
        console.error('Supabase log err:', err);
      }
    }
  }

  // --- CATEGORIAS & SUBCATEGORIAS ---
  public getCategorias(): Categoria[] {
    return this.getLocal<Categoria[]>('categorias', DEFAULT_CATEGORIAS);
  }

  public saveCategoria(cat: Categoria, responsavel: string): void {
    const list = this.getCategorias();
    const idx = list.findIndex(c => c.id === cat.id);
    let details = '';
    if (idx >= 0) {
      details = `Editou categoria: "${list[idx].nome}" -> "${cat.nome}"`;
      list[idx] = cat;
    } else {
      details = `Criou nova categoria "${cat.nome}" com cor ${cat.cor}`;
      list.push(cat);
    }
    this.setLocal('categorias', list);
    this.logAudit(idx >= 0 ? 'editar' : 'adicionar', responsavel, details);

    if (this.isConnectedToSupabase && this.supabase) {
      this.supabase.from('categorias').upsert([cat]).then(({error}) => {
        if (error) console.error('Supabase write error on categorias:', error);
      });
    }
  }

  public deleteCategoria(id: string, responsavel: string): void {
    const list = this.getCategorias();
    const cat = list.find(c => c.id === id);
    if (!cat) return;

    // Save to deleted archive before removing
    this.archiveDeletedItem('categoria', cat, responsavel);

    const filtered = list.filter(c => c.id !== id);
    this.setLocal('categorias', filtered);
    this.logAudit('excluir', responsavel, `Removeu categoria: "${cat.nome}"`);

    if (this.isConnectedToSupabase && this.supabase) {
      this.supabase.from('categorias').delete().eq('id', id).then();
    }
  }

  public getSubcategorias(): Subcategoria[] {
    return this.getLocal<Subcategoria[]>('subcategorias', DEFAULT_SUBCATEGORIAS);
  }

  public saveSubcategoria(sub: Subcategoria, responsavel: string): void {
    const list = this.getSubcategorias();
    const idx = list.findIndex(s => s.id === sub.id);
    let details = '';
    if (idx >= 0) {
      details = `Editou subcategoria: "${list[idx].nome}" -> "${sub.nome}"`;
      list[idx] = sub;
    } else {
      details = `Criou subcategoria "${sub.nome}"`;
      list.push(sub);
    }
    this.setLocal('subcategorias', list);
    this.logAudit(idx >= 0 ? 'editar' : 'adicionar', responsavel, details);

    if (this.isConnectedToSupabase && this.supabase) {
      this.supabase.from('subcategorias').upsert([sub]).then();
    }
  }

  public deleteSubcategoria(id: string, responsavel: string): void {
    const list = this.getSubcategorias();
    const sub = list.find(s => s.id === id);
    if (!sub) return;

    this.archiveDeletedItem('subcategoria', sub, responsavel);

    const filtered = list.filter(s => s.id !== id);
    this.setLocal('subcategorias', filtered);
    this.logAudit('excluir', responsavel, `Removeu subcategoria: "${sub.nome}"`);

    if (this.isConnectedToSupabase && this.supabase) {
      this.supabase.from('subcategorias').delete().eq('id', id).then();
    }
  }

  // --- LANÇAMENTOS ---
  public getLancamentos(): Lancamento[] {
    return this.getLocal<Lancamento[]>('lancamentos', []);
  }

  public saveLancamento(lanc: Lancamento, responsavel: string): void {
    const list = this.getLancamentos();
    const idx = list.findIndex(l => l.id === lanc.id);
    let details = '';
    let valOldStr = undefined;
    let valNewStr = `${lanc.tipo}${lanc.valor}`;

    if (idx >= 0) {
      valOldStr = `${list[idx].tipo}${list[idx].valor}`;
      details = `Editou lançamento "${lanc.descricao}" de ${valOldStr} para ${valNewStr}`;
      list[idx] = lanc;
    } else {
      details = `Adicionou lançamento "${lanc.descricao}" no valor de ${valNewStr}`;
      list.push(lanc);
    }
    this.setLocal('lancamentos', list);
    this.logAudit(idx >= 0 ? 'editar' : 'adicionar', responsavel, details, lanc.id, valOldStr, valNewStr);

    if (this.isConnectedToSupabase && this.supabase) {
      this.supabase.from('lancamentos').upsert([lanc]).then();
    }
  }

  public deleteLancamento(id: string, responsavel: string): void {
    const list = this.getLancamentos();
    const item = list.find(l => l.id === id);
    if (!item) return;

    this.archiveDeletedItem('lancamento', item, responsavel);

    const filtered = list.filter(l => l.id !== id);
    this.setLocal('lancamentos', filtered);
    this.logAudit('excluir', responsavel, `Excluiu lançamento "${item.descricao}" no valor de ${item.tipo}${item.valor}`, id);

    if (this.isConnectedToSupabase && this.supabase) {
      this.supabase.from('lancamentos').delete().eq('id', id).then();
    }
  }

  // --- CAIXINHAS ---
  public getCaixinhas(): Caixinha[] {
    return this.getLocal<Caixinha[]>('caixinhas', []);
  }

  public saveCaixinha(box: Caixinha, responsavel: string): void {
    const list = this.getCaixinhas();
    const idx = list.findIndex(b => b.id === box.id);
    if (idx >= 0) {
      list[idx] = box;
    } else {
      list.push(box);
    }
    this.setLocal('caixinhas', list);
    this.logAudit('adicionar', responsavel, `Atualizou caixinha ${box.nome} para R$ ${box.valorAtual}`);

    if (this.isConnectedToSupabase && this.supabase) {
      this.supabase.from('caixinhas').upsert([box]).then();
    }
  }

  public deleteCaixinha(id: string, responsavel: string): void {
    const list = this.getCaixinhas();
    const box = list.find(b => b.id === id);
    if (!box) return;

    this.archiveDeletedItem('caixinha', box, responsavel);

    const filtered = list.filter(b => b.id !== id);
    this.setLocal('caixinhas', filtered);
    this.logAudit('excluir', responsavel, `Removeu caixinha ${box.nome}`);

    if (this.isConnectedToSupabase && this.supabase) {
      this.supabase.from('caixinhas').delete().eq('id', id).then();
    }
  }

  // --- CONTAS A PAGAR ---
  public getContasAPagar(): ContaAPagar[] {
    return this.getLocal<ContaAPagar[]>('contas_a_pagar', []);
  }

  public saveContaAPagar(conta: ContaAPagar, responsavel: string): void {
    const list = this.getContasAPagar();
    const idx = list.findIndex(c => c.id === conta.id);
    if (idx >= 0) {
      list[idx] = conta;
    } else {
      list.push(conta);
    }
    this.setLocal('contas_a_pagar', list);
    this.logAudit('adicionar', responsavel, `Salvou conta a pagar "${conta.nome}" no valor de R$ ${conta.valorBase}`);

    if (this.isConnectedToSupabase && this.supabase) {
      this.supabase.from('contas_a_pagar').upsert([conta]).then();
    }
  }

  public deleteContaAPagar(id: string, responsavel: string): void {
    const list = this.getContasAPagar();
    const conta = list.find(c => c.id === id);
    if (!conta) return;

    this.archiveDeletedItem('conta_a_pagar', conta, responsavel);

    const filtered = list.filter(c => c.id !== id);
    this.setLocal('contas_a_pagar', filtered);
    this.logAudit('excluir', responsavel, `Excluiu conta a pagar "${conta.nome}"`);

    if (this.isConnectedToSupabase && this.supabase) {
      this.supabase.from('contas_a_pagar').delete().eq('id', id).then();
    }
  }

  // --- CARTOES DE CREDITO ---
  public getCartoes(): CartaoCredito[] {
    const defaultCartoes: CartaoCredito[] = [
      {id: 'card-nubank', nome: 'Nubank', limiteTotal: 5000, limiteDisponivel: 5000, fechamento: 5, vencimento: 15}
    ];
    return this.getLocal<CartaoCredito[]>('cartoes_credito', defaultCartoes);
  }

  public saveCartao(card: CartaoCredito, responsavel: string) {
    const list = this.getCartoes();
    const idx = list.findIndex(c => c.id === card.id);
    if (idx >= 0) {
      list[idx] = card;
    } else {
      list.push(card);
    }
    this.setLocal('cartoes_credito', list);
    this.logAudit(idx >= 0 ? 'editar' : 'adicionar', responsavel, `Configurou cartão ${card.nome} com limite R$ ${card.limiteTotal}`);

    if (this.isConnectedToSupabase && this.supabase) {
      this.supabase.from('cartoes_credito').upsert([card]).then();
    }
  }

  public deleteCartao(id: string, responsavel: string) {
    const list = this.getCartoes();
    const item = list.find(c => c.id === id);
    if (!item) return;

    this.archiveDeletedItem('cartao_credito', item, responsavel);

    const filtered = list.filter(c => c.id !== id);
    this.setLocal('cartoes_credito', filtered);
    this.logAudit('excluir', responsavel, `Removeu cartão de crédito: "${item.nome}"`);

    if (this.isConnectedToSupabase && this.supabase) {
      this.supabase.from('cartoes_credito').delete().eq('id', id).then();
    }
  }

  // --- AGENDA & CALENDARIO ---
  public getAgendaItems(): AgendaItem[] {
    return this.getLocal<AgendaItem[]>('agenda', []);
  }

  public saveAgendaItem(item: AgendaItem, responsavel: string): void {
    const list = this.getAgendaItems();
    const idx = list.findIndex(a => a.id === item.id);
    if (idx >= 0) {
      list[idx] = item;
    } else {
      list.push(item);
    }
    this.setLocal('agenda', list);
    this.logAudit('adicionar', responsavel, `Salvou no calendário: "${item.titulo}" para dia ${item.data}`);

    if (this.isConnectedToSupabase && this.supabase) {
      this.supabase.from('agenda').upsert([item]).then();
    }
  }

  public deleteAgendaItem(id: string, responsavel: string): void {
    const list = this.getAgendaItems();
    const item = list.find(a => a.id === id);
    if (!item) return;

    this.archiveDeletedItem('agenda_item', item, responsavel);

    const filtered = list.filter(a => a.id !== id);
    this.setLocal('agenda', filtered);
    this.logAudit('excluir', responsavel, `Excluiu da agenda: "${item.titulo}"`);

    if (this.isConnectedToSupabase && this.supabase) {
      this.supabase.from('agenda').delete().eq('id', id).then();
    }
  }

  // --- INVESTIMENTOS ---
  public getInvestimentos(): Investimento[] {
    return this.getLocal<Investimento[]>('investimentos', []);
  }

  public saveInvestimento(inv: Investimento, responsavel: string): void {
    const list = this.getInvestimentos();
    const idx = list.findIndex(i => i.id === inv.id);
    if (idx >= 0) {
      list[idx] = inv;
    } else {
      list.push(inv);
    }
    this.setLocal('investimentos', list);
    this.logAudit(idx >= 0 ? 'editar' : 'adicionar', responsavel, `Salvou investimento: ${inv.nome} de R$ ${inv.valorAplicado}`);

    if (this.isConnectedToSupabase && this.supabase) {
      this.supabase.from('investimentos').upsert([inv]).then();
    }
  }

  public deleteInvestimento(id: string, responsavel: string): void {
    const list = this.getInvestimentos();
    const item = list.find(i => i.id === id);
    if (!item) return;

    this.archiveDeletedItem('investimento', item, responsavel);

    const filtered = list.filter(i => i.id !== id);
    this.setLocal('investimentos', filtered);
    this.logAudit('excluir', responsavel, `Removeu investimento: "${item.nome}"`);

    if (this.isConnectedToSupabase && this.supabase) {
      this.supabase.from('investimentos').delete().eq('id', id).then();
    }
  }

  // --- TRASH / RECYCLE BIN (LIXEIRA) ---
  public getLixeira(): Array<{id: string; tipo: string; dados: any; apagadoEm: string; apagadoPor: string}> {
    return this.getLocal<any[]>('lixeira', []);
  }

  private archiveDeletedItem(tipo: string, dados: any, responsavel: string) {
    const lixeira = this.getLixeira();
    lixeira.unshift({
      id: `trash-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      tipo,
      dados,
      apagadoEm: new Date().toISOString(),
      apagadoPor: responsavel || 'Família',
    });
    this.setLocal('lixeira', lixeira);
  }

  public restoreItem(trashId: string, responsavel: string) {
    const lixeira = this.getLixeira();
    const idx = lixeira.findIndex(item => item.id === trashId);
    if (idx === -1) return;

    const trashItem = lixeira[idx];
    const {tipo, dados} = trashItem;

    if (tipo === 'categoria') {
      const list = this.getCategorias();
      list.push(dados);
      this.setLocal('categorias', list);
    } else if (tipo === 'subcategoria') {
      const list = this.getSubcategorias();
      list.push(dados);
      this.setLocal('subcategorias', list);
    } else if (tipo === 'lancamento') {
      const list = this.getLancamentos();
      list.push(dados);
      this.setLocal('lancamentos', list);
    } else if (tipo === 'caixinha') {
      const list = this.getCaixinhas();
      list.push(dados);
      this.setLocal('caixinhas', list);
    } else if (tipo === 'conta_a_pagar') {
      const list = this.getContasAPagar();
      list.push(dados);
      this.setLocal('contas_a_pagar', list);
    } else if (tipo === 'agenda_item') {
      const list = this.getAgendaItems();
      list.push(dados);
      this.setLocal('agenda', list);
    }

    lixeira.splice(idx, 1);
    this.setLocal('lixeira', lixeira);
    this.logAudit('adicionar', responsavel, `Restaurou item da lixeira: "${dados.nome || dados.descricao || dados.titulo || 'Item'}"`);
  }

  public esvaziarLixeira(responsavel: string) {
    this.setLocal('lixeira', []);
    this.logAudit('excluir', responsavel, 'Esvaziou a lixeira completamente');
  }

  // --- GASOLINE KM LOGS ---
  public getGasolinaLogs(): RegistroGasolina[] {
    return this.getLocal<RegistroGasolina[]>('combustivel_logs', []);
  }

  public saveGasolinaLog(log: RegistroGasolina, responsavel: string) {
    const list = this.getGasolinaLogs();
    list.unshift(log);
    this.setLocal('combustivel_logs', list);
    this.logAudit('adicionar', responsavel, `Registrou quilometragem combustível: ${log.km} KM com valor R$ ${log.valor}`);

    if (this.isConnectedToSupabase && this.supabase) {
      this.supabase.from('combustivel_logs').insert([log]).then();
    }
  }

  // --- MONTHLY SNAPSHOTS FOR 3 YEARS PERSISTENCE ---
  public getSnapshots(): SnapshotMes[] {
    return this.getLocal<SnapshotMes[]>('snapshots_mes', []);
  }

  public saveSnapshot(snap: SnapshotMes) {
    const snaps = this.getSnapshots();
    const idx = snaps.findIndex(s => s.mes === snap.mes);
    if (idx >= 0) {
      snaps[idx] = snap;
    } else {
      snaps.push(snap);
    }
    this.setLocal('snapshots_mes', snaps);

    if (this.isConnectedToSupabase && this.supabase) {
      this.supabase.from('snapshots_mes').upsert([snap]).then();
    }
  }

  // --- COMPLETE SYSTEM BACKUP (UPLOAD / DOWNLOAD JSON & EXCEL) ---
  public exportSystemData(): string {
    const fullState = {
      categorias: this.getCategorias(),
      subcategorias: this.getSubcategorias(),
      lancamentos: this.getLancamentos(),
      agenda: this.getAgendaItems(),
      caixinhas: this.getCaixinhas(),
      contas_a_pagar: this.getContasAPagar(),
      cartoes_credito: this.getCartoes(),
      combustivel_logs: this.getGasolinaLogs(),
      investimentos: this.getInvestimentos(),
      audit_logs: this.getLocal<any[]>('audit_logs', []),
      lixeira: this.getLixeira(),
      snapshots_mes: this.getSnapshots(),
    };
    return JSON.stringify(fullState, null, 2);
  }

  public importSystemData(jsonStr: string, responsavel: string): boolean {
    try {
      const data = JSON.parse(jsonStr);
      if (data.categorias) this.setLocal('categorias', data.categorias);
      if (data.subcategorias) this.setLocal('subcategorias', data.subcategorias);
      if (data.lancamentos) this.setLocal('lancamentos', data.lancamentos);
      if (data.agenda) this.setLocal('agenda', data.agenda);
      if (data.caixinhas) this.setLocal('caixinhas', data.caixinhas);
      if (data.contas_a_pagar) this.setLocal('contas_a_pagar', data.contas_a_pagar);
      if (data.cartoes_credito) this.setLocal('cartoes_credito', data.cartoes_credito);
      if (data.combustivel_logs) this.setLocal('combustivel_logs', data.combustivel_logs);
      if (data.investimentos) this.setLocal('investimentos', data.investimentos);
      if (data.audit_logs) this.setLocal('audit_logs', data.audit_logs);
      if (data.lixeira) this.setLocal('lixeira', data.lixeira);
      if (data.snapshots_mes) this.setLocal('snapshots_mes', data.snapshots_mes);

      // Trigger sync if Supabase is connected
      if (this.isConnectedToSupabase && this.supabase) {
        // Asynchronously upsert critical items to Supabase
        const tables = [
          {name: 'categorias', data: data.categorias},
          {name: 'subcategorias', data: data.subcategorias},
          {name: 'lancamentos', data: data.lancamentos},
          {name: 'agenda', data: data.agenda},
          {name: 'caixinhas', data: data.caixinhas},
          {name: 'contas_a_pagar', data: data.contas_a_pagar},
          {name: 'cartoes_credito', data: data.cartoes_credito},
          {name: 'combustivel_logs', data: data.combustivel_logs},
          {name: 'investimentos', data: data.investimentos},
        ];
        for (const t of tables) {
          if (t.data && t.data.length > 0) {
            this.supabase.from(t.name).upsert(t.data).then();
          }
        }
      }

      this.logAudit('adicionar', responsavel, 'Importação completa de banco de dados efetuada com sucesso');
      return true;
    } catch (e) {
      console.error('Database import error:', e);
      return false;
    }
  }
}

export const db = new DBManager();
