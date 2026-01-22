import React, { useState } from 'react';
import {
  Upload,
  Download,
  Plus,
  Trash2,
  Key,
  FileText,
  Activity,
} from 'lucide-react';
import { extractTextFromPDF } from './utils/pdfExtractor';
import { analyzeLyricsWithGemini } from './services/aiService';
import { generateMinisterialPDF } from './utils/pdfGenerator';

const SectionHeader = ({ title, badge }) => (
  <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
    <h3 className="font-bold text-slate-700 uppercase text-xs tracking-widest">
      {title}
    </h3>
    {badge && (
      <span className="bg-[#cfa156] text-white text-[10px] font-bold px-2 py-1 rounded uppercase shadow-sm">
        {badge}
      </span>
    )}
  </div>
);

const SystemTerminal = ({ logs }) => (
  <div className="bg-slate-900 rounded-xl p-4 font-mono text-xs h-40 flex flex-col shadow-inner border border-slate-700 mt-4">
    <div className="flex-1 overflow-y-auto space-y-1 custom-scrollbar">
      {logs.length === 0 && (
        <span className="text-slate-600 italic">Sistema Pronto.</span>
      )}
      {logs.map((log, i) => (
        <div
          key={i}
          className="text-green-400 border-l-2 border-green-800 pl-2"
        >
          <span className="text-slate-500">
            [{new Date().toLocaleTimeString()}]
          </span>{' '}
          {log}
        </div>
      ))}
    </div>
  </div>
);

export default function App() {
  const [status, setStatus] = useState('idle');
  const [blocks, setBlocks] = useState([]);
  const [title, setTitle] = useState('Nome da Música');
  const [logs, setLogs] = useState([]);

  // ESTADO DE METADADOS (Opção 2 - Integrado)
  const [metadata, setMetadata] = useState({ key: '', bpm: '', time: '4/4' });

  // ALTERAÇÃO PROTOCOLAR: INTEGRAÇÃO COM VERCEL/GITHUB ENV
  const [apiKey, setApiKey] = useState(
    import.meta.env.VITE_GEMINI_API_KEY || ''
  );

  const types = ['stanza', 'chorus', 'solo', 'bridge', 'spacer'];

  const addLog = (msg) => setLogs((prev) => [...prev, msg]);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!apiKey) {
      alert('API Key necessária.');
      return;
    }

    setStatus('processing');
    setLogs([]);
    addLog(`Lendo arquivo: ${file.name}`);

    try {
      addLog('Extraindo texto...');
      const rawText = await extractTextFromPDF(file);

      addLog('Maestro AI analisando estrutura e metadados...');
      const response = await analyzeLyricsWithGemini(rawText, addLog, apiKey);

      // Lógica de compatibilidade v21: Detecta se a IA retornou o novo objeto ou array simples
      const analyzedData = response.structure ? response.structure : response;
      const metaFromIA = response.metadata
        ? response.metadata
        : { key: '', bpm: '', time: '4/4' };

      if (!analyzedData || analyzedData.length === 0)
        throw new Error('IA retornou vazio.');

      setBlocks(analyzedData);
      setMetadata(metaFromIA);
      setTitle(file.name.replace('.pdf', ''));
      addLog('Pronto para Edição e Renderização.');
      setStatus('editing');
    } catch (error) {
      console.error(error);
      addLog(`ERRO: ${error.message}`);
      setStatus('idle');
    }
  };

  const toggleType = (index) => {
    const newBlocks = [...blocks];
    newBlocks[index].type =
      types[(types.indexOf(newBlocks[index].type) + 1) % types.length];
    setBlocks(newBlocks);
  };

  const updateBlockText = (index, newText) => {
    const newBlocks = [...blocks];
    newBlocks[index].text = newText;
    setBlocks(newBlocks);
  };

  const addSpacer = (index) => {
    const newBlocks = [...blocks];
    newBlocks.splice(index + 1, 0, { text: ' ', type: 'spacer' });
    setBlocks(newBlocks);
  };

  const removeBlock = (index, e) => {
    e.stopPropagation();
    setBlocks(blocks.filter((_, i) => i !== index));
  };

  const getBlockStyle = (type) => {
    const base =
      'border-l-4 p-4 rounded-r-lg transition-all duration-200 hover:shadow-md mb-2 bg-white relative';
    switch (type) {
      case 'chorus':
        return `${base} border-red-500 bg-red-50/50`;
      case 'solo':
        return `${base} border-blue-500 bg-blue-50/50`;
      case 'bridge':
        return `${base} border-blue-300 bg-blue-50/30`;
      case 'spacer':
        return `${base} border-slate-300 bg-slate-100 py-2 opacity-60 flex justify-center items-center h-8`;
      default:
        return `${base} border-slate-700`;
    }
  };

  return (
    <div className="min-h-screen bg-[#1a3c5e] font-sans flex flex-col items-center py-8 px-4">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-black text-white uppercase tracking-wider flex items-center justify-center gap-3">
          <Activity className="text-[#cfa156]" />
          Musicologia <span className="text-[#cfa156]">Pro</span>
        </h1>
        <p className="text-slate-300 text-[10px] font-bold uppercase tracking-[0.4em] mt-1 opacity-80">
          MIT Core v21.0 (Metadata Stability)
        </p>
      </div>

      <div className="bg-white w-full max-w-7xl rounded-[2rem] shadow-2xl overflow-hidden min-h-[850px] flex flex-col">
        <div className="bg-slate-100 px-6 py-3 border-b border-slate-200 flex items-center gap-4">
          <Key size={16} className="text-slate-500" />
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="flex-1 bg-transparent outline-none text-sm font-mono text-slate-600"
            placeholder="API Key..."
          />
          <span className="text-[10px] font-bold text-green-600 bg-green-100 px-2 py-1 rounded uppercase">
            Conectado
          </span>
        </div>

        <div className="flex-1 bg-[#f8fafc] p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 flex flex-col gap-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <SectionHeader title="Controle" badge="Input" />
              <div
                className={`relative border-2 border-dashed border-slate-200 rounded-xl bg-slate-50 h-32 flex flex-col items-center justify-center text-center hover:border-[#cfa156] hover:bg-yellow-50/50 transition-all cursor-pointer overflow-hidden group mb-6`}
              >
                <input
                  type="file"
                  accept=".pdf"
                  onChange={handleFileUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
                <div className="group-hover:scale-105 transition-transform duration-300">
                  <p className="text-xs font-bold text-slate-600 uppercase">
                    Carregar PDF
                  </p>
                </div>
              </div>
              <SystemTerminal logs={logs} />
            </div>

            {/* PAINEL DE METADADOS - OPÇÃO 2 */}
            {status === 'editing' && (
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 animate-in slide-in-from-left-4 duration-500">
                <SectionHeader title="Metadados Musicais" badge="Opção 2" />
                <div className="grid grid-cols-3 gap-3">
                  <div className="flex flex-col">
                    <label className="text-[9px] font-bold text-slate-400 mb-1 uppercase">
                      Tom
                    </label>
                    <input
                      value={metadata.key}
                      onChange={(e) =>
                        setMetadata({ ...metadata, key: e.target.value })
                      }
                      className="bg-slate-50 border p-2 rounded text-sm font-bold text-blue-600 outline-none focus:border-blue-400 transition-colors"
                      placeholder="G"
                    />
                  </div>
                  <div className="flex flex-col">
                    <label className="text-[9px] font-bold text-slate-400 mb-1 uppercase">
                      Bpm
                    </label>
                    <input
                      value={metadata.bpm}
                      onChange={(e) =>
                        setMetadata({ ...metadata, bpm: e.target.value })
                      }
                      className="bg-slate-50 border p-2 rounded text-sm font-bold text-slate-700 outline-none focus:border-[#cfa156] transition-colors"
                      placeholder="72"
                    />
                  </div>
                  <div className="flex flex-col">
                    <label className="text-[9px] font-bold text-slate-400 mb-1 uppercase">
                      Comp.
                    </label>
                    <input
                      value={metadata.time}
                      onChange={(e) =>
                        setMetadata({ ...metadata, time: e.target.value })
                      }
                      className="bg-slate-50 border p-2 rounded text-sm font-bold text-slate-700 outline-none focus:border-[#cfa156] transition-colors"
                      placeholder="4/4"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex-1">
              <SectionHeader title="Legenda" />
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <div className="w-3 h-3 bg-slate-700 rounded-full"></div>{' '}
                  Estrofe (Editável)
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div> Refrão
                  (Editável)
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <div className="w-3 h-3 bg-blue-500 rounded-full"></div> Solo
                  (Editável)
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 flex flex-col">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-full flex flex-col">
              <div className="flex justify-between items-center mb-6">
                <SectionHeader title="Editor Visual" />
                {status === 'editing' && (
                  <button
                    onClick={() =>
                      generateMinisterialPDF(blocks, title, metadata)
                    }
                    className="bg-[#cfa156] hover:bg-yellow-600 text-white px-6 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-lg transition-all active:scale-95"
                  >
                    <Download size={16} /> GERAR PDF (Smart Fit)
                  </button>
                )}
              </div>
              <div className="flex-1 bg-slate-50 rounded-xl border border-slate-200 overflow-hidden relative shadow-inner">
                {status !== 'editing' ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-300 select-none">
                    <FileText size={64} className="mb-4 opacity-20" />
                    <p className="font-bold text-sm tracking-wide opacity-50">
                      AGUARDANDO ARQUIVO...
                    </p>
                  </div>
                ) : (
                  <div className="absolute inset-0 overflow-y-auto p-6 custom-scrollbar">
                    <div className="max-w-3xl mx-auto space-y-4 pb-24">
                      <input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full bg-transparent text-2xl font-black text-slate-800 mb-8 border-b-2 border-transparent focus:border-[#cfa156] outline-none transition-colors"
                        placeholder="Título da Música"
                      />
                      {blocks.map((block, idx) => (
                        <div
                          key={idx}
                          className={`group ${getBlockStyle(block.type)}`}
                        >
                          <div
                            onClick={() => toggleType(idx)}
                            className="flex justify-between items-center border-b border-black/5 pb-2 mb-2 cursor-pointer select-none hover:bg-black/5 rounded-t px-2 -mx-2 pt-1 transition-colors"
                          >
                            <span
                              className={`text-[10px] font-bold uppercase tracking-widest ${
                                block.type === 'chorus'
                                  ? 'text-red-700'
                                  : block.type === 'solo'
                                  ? 'text-blue-700'
                                  : 'text-slate-800'
                              }`}
                            >
                              {block.type === 'spacer' ? 'DIVISOR' : block.type}
                            </span>
                            <span className="text-[10px] text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                              Alterar Tipo
                            </span>
                          </div>
                          {block.type !== 'spacer' ? (
                            <textarea
                              value={block.text}
                              onChange={(e) =>
                                updateBlockText(idx, e.target.value)
                              }
                              className="w-full bg-transparent border-none outline-none resize-none overflow-hidden text-sm md:text-base font-medium leading-relaxed font-sans text-slate-700 focus:bg-white/50 rounded transition-colors"
                              rows={block.text.split('\n').length}
                              spellCheck="false"
                            />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center pointer-events-none">
                              <div className="w-full border-t border-dashed border-slate-300"></div>
                            </div>
                          )}
                          <div className="flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute -right-3 top-2 translate-x-full z-10">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                addSpacer(idx);
                              }}
                              className="p-2 bg-white rounded-lg hover:bg-slate-100 text-slate-400 shadow-sm border border-slate-200"
                              title="Adicionar Espaço"
                            >
                              <Plus size={16} />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                removeBlock(idx, e);
                              }}
                              className="p-2 bg-white rounded-lg hover:bg-red-50 text-red-400 shadow-sm border border-slate-200"
                              title="Remover Bloco"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
