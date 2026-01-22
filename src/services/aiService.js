// ACESSO DIRETO VIA HTTP (REST) - SEM SDK
// PROTOCOLO: RESTAURAÇÃO DE SISTEMA + INTEGRIDADE MUSICAL + METADADOS (v21.0)

export async function analyzeLyricsWithGemini(rawText, onLog, userApiKey) {
  const log = (msg) => {
    console.log(`[AI KERNEL]: ${msg}`);
    if (onLog) onLog(msg);
  };

  if (!userApiKey) throw new Error('Chave de API ausente.');

  log('Autenticando...');

  let targetModel = 'gemini-1.5-flash';
  let version = 'v1beta';

  // --- 1. DESCOBERTA (Restauração da lógica robusta do seu Original) ---
  try {
    const listUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${userApiKey}`;
    const listReq = await fetch(listUrl);

    if (listReq.ok) {
      const listData = await listReq.json();
      const models = listData.models || [];

      const flash = models.find(
        (m) => m.name.includes('1.5-flash') && !m.name.includes('latest')
      );
      const pro = models.find((m) => m.name.includes('1.5-pro'));

      if (flash) {
        targetModel = flash.name.replace('models/', '');
      } else if (pro) {
        targetModel = pro.name.replace('models/', '');
      } else {
        const any = models.find((m) =>
          m.supportedGenerationMethods?.includes('generateContent')
        );
        if (any) targetModel = any.name.replace('models/', '');
      }
      log(`Modelo ativo detectado: ${targetModel}`);
    } else {
      log('Falha na listagem. Usando rota padrão gemini-1.5-flash.');
    }
  } catch (e) {
    log('Aviso: Usando modelo padrão de fallback.');
  }

  const ENDPOINT = `https://generativelanguage.googleapis.com/${version}/models/${targetModel}:generateContent?key=${userApiKey}`;

  // --- 2. SUPER PROMPT MUSICOLÓGICO (Evoluído com Opção 2) ---
  const prompt = `
    ATUE COMO UM MAESTRO ESPECIALISTA E TEÓRICO MUSICAL.
    
    OBEJETIVO:
    Analisar a letra da música e estruturá-la em BLOCOS LÓGICOS para um PDF Ministerial.
    
    INTELIGÊNCIA DE ANÁLISE:
    1. Identifique a música pelo texto.
    2. Identifique REFRÕES, SOLOS/ESPONTÂNEOS e PONTES.
    3. Tente extrair com precisão: TOM (Ex: G, C#m), BPM (Ex: 72) e COMPASSO (Ex: 4/4).

    REGRAS TÉCNICAS (CRÍTICAS PARA O PDF):
    1. JAMAIS quebre versos em objetos separados.
    2. AGRUPE a estrofe INTEIRA num único campo "text".
    3. O primeiro objeto do array DEVE ser do tipo "metadata" contendo os campos técnicos.
    
    SCHEMA JSON:
    [
      { "type": "metadata", "key": "TOM", "bpm": "BPM", "time": "4/4" },
      { "type": "stanza", "text": "Linha 1\\nLinha 2" },
      { "type": "chorus", "text": "Refrão" }
    ]

    INPUT:
    ${rawText}
  `;

  try {
    log(`Analisando estrutura musical com ${targetModel}...`);

    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });

    if (response.status === 429) {
      throw new Error('Muitas requisições (Cota Excedida). Aguarde 1 minuto.');
    }

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(
        `Erro Google (${response.status}): ${
          err.error?.message || 'Modelo não suportado'
        }`
      );
    }

    const data = await response.json();
    const candidate = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!candidate) throw new Error('Sem resposta da IA.');

    let jsonString = candidate
      .replace(/```json/g, '')
      .replace(/```/g, '')
      .trim();
    const start = jsonString.indexOf('[');
    const end = jsonString.lastIndexOf(']');

    if (start === -1) throw new Error('JSON Estrutural não encontrado.');

    jsonString = jsonString.substring(start, end + 1);
    const parsedData = JSON.parse(jsonString);

    // Extração para o App.jsx
    const metadataBlock = parsedData.find((b) => b.type === 'metadata') || {
      key: 'G',
      bpm: '72',
      time: '4/4',
    };
    const structure = parsedData
      .filter((b) => b.type !== 'metadata')
      .map((block) => ({
        type: ['stanza', 'chorus', 'bridge', 'solo', 'spacer'].includes(
          block.type
        )
          ? block.type
          : 'stanza',
        text: Array.isArray(block.text)
          ? block.text.join('\n')
          : String(block.text || ' '),
      }));

    log(`Análise concluída: ${structure.length} seções.`);

    return { metadata: metadataBlock, structure };
  } catch (error) {
    log(`ERRO CRÍTICO: ${error.message}`);
    return {
      metadata: { key: 'G', bpm: '72', time: '4/4' },
      structure: [{ text: rawText, type: 'stanza' }],
    };
  }
}
