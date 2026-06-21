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
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '20mb' }));

// Gemini (SAFE INIT)
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey.includes('MY_GEMINI_API_KEY')) {
      throw new Error('GEMINI_API_KEY não configurada');
    }

    aiClient = new GoogleGenAI({ apiKey });
  }

  return aiClient;
}

// Supabase config
app.get('/api/supabase/config', (req, res) => {
  res.json({
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  });
});

/* =========================
   IA CATEGORIZE (SAFE MODE)
   ========================= */
app.post('/api/ai/categorize', async (req, res) => {
  try {
    const { descricao, categorias, subcategorias } = req.body;

    // 🔥 FALLBACK IMEDIATO (não trava sistema)
    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        categoriaId: '',
        subcategoriaId: '',
        novaCategoriaNome: '',
        novaSubcategoriaNome: '',
        justificativa: 'IA desativada temporariamente (fallback automático)',
      });
    }

    if (!descricao) {
      return res.status(400).json({ error: 'Descrição é obrigatória' });
    }

    const ai = getGeminiClient();

    const prompt = `
      Sugira categoria para: ${descricao}
      Categorias: ${JSON.stringify(categorias)}
      Subcategorias: ${JSON.stringify(subcategorias)}
      Responda JSON.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            categoriaId: { type: Type.STRING },
            subcategoriaId: { type: Type.STRING },
            novaCategoriaNome: { type: Type.STRING },
            novaSubcategoriaNome: { type: Type.STRING },
            justificativa: { type: Type.STRING },
          },
          required: ['justificativa'],
        },
      },
    });

    return res.json(JSON.parse(response.text || '{}'));

  } catch (error: any) {
    console.error('AI ERROR:', error);

    // 🔥 NUNCA quebrar fluxo
    return res.json({
      categoriaId: '',
      subcategoriaId: '',
      novaCategoriaNome: '',
      novaSubcategoriaNome: '',
      justificativa: 'IA falhou, mas sistema continua funcionando',
    });
  }
});

/* =========================
   AUDIO (SAFE MODE)
   ========================= */
app.post('/api/ai/audio-parse', async (req, res) => {
  try {
    return res.json({
      tipo: '-',
      valor: 0,
      descricao: 'fallback audio (IA desativada)',
      responsavel: 'F',
      categoriaId: '',
      subcategoriaId: '',
      carroKm: null,
      criarCaixinha: false,
      nomeCaixinha: '',
      observacao: ''
    });
  } catch (error: any) {
    return res.status(500).json({ error: 'Audio fallback error' });
  }
});

/* =========================
   FORECAST (SAFE MODE)
   ========================= */
app.post('/api/ai/forecast', async (req, res) => {
  return res.json({
    previsaoEntradas: 0,
    previsaoSaidas: 0,
    maioresGargalos: [],
    sugestoesEconomia: [],
    recomendacaoInvestimento: 'IA desativada temporariamente',
    simulacaoMetas: []
  });
});

// Vite / Static
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();