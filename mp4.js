// Empacotador MP4 mínimo para um vídeo H.264 sem som (o que o VideoEncoder entrega no formato "avc").
// Devolve o começo do arquivo (ftyp + moov + cabeçalho do mdat); as amostras vêm logo depois, na ordem.
// O moov fica antes dos dados: o WhatsApp e o Instagram começam a ler sem esperar o fim do arquivo.
const u32 = n => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255];
const u16 = n => [n >> 8 & 255, n & 255];
const str = s => [...s].map(c => c.charCodeAt(0));
const cat = parts => { const o = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of parts) { o.set(p, i); i += p.length; } return o; };
const box = (type, ...parts) => { const body = cat(parts.map(p => p instanceof Uint8Array ? p : Uint8Array.from(p))); return cat([Uint8Array.from([...u32(body.length + 8), ...str(type)]), body]); };
const full = (type, version, flags, ...parts) => box(type, [version, flags >> 16 & 255, flags >> 8 & 255, flags & 255], ...parts);
const MATRIX = [...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x40000000)];

// sizes: tamanho de cada amostra; keys: índices (a partir de 0) das amostras de quadro-chave.
// description: o avcC que o codificador entrega; fps: quadros por segundo (inteiro).
export function mp4Head({ width, height, fps, description, sizes, keys }) {
  const n = sizes.length, TS = fps * 1000, dur = n * 1000;
  const ftyp = box('ftyp', str('isom'), u32(512), str('isom'), str('iso2'), str('avc1'), str('mp41'));
  const moov = mdatStart => {
    const stbl = box('stbl',
      full('stsd', 0, 0, u32(1), box('avc1', new Array(6).fill(0), u16(1), new Array(16).fill(0), u16(width), u16(height), u32(0x480000), u32(0x480000), u32(0), u16(1),
        new Array(32).fill(0), u16(0x18), u16(0xffff), box('avcC', new Uint8Array(description)))),
      full('stts', 0, 0, u32(1), u32(n), u32(1000)),
      full('stss', 0, 0, u32(keys.length), ...keys.map(k => u32(k + 1))),
      full('stsc', 0, 0, u32(1), u32(1), u32(n), u32(1)),
      full('stsz', 0, 0, u32(0), u32(n), ...sizes.map(u32)),
      full('stco', 0, 0, u32(1), u32(mdatStart)));
    return box('moov',
      full('mvhd', 0, 0, u32(0), u32(0), u32(TS), u32(dur), u32(0x10000), u16(0x100), new Array(10).fill(0), MATRIX, new Array(24).fill(0), u32(2)),
      box('trak',
        full('tkhd', 0, 3, u32(0), u32(0), u32(1), u32(0), u32(dur), new Array(8).fill(0), u16(0), u16(0), u16(0), u16(0), MATRIX, u32(width << 16), u32(height << 16)),
        box('mdia',
          full('mdhd', 0, 0, u32(0), u32(0), u32(TS), u32(dur), u16(0x55c4), u16(0)),
          full('hdlr', 0, 0, u32(0), str('vide'), new Array(12).fill(0), str('VideoHandler'), [0]),
          box('minf', full('vmhd', 0, 1, new Array(8).fill(0)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), stbl))));
  };
  // O tamanho do moov não depende do endereço dos dados: calcula uma vez para saber onde eles começam.
  const mdatStart = ftyp.length + moov(0).length + 8;
  const dataSize = sizes.reduce((a, b) => a + b, 0);
  if (dataSize + 8 > 0xffffffff) throw new Error('vídeo grande demais');
  return { head: cat([ftyp, moov(mdatStart), Uint8Array.from([...u32(dataSize + 8), ...str('mdat')])]), dataSize };
}
