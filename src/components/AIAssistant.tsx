/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useState, useRef} from 'react';
import {Mic, MicOff, Loader, RefreshCw, AlertTriangle, Play} from 'lucide-react';
import {getAudioBase64} from '../utils/helpers';
import {Categoria, Subcategoria} from '../types';

interface AIAssistantProps {
  categorias: Categoria[];
  subcategorias: Subcategoria[];
  onResultParsed: (data: {
    tipo: '+' | '-';
    valor: number;
    descricao: string;
    responsavel: 'I' | 'V' | 'N' | 'F';
    categoriaId?: string;
    subcategoriaId?: string;
    observacao?: string;
    carroKm?: number;
    criarCaixinha?: boolean;
    nomeCaixinha?: string;
  }) => void;
}

export default function AIAssistant({categorias, subcategorias, onResultParsed}: AIAssistantProps) {
  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mediaBlob, setMediaBlob] = useState<Blob | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    setError(null);
    setMediaBlob(null);
    audioChunksRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      const mediaRecorder = new MediaRecorder(stream, {mimeType: 'audio/webm'});
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, {type: 'audio/webm'});
        setMediaBlob(audioBlob);
        processAudio(audioBlob);
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setRecording(true);
    } catch (err: any) {
      console.error('Error starting audio mic capture:', err);
      setError('Aperte em permitir microfone para utilizar comando de voz inteligente.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      // stop elements in stream
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setRecording(false);
    }
  };

  const processAudio = async (blob: Blob) => {
    setProcessing(true);
    setError(null);
    try {
      const base64Audio = await getAudioBase64(blob);
      const res = await fetch('/api/ai/audio-parse', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          audioData: base64Audio,
          mimeType: 'audio/webm',
          categorias,
          subcategorias,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Erro do servidor de inteligência artificial.');
      }

      const parsedData = await res.json();
      onResultParsed(parsedData);
    } catch (err: any) {
      console.error('Error processing voice transaction:', err);
      setError(err.message || 'Falha ao analisar voz. Grave novamente descrevendo valor e ação.');
    } finally {
      setProcessing(false);
    }
  };

  const handlePlayRecording = () => {
    if (mediaBlob) {
      const url = URL.createObjectURL(mediaBlob);
      const audio = new Audio(url);
      audio.play();
    }
  };

  return (
    <div id="ai-assistant-container" className="p-4 border border-dashed border-pink-500/30 rounded-xl bg-pink-950/10">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h4 className="text-sm font-semibold text-pink-400 font-sans">Lançamento Inteligente por Voz</h4>
          <p className="text-xs text-gray-400">Fale a transação (ex: "gastei 80 reais com gasolina verônica")</p>
        </div>
        <div className="flex h-2 w-2 relative">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-pink-500"></span>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center py-6">
        {recording ? (
          <button
            id="mic-stop-btn"
            onClick={stopRecording}
            className="flex items-center justify-center w-16 h-16 rounded-full bg-red-500 shadow-lg shadow-red-500/20 text-white cursor-pointer hover:scale-105 active:scale-95 transition-all duration-300 animate-pulse hover:bg-red-600"
          >
            <MicOff className="w-8 h-8" />
          </button>
        ) : processing ? (
          <div className="flex flex-col items-center justify-center space-y-2">
            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-blue-950 border border-blue-500 text-blue-400">
              <Loader className="w-8 h-8 animate-spin" />
            </div>
            <span className="text-xs text-blue-300 font-mono animate-pulse">Analisando dados do áudio...</span>
          </div>
        ) : (
          <button
            id="mic-start-btn"
            onClick={startRecording}
            className="flex items-center justify-center w-16 h-16 rounded-full bg-pink-500 shadow-lg shadow-pink-500/30 text-white cursor-pointer hover:scale-110 active:scale-95 transition-all duration-300 hover:bg-pink-600"
          >
            <Mic className="w-8 h-8" />
          </button>
        )}

        <div className="mt-4 text-center">
          {recording && <span className="text-xs text-red-400 font-mono">Gravando voz... Toque para finalizar</span>}
          {!recording && !processing && <span className="text-xs text-gray-400">Toque no microfone para iniciar gravação</span>}
        </div>
      </div>

      {error && (
        <div className="mt-2 flex items-start space-x-2 text-xs text-red-400 bg-red-950/20 p-2.5 rounded-lg border border-red-500/20">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {mediaBlob && !processing && (
        <div className="mt-2 flex items-center justify-between bg-black/40 p-2 rounded-lg border border-gray-800">
          <span className="text-xs text-gray-400 font-mono">Áudio Gravado</span>
          <button
            id="play-recording-btn"
            onClick={handlePlayRecording}
            className="flex items-center space-x-1 text-xs text-pink-400 hover:text-pink-300"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Escutar</span>
          </button>
        </div>
      )}
    </div>
  );
}
