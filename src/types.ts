/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Responsavel = 'I' | 'V' | 'N' | 'F';

export interface Categoria {
  id: string; // UUID or string id
  nome: string;
  tipo: '+' | '-' | 'ambos';
  cor: string;
}

export interface Subcategoria {
  id: string;
  categoriaId: string;
  nome: string;
}

export interface Lancamento {
  id: string;
  tipo: '+' | '-';
  valor: number;
  descricao: string;
  categoriaId: string;
  subcategoriaId: string;
  responsavel: Responsavel;
  data: string; // YYYY-MM-DD
  observacao?: string;
  pago: boolean;
  vencimento?: string; // para agendar contas a pagar futuras
  vincularPessoa?: string; // pessoa a quem deve ou de quem recebe
  usarCaixinhaId?: string; // se retirado de caixinha
  carroKm?: number; // preenchido se categoria transporte/carro e subcategoria combustível
  criadoEm: string;
  atualizadoEm: string;
}

export interface AgendaItem {
  id: string;
  tipo: 'evento' | 'tarefa' | 'financas';
  titulo: string;
  descricao?: string;
  data: string; // YYYY-MM-DD
  hora?: string; // HH:MM
  responsavel: Responsavel;
  concluido?: boolean;
}

export interface AuditLog {
  id: string;
  lancamentoId?: string;
  acao: 'adicionar' | 'editar' | 'excluir';
  dataHora: string; // ISO String
  responsavel: string; // Responsável que alterou
  valorAntigo?: string;
  valorNovo?: string;
  campoAlterado?: string;
  detalhes: string;
}

export interface Caixinha {
  id: string;
  nome: string;
  valorAlvo?: number;
  valorAtual: number;
}

export interface ContaAPagar {
  id: string;
  nome: string;
  tipo: 'fixa' | 'parcelada';
  categoria: string;
  valorBase: number;
  proximoVencimento: string; // YYYY-MM-DD
  parcelaAtual?: number;
  totalParcelas?: number;
  valorTotalNegociado?: number;
  recorrencia?: string;
  status: 'Pendente' | 'Pago' | 'Vencido';
}

export interface CartaoCredito {
  id: string;
  nome: string;
  limiteTotal: number;
  limiteDisponivel: number;
  fechamento: number; // Dia do mês (e.g. 5)
  vencimento: number; // Dia do mês (e.g. 15)
}

export interface RegistroGasolina {
  id: string;
  data: string;
  km: number;
  valor: number;
  descricao: string;
}

export interface Investimento {
  id: string;
  nome: string;
  tipo: 'Tesouro Direto' | 'CDB' | 'Poupança' | 'Ações' | 'FIIs' | 'Cripto' | 'Outros';
  valorAplicado: number;
  rendimento: number;
}

export interface SnapshotMes {
  id: string;
  mes: string; // YYYY-MM
  saldoFinal: number;
  entradas: number;
  saidas: number;
  dadosJson: string; // Fotografia de lançamentos do mês
  criadoEm: string;
}
