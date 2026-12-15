// Testes do vídeo da retrospectiva (item 150): o empacotador MP4 e a conta de quadros compartilhada com a tela.
// Sem navegador: `node --no-warnings testes/retro-video.mjs`. O que precisa de codificador de verdade (VideoEncoder)
// foi conferido à parte, no navegador, com o ffprobe.
import { mp4Head } from '../mp4.js';
import { frameState, retroTimes, place, tOf, retroData } from '../retro.js';
const ok = (c, m) => { if (!c) { console.log('FALHOU:', m); process.exitCode = 1; } else console.log('ok:', m); };

// --- MP4: caixas bem formadas, endereços certos ---
const sizes = [900, 120, 130, 110, 950, 100], keys = [0, 4], avcC = Uint8Array.from([1, 66, 0, 31, 255, 225, 0, 4, 103, 66, 0, 31, 1, 0, 2, 104, 206]);
const { head, dataSize } = mp4Head({ width: 720, height: 1280, fps: 30, description: avcC, sizes, keys });
const dv = new DataView(head.buffer, head.byteOffset, head.byteLength);
const type = o => String.fromCharCode(...head.slice(o + 4, o + 8));
const kids = (o, end) => { const out = []; while (o < end) { const n = dv.getUint32(o); out.push({ t: type(o), o, n }); o += n; } return out; };
const top = kids(0, head.length - 8);
ok(top.map(b => b.t).join() === 'ftyp,moov', 'começa com ftyp e moov (o WhatsApp lê sem esperar o fim)');
const mdatAt = head.length - 8;
ok(type(mdatAt) === 'mdat' && dv.getUint32(mdatAt) === dataSize + 8 && dataSize === 2310, 'cabeçalho do mdat com o tamanho dos dados');
const find = (path, o = 0, end = head.length - 8) => { let b = kids(o, end).find(k => k.t === path[0]); if (!b) return null; return path.length === 1 ? b : find(path.slice(1), b.o + 8 + (b.t === 'stsd' ? 8 : 0), b.o + b.n); };
const moov = top[1];
const stbl = find(['trak', 'mdia', 'minf', 'stbl'], moov.o + 8, moov.o + moov.n);
ok(!!stbl && kids(stbl.o + 8, stbl.o + stbl.n).map(b => b.t).join() === 'stsd,stts,stss,stsc,stsz,stco', 'trilha com stsd, stts, stss, stsc, stsz e stco');
const sb = Object.fromEntries(kids(stbl.o + 8, stbl.o + stbl.n).map(b => [b.t, b]));
ok(dv.getUint32(sb.stco.o + 16) === head.length, 'o endereço dos dados (stco) é logo depois do cabeçalho');
ok(dv.getUint32(sb.stsz.o + 16) === sizes.length && dv.getUint32(sb.stsz.o + 20) === 900 && dv.getUint32(sb.stts.o + 16) === sizes.length, 'quantidade e tamanho das amostras');
ok(dv.getUint32(sb.stss.o + 12) === 2 && dv.getUint32(sb.stss.o + 16) === 1 && dv.getUint32(sb.stss.o + 20) === 5, 'quadros-chave nas amostras 1 e 5');
const hasAvcC = head.some((_, i) => i < head.length - 4 && String.fromCharCode(...head.slice(i, i + 4)) === 'avcC');
ok(hasAvcC, 'avcC do codificador dentro do vídeo');

// --- Conta de quadros: a mesma da tela ---
const baby = { name: 'Helena', birth_date: '2026-09-14' };
const mk = (id, day, note, img) => ({ id, title: 'M' + id, happened_on: day, note, img });
const d = retroData({ baby, entries: [], months: 3, creator: 'u', names: {}, measures: [], members: [], birthPhoto: 'a.jpg',
  moments: [mk('a', '2026-09-21', 'nota'), mk('b', '2026-10-20', null), mk('c', '2026-11-20', 'x')], photoOf: m => m.id === 'a' ? 'f.jpg' : '' });
const yToday = place(d.items, d.items[0].t, d.tEnd), { tArrive, total } = retroTimes(d.items, yToday);
const W = 390, H = 693, geo = {};
d.items.forEach((it, i) => { if (!it.mes && !it.pill) geo[i] = { x: it.lado === 'l' ? 16 : W - 16 - 150, y: it.y - 22, w: 150, h: 100 }; });
const st = t => frameState(t, { items: d.items, yToday, tArrive, W, H, slot: i => geo[i] });
ok(total > tArrive && tArrive >= tOf(yToday), 'a duração cobre a chegada de hoje e os totais');
const i0 = d.items.findIndex(i => i.big);
const a = st(tOf(d.items[i0].y) + .35 + .1);
ok(a.big && a.big.i === i0 && a.big.k === 0 && a.big.width === Math.min(W - 48, 342), 'o primeiro cartão grande aparece com o tamanho cheio');
const f = st(tOf(d.items[i0].y) + .35 + 1.7 + .9);
ok(!f.big || f.big.k >= .999, 'no fim do voo o cartão grande está no lugar do pequeno');
const s1 = st(3), s2 = st(3);
ok(JSON.stringify(s1) === JSON.stringify(s2), 'mesmo instante, mesmo quadro');
ok(st(0).tipY === 0 && st(total).atToday && st(total).end === 1 && st(tArrive).end === 0, 'começa em zero, chega em hoje e os totais só entram depois');
const subida = [1, 2, 3, 4, 5, 6].map(t => st(t).tipY);
ok(subida.every((v, k) => k === 0 || Math.abs(v - subida[k - 1] - 80) < 1e-9), 'a linha sobe sempre na mesma velocidade (80 px/s)');

// --- Taxa de bits: o arquivo fica abaixo do limite do WhatsApp (~16 MB) sem cortar nem acelerar ---
const { bitrateFor, MAX_BYTES } = await import('../retro-video.js');
ok(bitrateFor(720, 1280, 20) === Math.round(720 * 1280 * 30 * .1), 'vídeo curto: taxa cheia');
ok(bitrateFor(720, 1280, 100) * 100 / 8 <= MAX_BYTES, 'vídeo de 100 s: cabe em ~14 MB');
ok(bitrateFor(720, 1280, 3000) === 5e5, 'vídeo muito longo: nunca abaixo do piso de qualidade');
