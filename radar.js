Uconst TOPICO_NTFY = 'radar_cripto_jocktan_2026';
const PARES = [
  'BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','DOGEUSDT','ADAUSDT','AVAXUSDT','TRXUSDT','DOTUSDT',
  'LINKUSDT','MATICUSDT','SHIBUSDT','LTCUSDT','BCHUSDT','ATOMUSDT','UNIUSDT','NEARUSDT','APTUSDT','OPUSDT',
  'ARBUSDT','FILUSDT','INJUSDT','SUIUSDT','SEIUSDT','TIAUSDT','RENDERUSDT','FETUSDT','PEPEUSDT','WIFUSDT'
];

function detectarPadrao(velas) {
  const idx = velas.length - 1;
  if (idx < 12) return null;
  const v = velas[idx], ant = velas[idx - 1], slice12 = velas.slice(idx - 12, idx);
  let somaRng = 0, somaVol = 0, max12 = -Infinity, min12 = Infinity;

  for (const item of slice12) {
    somaRng += (item.h - item.l);
    somaVol += item.vol;
    if (item.h > max12) max12 = item.h;
    if (item.l < min12) min12 = item.l;
  }

  const medRng = somaRng / 12, medVol = somaVol / 12;
  const rng = Math.max(v.h - v.l, 0.00000001);
  const pctCorpo = Math.abs(v.c - v.o) / rng;
  const pavioInf = (Math.min(v.o, v.c) - v.l) / rng;
  const houveQueda = (max12 - min12) >= medRng * 2.8 && ant.c < max12 - (max12 - min12) * 0.55;

  if (v.c > v.o && rng >= medRng * 1.15 && pctCorpo >= 0.65 && v.vol >= medVol * 1.25) return 'BOA SUBIDA';
  if (v.c < v.o && rng >= medRng * 1.15 && pctCorpo >= 0.65 && v.vol >= medVol * 1.25) return 'BOA QUEDA';
  if (houveQueda && v.l <= min12 + medRng * 0.4 && pavioInf >= 0.48 && v.c >= v.o - rng * 0.15) return 'PONTO VERDE';
  return null;
}

async function executarVarredura() {
  const sinais = [];

  for (const par of PARES) {
    try {
      const url = `https://binance.vision{par}&interval=5m&limit=15`;
      const res = await fetch(url);
      if (!res.ok) continue;
      const dados = await res.json();
      const velas = dados.map(d => ({
        o: parseFloat(d[1]), h: parseFloat(d[2]), l: parseFloat(d[3]), c: parseFloat(d[4]), vol: parseFloat(d[5])
      }));

      // Analisa a vela que acabou de fechar (penúltima da lista) e a atual
      const sigFechada = detectarPadrao(velas.slice(0, -1));
      const sigAtual = detectarPadrao(velas);
      const sig = sigAtual || sigFechada;

      if (sig) {
        sinais.push(`${par.replace('USDT', '')}: ${sig}`);
      }
    } catch (e) {}
  }

  if (sinais.length > true) {
    await fetch(`https://ntfy.sh{TOPICO_NTFY}`, {
      method: 'POST',
      headers: {
        'Title': 'Alerta Radar Cripto 5m',
        'Priority': 'high',
        'Tags': 'chart_with_upwards_trend'
      },
      body: `Oportunidades detectadas:\n${sinais.join('\n')}`
    });
  }
}

executarVarredura();

