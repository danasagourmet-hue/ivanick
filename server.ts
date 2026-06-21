/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import {GoogleGenAI, Type} from '@google/genai';
import {createServer as createViteServer} from 'vite';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({limit: '20mb'}));

// Lazy instantiate Gemini client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      throw new Error('GEMINI_API_KEY não foi configurada nos segredos do AI Studio.');
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// Supabase configuration server endpoint (public credentials)
app.get('/api/supabase/config', (req, res) => {
  res.json({
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  });
});

// REST endpoints for Google Gemini AI logic
// 1. Categorize transaction
app.post('/api/ai/categorize', async (req, res) => {
  try {
    const {descricao, valor, tipo, categorias, subcategorias} = req.body;
    if (!descricao) {
      return res.status(400).json({error: 'Descrição é obrigatória'});
    }

    const ai = getGeminiClient();
    const prompt = `
      Você é o assistente financeiro inteligente da Família Danasa.
      O usuário criou um novo lançamento:
      - Descrição: "${descricao}"
      - Valor: ${valor || 'não informado'}
      - Tipo: "${tipo}" (pode ser "+" para receita ou "-" para despesa/saída)

      Categorias disponíveis: ${JSON.stringify(categorias)}
      Subcategorias disponíveis: ${JSON.stringify(subcategorias)}

      Sugira a categoria e subcategoria mais provável dentre as disponíveis. Se nenhuma se encaixar perfeitamente, escolha a que mais se aproxima ou sugira uma nova.
      Retorne em formato JSON.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            categoriaId: {
              type: Type.STRING,
              description: 'O ID da categoria sugerida que já existe, ou vazio se for sugerir criar uma nova',
            },
            subcategoriaId: {
              type: Type.STRING,
              description: 'O ID da subcat sugerida que já existe, ou vazio',
            },
            novaCategoriaNome: {
              type: Type.STRING,
              description: 'Nome para nova categoria se recomendável criar',
            },
            novaSubcategoriaNome: {
              type: Type.STRING,
              description: 'Nome para nova subcategoria se recomendável criar',
            },
            justificativa: {
              type: Type.STRING,
              description: 'Pequena justificativa para a sugestão',
            },
          },
          required: ['justificativa'],
        },
      },
    });

    const result = JSON.parse(response.text || '{}');
    res.json(result);
  } catch (error: any) {
    console.error('Categorize error:', error);
    res.status(500).json({error: error.message || 'Erro ao processar com IA'});
  }
});

// 2. Transcribe and parse audio transaction
app.post('/api/ai/audio-parse', async (req, res) => {
  try {
    const {audioData, mimeType, categorias, subcategorias} = req.body;
    if (!audioData) {
      return res.status(400).json({error: 'Dados de áudio não fornecidos'});
    }

    const ai = getGeminiClient();

    const mediaPart = {
      inlineData: {
        mimeType: mimeType || 'audio/webm',
        data: audioData,
      },
    };

    const textPart = {
      text: `
        Você é o assistente de voz do Painel Financeiro Futura "Família Danasa".
        Ouça esse áudio de gravação onde um membro da família descreve um novo gasto ou receita.
        Geralmente eles dizem algo como "gastei 50 reais de gasolina hoje veronica", ou "recebi pix de 1500 reais".

        Abaixo está a lista atual de categorias e subcategorias para ajudar você a associar:
        Categorias: ${JSON.stringify(categorias)}
        Subcategorias: ${JSON.stringify(subcategorias)}

        Com base no áudio, extraia os seguintes dados estruturados e retorne como JSON:
        - tipo: "+" para receita ou "-" para despesa
        - valor: número (ex: 50.50)
        - descricao: string limpa que resuma a ação (ex: "Combustível carro", "Almoço de domingo")
        - parceiroSugerido: "I" (Ivan), "V" (Veronica), "N" (Nicoli), ou "F" (Família) se mencionado no áudio.
        - categoriaId: ID se corresponder a uma categoria existente
        - subcategoriaId: ID se corresponder a uma subcategoria existente
        - carroKm: se o gasto for para abastecimento, tente deduzir se disseram a quilometragem ou envie nulo
        - criarCaixinha: verdadeiro se o usuário falou sobre guardar na caixinha ou criar uma caixinha
        - nomeCaixinha: nome da caixinha se mencionada
        - observacao: notas adicionais
      `,
    };

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: {
        parts: [mediaPart, textPart],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tipo: {type: Type.STRING},
            valor: {type: Type.NUMBER},
            descricao: {type: Type.STRING},
            responsavel: {
              type: Type.STRING,
              description: 'Deve ser "I", "V", "N", ou "F" se deduzido, ou "F" por padrão',
            },
            categoriaId: {type: Type.STRING},
            subcategoriaId: {type: Type.STRING},
            carroKm: {type: Type.NUMBER},
            criarCaixinha: {type: Type.BOOLEAN},
            nomeCaixinha: {type: Type.STRING},
            observacao: {type: Type.STRING},
          },
          required: ['tipo', 'valor', 'descricao', 'responsavel'],
        },
      },
    });

    const result = JSON.parse(response.text || '{}');
    res.json(result);
  } catch (error: any) {
    console.error('Audio parse error:', error);
    res.status(500).json({error: error.message || 'Erro ao processar áudio com IA'});
  }
});

// 3. AI Forecast & Predictions
app.post('/api/ai/forecast', async (req, res) => {
  try {
    const {lancamentos, categorias, subcategorias, mesSelecionado} = req.body;
    const ai = getGeminiClient();

    // Group previous months' data for AI to forecast correctly
    const monthlyHistory: Record<string, { totalEntradas: number; totalSaidas: number; categorias: Record<string, number> }> = {};
    
    if (Array.isArray(lancamentos)) {
      lancamentos.forEach((l: any) => {
        if (!l.data) return;
        const month = l.data.substring(0, 7); // Format: "YYYY-MM"
        if (month >= mesSelecionado) return; // skip selected month to analyze only past!
        
        if (!monthlyHistory[month]) {
          monthlyHistory[month] = { totalEntradas: 0, totalSaidas: 0, categorias: {} };
        }
        
        const valor = Number(l.valor) || 0;
        if (l.tipo === '+') {
          monthlyHistory[month].totalEntradas += valor;
        } else {
          monthlyHistory[month].totalSaidas += valor;
          const catId = l.categoriaId || 'outros';
          const catObj = categorias.find((c: any) => c.id === catId);
          const catName = catObj ? catObj.nome : 'Outros';
          monthlyHistory[month].categorias[catName] = (monthlyHistory[month].categorias[catName] || 0) + valor;
        }
      });
    }

    const prompt = `
      Você é o mestre de investimentos e planejamento financeiro da Família Danasa.
      Seu objetivo é analisar os lançamentos passados da família e dar previsões de gastos, recomendações de economia/orçamento para o mês selecionado (${mesSelecionado}), e análises inteligentes de investimentos.

      Aqui está o histórico completo e consolidado de TODOS os meses passados anteriores da família (entradas, saídas totais e despesas por categoria de cada mês anterior):
      ${JSON.stringify(monthlyHistory, null, 2)}

      Aqui está a lista recente de lançamentos individuais (últimos 300 registros) para entender comportamento, frequência e detalhes:
      ${JSON.stringify(Array.isArray(lancamentos) ? lancamentos.slice(0, 300) : [])}

      Lista de Categorias: ${JSON.stringify(categorias)}

      Com base em todo esse histórico completo de todos os meses anteriores da família, faça uma projeção do mês de gastos, estime quais categorias podem exceder ou onde estão os maiores gargalos, e proponha metas de economia realistas (Simulação do Mês).
      Retorne em formato JSON.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            previsaoEntradas: {type: Type.NUMBER},
            previsaoSaidas: {type: Type.NUMBER},
            maioresGargalos: {
              type: Type.ARRAY,
              items: {type: Type.STRING},
              description: 'Lista de categorias ou hábitos que representam riscos de gastos altos',
            },
            sugestoesEconomia: {
              type: Type.ARRAY,
              items: {type: Type.STRING},
              description: 'Dicas práticas de economia baseadas nos gastos analisados',
            },
            recomendacaoInvestimento: {
              type: Type.STRING,
              description: 'Análise de alocação recomendada para carteira de investimentos da família',
            },
            simulacaoMetas: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  categoriaNome: {type: Type.STRING},
                  valorLimiteSugerido: {type: Type.NUMBER},
                },
                required: ['categoriaNome', 'valorLimiteSugerido'],
              },
            },
          },
          required: ['previsaoEntradas', 'previsaoSaidas', 'maioresGargalos', 'sugestoesEconomia', 'recomendacaoInvestimento'],
        },
      },
    });

    const result = JSON.parse(response.text || '{}');
    res.json(result);
  } catch (error: any) {
    console.error('Forecast error:', error);
    res.status(500).json({error: error.message || 'Erro ao prever com IA'});
  }
});

// Configure Vite or Static server
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
