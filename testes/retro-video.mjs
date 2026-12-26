// Testes do vídeo da retrospectiva (item 150): o empacotador MP4 e a conta de quadros compartilhada com a tela.
// Sem navegador: `node --no-warnings testes/retro-video.mjs`. O que precisa de codificador de verdade (VideoEncoder)
// foi conferido à parte, no navegador, com o ffprobe.
import { mp4Head } from '../mp4.js';
import { frameState, retroTimes, place, twine, geometry, tOf, retroData, CARD_W } from '../retro.js';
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
const geo = geometry(390, 693);
const uEnd = place(d.items, d.items[0].t, d.tEnd, geo.LW, i => d.items[i].img ? 152 : 62), line = twine(d.items, uEnd, geo.LW), { tArrive, total } = retroTimes(d.items, uEnd);
const st = t => frameState(t, { items: d.items, uEnd, xAt: line.xAt, tArrive, geo, capH: () => 116 });
ok(total > tArrive && tArrive >= tOf(uEnd), 'a duração cobre a chegada de hoje e os totais');
const i0 = d.items.findIndex(i => i.big), t0 = tOf(d.items[i0].u);
const a = st(t0 + .35 + .1);
ok(a.big && a.big.i === i0 && a.big.k === 0 && a.big.width === Math.min(geo.LW - 48, 342), 'o primeiro cartão grande aparece com o tamanho cheio');
const f = st(t0 + .35 + 1.7 + .9 - .001), it0 = d.items[i0];
ok(f.big.k > .999 && Math.abs(f.big.width - CARD_W) < .5 && Math.abs(f.big.top - (geo.anchor + f.tip - it0.u - it0.h / 2)) < .5, 'no fim do voo o cartão grande está no lugar do pequeno');
ok(JSON.stringify(st(3)) === JSON.stringify(st(3)), 'mesmo instante, mesmo quadro');
ok(st(0).tip === 0 && st(total).atToday && st(total).end === 1 && st(tArrive).end === 0, 'começa em zero, chega em hoje e os totais só entram depois');
const subida = [1, 2, 3, 4, 5, 6].map(t => st(t).tip);
ok(subida.every((v, k) => k === 0 || Math.abs(v - subida[k - 1] - 80) < 1e-9), 'o barbante sobe sempre na mesma velocidade (80 px/s)');

// --- O armário: nada encostado e a capivara em cima do barbante ---
const ev = d.items.filter(i => !i.mes);
ok(ev.every((e, k) => !k || e.u - ev[k - 1].u >= (e.h + ev[k - 1].h) / 2 + 16), 'um cartão nunca encosta no outro');
ok(d.items.filter(i => i.mes).every(m => ev.every(e => Math.abs(m.u - e.u) >= e.h / 2 + 12)), 'o marco do mês fica no vão, fora dos cartões');
ok(line.pins.every((p, k) => !k || p.u > line.pins[k - 1].u && p.x !== line.pins[k - 1].x), 'o barbante muda de direção em cada alfinete');
ok(Math.abs(st(total).tipX - 195) < 1 && line.segs.length === line.pins.length + ev.length, 'o barbante passa por todos e termina no meio, sob a capivara');
const ano = retroData({ baby: { name: 'Helena', birth_date: '2025-09-14' }, entries: [], months: 12, creator: 'u', names: {}, measures: [], members: [], birthPhoto: '', moments: [], photoOf: () => '' });
const uAno = place(ano.items, ano.items[0].t, ano.tEnd, 360, () => 62), lAno = twine(ano.items, uAno, 360);
ok(uAno >= 365 * 12 && lAno.pins.every((p, k) => !k || p.u - lAno.pins[k - 1].u < 420) && ano.items.filter(i => i.mes).length === 12, 'um ano quase sem registro: alfinetes pelo caminho e os 12 marcos');

// --- Taxa de bits: o arquivo fica abaixo do limite do WhatsApp (~16 MB) sem cortar nem acelerar ---
const { bitrateFor, MAX_BYTES } = await import('../retro-video.js');
ok(bitrateFor(720, 1280, 20) === Math.round(720 * 1280 * 30 * .1), 'vídeo curto: taxa cheia');
ok(bitrateFor(720, 1280, 100) * 100 / 8 <= MAX_BYTES, 'vídeo de 100 s: cabe em ~14 MB');
ok(bitrateFor(720, 1280, 3000) === 5e5, 'vídeo muito longo: nunca abaixo do piso de qualidade');
