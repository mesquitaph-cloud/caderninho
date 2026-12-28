// Cenários de teste. O servidor cola este arquivo no fim do fake-sb.js: T, entries e Q vêm de lá.
const CEN = (() => {
  const q = new URLSearchParams(location.search).get('cenario');
  if (q) sessionStorage.setItem('teste-cenario', q);
  return sessionStorage.getItem('teste-cenario') || 'normal';
})();
console.info('[teste] cenário:', CEN);

// Ajudantes dos cenários: a hora de um registro, "d dias atrás às hh:mm" e apagar os registros que
// passam num teste.
const at = e => Date.parse(e.at);
const dia = (d, hh = 0, mm = 0) => sod(NOW) - d * DAY + hh * 36e5 + mm * MIN;
const rmWhere = ok => { for (let i = entries.length - 1; i >= 0; i--) if (ok(entries[i])) entries.splice(i, 1); };

// "Apagar" de verdade (no fake-sb.js não apaga nada).
const thenOrig = Q.prototype.then;
Q.prototype.then = function (ok, ko) {
  if (this.op !== 'delete') return thenOrig.call(this, ok, ko);
  const rows = T[this.t] || [];
  for (const r of rows.filter(r => this.f.every(f => f(r)))) rows.splice(rows.indexOf(r), 1);
  return Promise.resolve({ data: [], error: null }).then(ok, ko);
};

// Quem anotou: no banco de verdade, a trava do 001 põe quem está logado.
const thenAuthor = Q.prototype.then;
Q.prototype.then = function (ok, ko) {
  if (this.t === 'entries' && this.op === 'insert' && this.row) this.row = { ...this.row, author_id: ME };
  return thenAuthor.call(this, ok, ko);
};

// window.testeLento = 3000 deixa a leitura dos registros 3 segundos mais lenta (para ver a tela durante
// um recarregamento, como ao voltar para o app).
const thenFast = Q.prototype.then;
Q.prototype.then = function (ok, ko) {
  if (this.t !== 'entries' || this.op !== 'select' || !window.testeLento) return thenFast.call(this, ok, ko);
  return new Promise(r => setTimeout(r, window.testeLento)).then(() => thenFast.call(this, ok, ko));
};
// window.testeFalha = true faz a leitura dos registros dar erro (como sem internet).
const thenOk = Q.prototype.then;
Q.prototype.then = function (ok, ko) {
  if (this.t !== 'entries' || this.op !== 'select' || !window.testeFalha) return thenOk.call(this, ok, ko);
  return Promise.resolve({ data: null, error: { message: 'teste' } }).then(ok, ko);
};

// window.testeGravaLenta = 3000 atrasa a gravação dos registros; window.testeGravaFalha = true faz ela dar erro.
const thenGrava = Q.prototype.then;
Q.prototype.then = function (ok, ko) {
  if (this.t !== 'entries' || this.op !== 'insert' || !(window.testeGravaLenta || window.testeGravaFalha)) return thenGrava.call(this, ok, ko);
  return new Promise(r => setTimeout(r, window.testeGravaLenta || 0)).then(() => window.testeGravaFalha
    ? Promise.resolve({ data: null, error: { message: 'teste' } }).then(ok, ko) : thenGrava.call(this, ok, ko));
};

// Dúvidas (item 237): o mesmo atraso e a mesma falha valem para a marca "já perguntei"; cada gravação fica em
// window.testeDuvGravou, e as dúvidas ficam guardadas na aba, como no banco, para sobreviver ao recarregar.
const thenDuv = Q.prototype.then;
Q.prototype.then = function (ok, ko) {
  if (this.t !== 'questions' || this.op === 'select') return thenDuv.call(this, ok, ko);
  (window.testeDuvGravou = window.testeDuvGravou || []).push({ op: this.op, ...this.row });
  return new Promise(r => setTimeout(r, window.testeGravaLenta || 0)).then(() => window.testeGravaFalha
    ? Promise.resolve({ data: null, error: { message: 'teste' } }).then(ok, ko)
    : thenDuv.call(this, d => { sessionStorage.setItem('teste-duvidas', JSON.stringify(T.questions)); return ok ? ok(d) : d; }, ko));
};

// "nascimento": a rotina vai até o dia em que a Helena nasceu (97 dias), para a aba Mês voltar até
// julho. "sem-nascimento": o mesmo, sem a data de nascimento anotada (a aba Mês volta até o cadastro).
if (CEN === 'nascimento' || CEN === 'sem-nascimento' || CEN === 'retro-150') {
  for (let d = 96; d > 40; d--) {
    const base = sod(NOW) - d * DAY, h = (hh, mm = 0) => base + hh * 36e5 + mm * MIN + Math.round((rnd() - .5) * 20) * MIN;
    for (const hh of [0, 3, 6, 9, 12, 15, 18, 21]) {
      const t = h(hh, 30), side = pick(['left', 'right', 'both']);
      add(t, 'feed', { src: 'breast', side, left_min: side !== 'right' ? 12 : null, right_min: side !== 'left' ? 10 : null });
      add(t + 25 * MIN, 'diaper', rnd() < .4 ? { pee: true, poo: true, poo_size: 'medio' } : { pee: true });
    }
    for (const [a, z] of [[1, 3], [4, 6], [7, 9], [10, 12], [13, 15], [16, 18], [19, 21], [22, 24.4]]) { add(h(a, 10), 'sleep'); add(h(z, 0), 'wake'); }
  }
  if (CEN === 'sem-nascimento') T.babies[0].birth_date = null;
}

// "dorme-muito": a foto do guia "Recém-nascido dorme muito" do site (07/11). Mamou há 3h10, trocou a
// fralda há 2h50 e dorme há 2h40, sem nada depois.
if (CEN === 'dorme-muito') {
  rmWhere(e => at(e) >= NOW - 200 * MIN);
  add(NOW - 200 * MIN, 'wake'); // fecha um sono que a rotina de base tenha deixado aberto
  add(NOW - 190 * MIN, 'feed', { src: 'breast', side: 'left', left_min: 15, right_min: null });
  add(NOW - 170 * MIN, 'diaper', { pee: true });
  add(NOW - 160 * MIN, 'sleep');
}

let ME = U.me;
const RPC = {};

if (CEN === 'sono-aberto') {
  // Some todo sono e despertar dos últimos 6 dias; fica um "Dormiu" às 20h50 de 6 dias atrás, sem "Acordou".
  const from = dia(6);
  rmWhere(e => (e.kind === 'sleep' || e.kind === 'wake') && at(e) >= from);
  add(from + 20 * 36e5 + 50 * MIN, 'sleep');
}

// "noites": noites variadas para o cartão "Como foram as noites" da aba Mês. Troca todo sono que começa
// entre 18h e 7h por uma noite de um de três jeitos: longa (6 a 8 h seguidas), com 3 despertares ou comum.
// "noites-foto" é a base da foto do guia "Regressão do sono" (mais abaixo).
if (CEN === 'noites' || CEN === 'noites-foto') {
  const hr = e => new Date(at(e)).getHours();
  rmWhere(e => (e.kind === 'sleep' || e.kind === 'wake') && (hr(e) >= 18 || hr(e) < 7));
  for (let d = 40; d >= 1; d--) {
    const base = sod(NOW) - d * DAY, bed = base + 19 * 36e5 + Math.round(rnd() * 120) * MIN, up = base + DAY + 6.5 * 36e5;
    const r = rnd(), cuts = r < .3 ? [bed + (6 + rnd() * 2) * 36e5] : r < .55 ? [base + DAY + 30 * MIN, base + DAY + 150 * MIN, base + DAY + 270 * MIN] : [base + DAY + 120 * MIN];
    // Metade das noites com um cochilo curto às 18h, que não pode virar a hora de dormir.
    if (rnd() < .5) { add(base + 18 * 36e5 + 10 * MIN, 'sleep'); add(base + 18 * 36e5 + 30 * MIN, 'wake'); }
    let s = bed;
    // Nos despertares: às vezes mamadeira, de vez em quando cólica, tosse ou vômito.
    for (const c of cuts) {
      if (c >= up) break;
      add(s, 'sleep'); add(c, 'wake'); s = c + 25 * MIN;
      if (rnd() < .6) add(c + 5 * MIN, 'feed', { src: 'bottle', ml: 90 });
      const r2 = rnd();
      if (r2 < .08) add(c + 10 * MIN, 'symptom', { symptom: 'colica' });
      else if (r2 < .12) add(c + 10 * MIN, 'symptom', { symptom: 'tosse' });
      else if (r2 < .14) add(c + 10 * MIN, 'vomit');
    }
    add(s, 'sleep'); add(up, 'wake');
  }
}

// "mamadeira": todas as mamadas na mamadeira de fórmula, para a foto do guia "Quantos ml" (07/11). Com
// ?foto=1 sobram ~5 por dia; de 140 a 170 ml dá ~800 ml/dia, perto da média de 864 ml/dia aos 3-4 meses
// num estudo japonês com 578 bebês só de fórmula (Milk Science, J-STAGE) e de 120 a 150 ml/kg/dia (NHMRC).
if (CEN === 'mamadeira') {
  for (const e of entries) if (e.kind === 'feed') {
    e.src = 'bottle'; e.ml = pick([140, 150, 150, 160, 170]);
    delete e.side; delete e.left_min; delete e.right_min;
  }
}

// "?foto=1" (com qualquer cenário): limpa os gráficos para as fotos dos guias do site (07/11). Tira
// mamada e fralda que caem no meio de um sono e uma em cada três das que sobram (fralda com cocô fica).
const FOTO = (() => {
  if (new URLSearchParams(location.search).get('foto')) sessionStorage.setItem('teste-foto', '1');
  return sessionStorage.getItem('teste-foto') === '1';
})();
if (FOTO) {
  const evs = entries.slice().sort((a, b) => at(a) - at(b)), naps = [];
  let s0 = null;
  for (const e of evs) {
    if (e.kind === 'sleep' && s0 === null) s0 = at(e);
    else if (e.kind === 'wake' && s0 !== null) { naps.push([s0, at(e)]); s0 = null; }
  }
  if (s0 !== null) naps.push([s0, NOW]);
  const inSleep = t => naps.some(([a, z]) => t > a + MIN && t < z - MIN);
  let n = 0;
  const drop = new Set(evs.filter(e => (e.kind === 'feed' || e.kind === 'diaper') && (inSleep(at(e)) || (!e.poo && ++n % 3 === 0))));
  rmWhere(e => drop.has(e));
  window.testeRegistros = entries;
}

// "noites-foto": a foto do guia "Regressão do sono" (Patrick, 07/11), tirada com ?foto=1. As noites do
// "noites", com despertares a mais em três delas. Na foto de 07/11, dia(3) foi quarta e dia(6), domingo.
if (CEN === 'noites-foto') {
  const rm = (a, z, kinds) => rmWhere(e => at(e) >= a && at(e) <= z && kinds.includes(e.kind));
  const wake = (t, awake, feed) => { add(t, 'wake'); if (feed) add(t + 5 * MIN, 'feed', { src: 'bottle', ml: 90 }); add(t + awake * MIN, 'sleep'); };
  // Hoje: na madrugada, um despertar com mamada e outro por volta das 2h, 50 min acordada sem mamar.
  rm(dia(0, 0), dia(0, 6), ['sleep', 'wake', 'feed']);
  wake(dia(0, 0, 40), 20, true); wake(dia(0, 2, 10), 50, false);
  // Quarta: mais um despertar sem mamada na madrugada e dois entre 18h e 0h.
  wake(dia(3, 0, 50), 25, false); wake(dia(3, 21, 30), 20, false); wake(dia(3, 23, 10), 25, false);
  // Domingo: um despertar à 0h com mamada e um às 20h (a hora de dormir passa para 19h20).
  wake(dia(6, 0, 0), 25, true);
  rm(dia(6, 19), dia(6, 21), ['sleep', 'feed']);
  add(dia(6, 19, 5), 'feed', { src: 'bottle', ml: 120 }); add(dia(6, 19, 20), 'sleep'); wake(dia(6, 20, 0), 20, false);
}

// "mamadeira-dia": a foto do guia "Quantos ml o bebê toma na mamadeira" (prévia aprovada pelo Patrick em
// 13/11). Abrir com o relógio às 23:30 e &foto=1. Uma família que só anota mamadeira: hoje seis, de fórmula,
// somando 810 ml; nenhum sono, fralda ou remédio anotado (Acordou e Última fralda ficam "sem registro").
if (CEN === 'mamadeira-dia' || CEN === 'mamadeira-98') {
  // "mamadeira-98": conta antiga que usa mamadeira e ainda não escolheu o que vai nela (item 98).
  if (CEN === 'mamadeira-98') { Object.assign(T.babies[0], { name: 'Marina', feeding: null, bottle_milk: null }); }
  rmWhere(e => at(e) >= dia(0) - 3 * 36e5 || e.kind !== 'feed');
  T.medicines.length = 0;
  const quem = { Carol: U.me, Pedro: U.p, Vo: U.v };
  for (const [hh, mm, ml, q] of [[6, 10, 120, 'Carol'], [9, 20, 150, 'Vo'], [12, 40, 130, 'Vo'], [15, 50, 150, 'Pedro'], [19, 0, 120, 'Carol'], [22, 10, 140, 'Pedro']]) {
    add(dia(0, hh, mm), 'feed', { src: 'bottle', ml });
    entries[entries.length - 1].author_id = quem[q];
  }
  entries.sort((a, b) => at(a) - at(b));
  // Item 96: ?leite=formula|materno|dois põe o padrão no bebê; a mamadeira das 22:10 já leva o tipo (as antigas ficam sem).
  // ?nome=Maximiliano troca o nome da Vó, para testar nome comprido no "Quem fez".
  const nm = new URLSearchParams(location.search).get('nome'); if (nm) T.profiles.find(p => p.id === U.v).display_name = nm;
  const lt = new URLSearchParams(location.search).get('leite');
  if (lt) { const k0 = T.babies[0]; k0.feeding = lt === 'dois' ? 'both' : 'bottle'; k0.bottle_milk = { formula: 'formula', materno: 'breast_milk', dois: 'both' }[lt];
    const e22 = entries.find(e => at(e) === dia(0, 22, 10)); if (e22) e22.milk = lt === 'materno' ? 'breast_milk' : 'formula'; }
}

// "app-convite": finge o app do iPhone aberto por um link de convite (Universal Link), sem passar
// pelo navegador. O app tem de mostrar a tela do convite, não "Criar família".
if (CEN === 'app-convite') {
  const real = window.Capacitor;
  window.Capacitor = { ...real, isNativePlatform: () => true, getPlatform: () => 'ios',
    registerPlugin: name => name === 'App'
      ? { getLaunchUrl: async () => ({ url: 'https://soneca.app.br/?convite=teste-convite' }), addListener: () => ({ remove() {} }), getInfo: async () => ({ version: '1.0.4', build: '1' }) }
      : new Proxy({}, { get: () => async () => ({}) }) };
}

// "app-remedio": finge o app do Android, com avisos de mentira guardados em window.avisos (pendentes)
// e window.tocarAviso(n) para fingir o toque. Mais um remédio de 8 em 8 horas.
if (CEN === 'app-remedio' || CEN === 'app-tarefas' || CEN === 'app-janela' || CEN === 'app-antes' || CEN === 'app-conta-nova' || CEN === 'onb-app' || CEN.startsWith('app-fam223')) {
  const real = window.Capacitor, perm = { display: CEN === 'app-antes' || CEN.startsWith('app-fam223') ? 'granted' : 'prompt' }, taps = [];
  window.avisos = [];
  window.tocarAviso = n => taps.forEach(f => f({ notification: n }));
  const LN = {
    checkPermissions: async () => ({ ...perm }),
    requestPermissions: async () => { perm.display = 'granted'; return { ...perm }; },
    createChannel: async c => { window.canal = c; },
    getPending: async () => ({ notifications: window.avisos.map(n => ({ ...n })) }),
    schedule: async ({ notifications }) => { window.avisos.push(...notifications); return { notifications }; },
    cancel: async ({ notifications }) => { const ids = new Set(notifications.map(n => n.id)); window.avisos = window.avisos.filter(n => !ids.has(n.id)); },
    addListener: (ev, f) => { if (ev === 'localNotificationActionPerformed') taps.push(f); return { remove() {} }; },
  };
  window.Capacitor = { ...real, isNativePlatform: () => true, getPlatform: () => new URLSearchParams(location.search).get('ios') ? 'ios' : 'android',   // &ios=1: iPhone
    registerPlugin: name => name === 'LocalNotifications' ? LN : name === 'App'
      ? { getLaunchUrl: async () => ({}), addListener: () => ({ remove() {} }), getInfo: async () => ({ version: '1.0.4', build: '1' }) }
      : name === 'SocialLogin' ? { initialize: async () => ({}), login: async () => ({ result: { idToken: 'token-de-teste', profile: { givenName: 'Nova' } } }) }
      : new Proxy({}, { get: () => async () => ({}) }) };
  if (CEN === 'app-remedio' || CEN === 'app-tarefas') T.medicines.push({ id: 'm-2', family_id: T.medicines[0].family_id, baby_id: T.medicines[0].baby_id, name: 'Amoxicilina', amount: '5 ml',
    schedule: 'every', times: ['06:00:00', '14:00:00', '22:00:00'], every_hours: 8, start_date: ymd(NOW - DAY), days: 7, stopped_at: null,
    created_by: U.me, created_at: new Date(NOW - 2 * DAY).toISOString() });
}

// "app-lembrete" (07/11): o app do Android com a família nova do "bv-nova" (a Ana e o Pedro, sem registros),
// para o cartão "Tudo pronto" e o lembrete de registrar (item 120). "app-avaliar": o mesmo app com a rotina da Carol,
// para o pedido de avaliação. Os avisos agendados ficam em window.avisos; os que já tocaram, em
// window.tocados; a janela de permissão, em window.permissoes (quantas vezes apareceu).
if (CEN === 'app-lembrete' || CEN === 'app-avaliar') {
  // ?perm=denied (o Android não pede mais) ou ?perm=granted: o pedido do primeiro Dormiu (item 116).
  const real = window.Capacitor, perm = { display: new URLSearchParams(location.search).get('perm') || 'prompt' };
  window.avisos = []; window.tocados = []; window.permissoes = 0; window.avaliacoes = [];
  const LN = {
    checkPermissions: async () => ({ ...perm }),
    requestPermissions: async () => { window.permissoes++; if (perm.display !== 'denied') perm.display = 'granted'; return { ...perm }; },
    createChannel: async c => { (window.canais ||= []).push(c); },
    getPending: async () => ({ notifications: window.avisos.map(n => ({ ...n })) }),
    getDeliveredNotifications: async () => ({ notifications: window.tocados.map(n => ({ ...n })) }),
    removeDeliveredNotifications: async ({ notifications }) => { const ids = new Set(notifications.map(n => +n.id)); window.tocados = window.tocados.filter(n => !ids.has(+n.id)); },
    schedule: async ({ notifications }) => { window.avisos.push(...notifications); return { notifications }; },
    cancel: async ({ notifications }) => { const ids = new Set(notifications.map(n => n.id)); window.avisos = window.avisos.filter(n => !ids.has(n.id)); },
    addListener: () => ({ remove() {} }),
  };
  window.Capacitor = { ...real, isNativePlatform: () => true, getPlatform: () => 'android',
    registerPlugin: name => name === 'LocalNotifications' ? LN
      : name === 'AppReview' ? { requestReview: async () => { window.avaliacoes.push(new Date().toISOString()); } }
      : name === 'App' ? { getLaunchUrl: async () => ({}), addListener: () => ({ remove() {} }), getInfo: async () => ({ version: '' }) }
      : new Proxy({}, { get: () => async () => ({}) }) };
}

// "app-avaliacao": finge o app do iPhone; cada pedido de avaliação na loja entra em window.avaliacoes.
if (CEN === 'app-avaliacao') {
  const real = window.Capacitor;
  window.avaliacoes = [];
  window.Capacitor = { ...real, isNativePlatform: () => true, getPlatform: () => 'ios',
    registerPlugin: name => name === 'AppReview' ? { requestReview: async () => { window.avaliacoes.push(new Date().toISOString()); } }
      : name === 'App' ? { getLaunchUrl: async () => ({}), addListener: () => ({ remove() {} }) }
      : new Proxy({}, { get: () => async () => ({}) }) };
}

// "app-sono" (item 116): finge o app do iPhone com o plugin do sono na tela de bloqueio. O que o app mandou
// mostrar fica em window.sono.state; window.tocarAcordou({sent, failed}) finge o botão. ?sem033=1: sem a chave.
// Push (item 126): o cadastro do aparelho fica em window.sono.cadastros; window.chegarPush() finge um push.
if (CEN === 'app-sono') {
  const real = window.Capacitor, ouvintes = [];
  window.sono = { state: null, mudou: [], cadastros: [] };
  window.chegarPush = () => ouvintes.forEach(f => f({ push: true }));
  RPC.register_push_device = args => { window.sono.cadastros.push(args); return { data: null }; };
  RPC.unregister_push_device = () => { window.sono.cadastros.push('fora'); return { data: null }; };
  window.tocarAcordou = (extra = {}) => { window.sono.state = JSON.stringify({ ...JSON.parse(window.sono.state), woke: Date.now(), ...extra }); ouvintes.forEach(f => f({})); };
  const Sono = {
    get: async () => ({ state: window.sono.state }),
    update: async ({ state }) => { if (state !== window.sono.state) window.sono.mudou.push(state); window.sono.state = state; },
    addListener: (ev, f) => { ouvintes.push(f); return { remove() {} }; },
    push: async ({ on }) => ({ platform: 'ios', ...(on ? { token: 'token-de-teste' } : {}) }),
  };
  if (!new URLSearchParams(location.search).get('sem033')) RPC.create_wake_key = () => ({ data: 'chave-de-teste' });
  window.Capacitor = { ...real, isNativePlatform: () => true, getPlatform: () => 'ios',
    registerPlugin: name => name === 'Sono' ? Sono : name === 'App' ? { getLaunchUrl: async () => ({}), addListener: () => ({ remove() {} }), getInfo: async () => ({ version: '1.0.5', build: '1' }) }
      : new Proxy({}, { get: () => async () => ({}) }) };
}

if (CEN === 'sem-familia' || CEN === 'app-convite') {
  // A Ca: conta nova, nome e Termos aceitos, nenhuma família. O convite "teste-convite" vale.
  ME = 'u-ca';
  T.profiles.push({ id: ME, display_name: 'Ca' });
  T.consents = [{ kind: 'terms', version: '1.9', family_id: null, created_at: '2026-10-17T12:00:00Z' }];
  const fam = T.families.splice(0), mem = T.family_members.splice(0);
  RPC.invite_info = ({ tok }) => tok === 'teste-convite'
    ? [{ creator_name: 'Carol', family_name: fam[0].name, is_valid: true }] : [];
  RPC.accept_invite = ({ tok }) => {
    if (tok !== 'teste-convite') return { error: { message: 'invite_not_found' } };
    if (!T.families.length) { T.families.push(...fam); T.family_members.push(...mem); }
    T.family_members.push({ family_id: fam[0].id, user_id: ME, joined_at: new Date().toISOString() });
    return { data: fam[0].id };
  };
}

// Boas-vindas (30/10). "bv-nova": a Ana acabou de criar a Família Souza, com o Pedro e nenhum registro,
// só com Mamada, Sono e Fralda. "bv-convidado": o Pedro acabou de entrar na Família Andrade por convite.
// "bv-dias": a Carol, sozinha na família, entrou há 4 dias, com Ordenha e Cuidados desligados.
if (CEN === 'bv-nova' || CEN === 'app-lembrete') {
  ME = 'u-ana';
  T.profiles.push({ id: ME, display_name: 'Ana' });
  T.families = [{ id: 'f-2', name: 'Família Souza', creator_id: ME, created_at: new Date().toISOString() }];
  T.family_members = [{ family_id: 'f-2', user_id: ME, joined_at: new Date().toISOString() }];
  T.babies = [{ id: 'b-2', family_id: 'f-2', name: 'Pedro', birth_date: ymd(NOW - 20 * DAY), sex: 'M', created_at: new Date().toISOString() }];
  T.family_settings = [{ family_id: 'f-2', hidden_kinds: ['med', 'symptom', 'pump', 'care'] }];
  T.consents = [{ kind: 'terms', version: '1.9', family_id: null, created_at: new Date().toISOString() }, { kind: 'baby', version: '1.9', family_id: 'f-2', created_at: new Date().toISOString() }];
}
if (CEN === 'bv-convidado') {
  ME = U.p;
  T.family_members.find(m => m.user_id === U.p).joined_at = new Date().toISOString();
}
if (CEN === 'bv-dias') {
  window.testeBvDesde = sod(NOW) - 10 * DAY;
  T.family_members = [{ family_id: F, user_id: U.me, joined_at: new Date(sod(NOW) - 4 * DAY).toISOString() }];
  T.family_settings = [{ family_id: F, hidden_kinds: ['pump', 'care'] }];
}

// "convite35" (item 35, 22/11): só a própria pessoa na família, com a rotina de 40 dias (3+ dias de registro) e sem
// cartões de boas-vindas. ?membros=2 põe o 2º membro.
if (CEN === 'convite35') {
  window.testeBvDesde = NOW + 1e9;
  if (new URLSearchParams(location.search).get('membros') !== '2') T.family_members = [{ family_id: F, user_id: U.me, joined_at: '2026-07-01T00:00:00Z' }];
}

// "app-politica": finge o app do iPhone; o que o app manda abrir no navegador do celular fica em
// window.abertos (para conferir que a Política e os Termos não abrem o próprio app).
if (CEN === 'app-politica') {
  const real = window.Capacitor;
  window.abertos = [];
  window.Capacitor = { ...real, isNativePlatform: () => true, getPlatform: () => 'ios',
    registerPlugin: name => name === 'Browser' ? { open: async o => { window.abertos.push(o.url); } }
      : name === 'App' ? { getLaunchUrl: async () => ({}), addListener: () => ({ remove() {} }) }
      : new Proxy({}, { get: () => async () => ({}) }) };
}

// "quem-fez": quem fez diferente de quem anotou e "pegou no sono sozinha" (02/11). Nos últimos 30
// dias, 1 a cada 4 "Dormiu" pegou no sono sozinha, e as mamadeiras e fraldas que o Pedro anotou foi
// a Carol que fez.
if (CEN === 'quem-fez') {
  let i = 0;
  for (const e of entries) {
    if (at(e) < dia(30)) continue;
    if (e.kind === 'sleep' && i++ % 4 === 0) e.self_settled = true;
    if (e.author_id === U.p && (e.kind === 'diaper' || (e.kind === 'feed' && e.src === 'bottle'))) e.done_by = U.me;
  }
}

// "fraldas": a foto do guia "Quantas fraldas por dia" do site (08/11). Nos últimos 7 dias, de 6 a 8
// fraldas por dia, de 1 a 3 com cocô (nos dados de exemplo são sempre 8). Hoje fica como está.
if (CEN === 'fraldas' || CEN === 'sem-coco') {
  const alvo = [null, [7, 2], [6, 1], [8, 3], [6, 2], [7, 1], [8, 2], [7, 3]];
  for (let d = 1; d < alvo.length; d++) {
    const a = dia(d), [n, poos] = alvo[d];
    const ds = entries.filter(e => e.kind === 'diaper' && at(e) >= a && at(e) < a + DAY).sort((x, y) => at(x) - at(y));
    // Tira as que sobram espalhadas pelo dia; o cocô fica em fraldas espaçadas.
    const fora = ds.length - n, sai = new Set();
    for (let i = 0; i < fora; i++) sai.add(ds[Math.floor((i + .5) * ds.length / fora)]);
    rmWhere(e => sai.has(e));
    const ficam = ds.filter(e => !sai.has(e));
    ficam.forEach((e, i) => {
      const poo = Math.floor(i * poos / ficam.length) !== Math.floor((i + 1) * poos / ficam.length);
      if (poo) { e.poo = true; e.poo_size = e.poo_size || 'medio'; } else { delete e.poo; delete e.poo_size; }
    });
  }
}

// "sem-coco": a foto do guia "Bebê não faz cocô há X dias" do site (08/11). O mesmo do "fraldas", mas
// sem cocô de 5 dias atrás, às 6h, até 2 dias atrás, às 9h40, quando vem um cocô grande (só xixi nesse
// meio). Na foto de 08/11, o intervalo vai de seg 2, 20:37, a sex 6, 09:40: 3 dias e 13h.
if (CEN === 'sem-coco') {
  const a = dia(5, 6), z = dia(2, 9, 40);
  for (const e of entries) if (e.kind === 'diaper' && at(e) > a && at(e) < z + 4 * 36e5) { delete e.poo; delete e.poo_size; }
  add(z, 'diaper', { pee: true, poo: true, poo_size: 'grande' });
}

// "carrossel" (08/11): fotos do carrossel da página inicial. A Helena acordada há pouco mais de uma hora
// (para "Acordou há" no alto da tela) e três dúvidas para a consulta. Abrir com o relógio às 13h.
if (CEN === 'carrossel') {
  const sl = entries.filter(e => e.kind === 'sleep').pop(), wk = entries.filter(e => e.kind === 'wake').pop();
  if (sl && (!wk || at(sl) > at(wk))) add(Math.max(at(sl) + 60 * MIN, NOW - 72 * MIN), 'wake');
  entries.sort((a, b) => at(a) - at(b));
  T.questions = [
    { id: 'qc1', family_id: F, baby_id: B, body: 'É normal ficar 3 dias sem cocô?', asked_on: null, answer: null, created_at: new Date(NOW - 6 * DAY).toISOString() },
    { id: 'qc2', family_id: F, baby_id: B, body: 'Os cochilos da tarde estão curtos, é normal?', asked_on: null, answer: null, created_at: new Date(NOW - 4 * DAY).toISOString() },
    { id: 'qc3', family_id: F, baby_id: B, body: 'Quando começar a introdução alimentar?', asked_on: null, answer: null, created_at: new Date(NOW - 2 * DAY).toISOString() },
  ];
}

// Onboarding v02 (18/11), o login no fim. "onb-novo": sem conta, sem família (o onboarding inteiro; abra com
// ?convite=teste-convite para o convite). "onb-app": o mesmo no "app do Android" (avisos em window.avisos, login
// do Google pela janela do celular). "onb-sem-familia": já com conta, nome e aceite, sem família (perguntas sem a
// tela de login). Para "conta com família" use o cenário "normal". Sem conta, o login de mentira guarda a sessão
// na aba (sessionStorage 'teste-logado'): o Google "sai da página" de verdade (recarrega) e volta com a sessão.
// window.escritas lista tudo o que seria gravado no banco (inserir, atualizar, apagar, funções): antes do login e
// antes de "Criar família" tem de estar vazia. Senha do código por e-mail de mentira: 123456.
const SEM_CONTA = CEN === 'onb-novo' || CEN === 'onb-app';
window.escritas = [];
const thenLog = Q.prototype.then;
Q.prototype.then = function (ok, ko) { if (this.op !== 'select') window.escritas.push(this.t + ':' + this.op); return thenLog.call(this, ok, ko); };
const logado = () => !SEM_CONTA || sessionStorage.getItem('teste-logado') === '1';
const entrar = () => sessionStorage.setItem('teste-logado', '1');

const baseClient = createClient;
createClient = (...a) => {
  const c = baseClient(...a);
  c.auth.getSession = async () => ({ data: { session: logado() ? { user: { id: ME, email: ME + '@exemplo.com', user_metadata: { full_name: SEM_CONTA ? 'Nova Pessoa' : '' } } } : null } });
  c.auth.signInWithOtp = async () => ({ error: null });
  c.auth.verifyOtp = async ({ token }) => token === '123456' ? (entrar(), { error: null }) : { error: { message: 'invalid' } };
  c.auth.signInWithOAuth = async () => { entrar(); location.replace(location.pathname + '?volta=google'); return { error: null }; };
  c.auth.signInWithIdToken = async () => { entrar(); return { error: null }; };
  c.auth.updateUser = async () => { window.escritas.push('auth:updateUser'); return { error: null }; };
  c.rpc = async (name, args) => {
    // Eventos de uso (item 173): não são gravação da família; ficam em window.eventos, para testes/eventos.mjs.
    if (name === 'registrar_eventos') { (window.eventos ||= []).push(...args.p_lote.map(e => ({ ...e, aparelho: args.p_aparelho }))); return { data: null, error: null }; }
    if (!/^invite_(info|baby)$/.test(name)) window.escritas.push('rpc:' + name);
    // O que o app manda ao abrir (itens 93 e 172), para testes/abertura.mjs. ?antes045=1: o banco sem o supabase/045.
    if (name === 'log_open') {
      (window.aberturas ||= []).push(args || null);
      if (args && new URLSearchParams(location.search).get('antes045')) return { data: null, error: { code: 'PGRST202' } };
    }
    const r = RPC[name] ? RPC[name](args || {}) : null;
    if (r && (r.error || 'data' in r)) return { data: r.data ?? null, error: r.error ?? null };
    return { data: r, error: null };
  };
  return c;
};

// "tarefas" e "app-tarefas" (08/11, Tarefas e Pomada): a rotina da Helena com banho de sol às 9h, tummy time
// 3 vezes por dia e a pomada na troca de fralda (Bepantol e Hipoglós), e a última fralda de hoje com as duas
// pomadas. "app-tarefas" finge o app do Android, como o "app-remedio" (avisos em window.avisos).
// "tarefas-vazio": sem nenhuma tarefa programada (a capivara).
T.routines = T.routines || [];
if (CEN === 'tarefas' || CEN === 'app-tarefas') {
  const fam = T.babies[0].family_id, baby = T.babies[0].id, made = new Date(NOW - 5 * DAY).toISOString();
  T.routines.push(
    { id: 'r-1', family_id: fam, baby_id: baby, kind: 'sunbath', name: null, schedule: 'fixed', times: ['09:00:00'], per_day: null, items: null, stopped_at: null, created_by: U.me, created_at: made },
    { id: 'r-2', family_id: fam, baby_id: baby, kind: 'tummy', name: null, schedule: 'count', times: null, per_day: 3, items: null, stopped_at: null, created_by: U.me, created_at: made },
    { id: 'r-3', family_id: fam, baby_id: baby, kind: 'ointment', name: null, schedule: 'diaper', times: null, per_day: null, items: ['Bepantol', 'Hipoglós'], stopped_at: null, created_by: U.p, created_at: made });
  const d = T.entries.filter(e => e.kind === 'diaper').at(-1);
  if (d) T.entries.push({ id: 'oint-1', family_id: fam, baby_id: baby, kind: 'ointment', at: d.at, ointments: ['Bepantol', 'Hipoglós'], diaper_id: d.id,
                          author_id: d.author_id, created_at: d.at });
}

// "app-fam223" (item 223): a Família com uma linha por tela. Noite das 19h às 6h, Vitamina D às 20:00, Banho às
// 19:00 e Banho de sol às 9h já feito. Às 17:30 nada está atrasado; às 20:30, o remédio e o banho estão.
// "app-fam223-vazio": sem remédio e sem tarefa.
if (CEN.startsWith('app-fam223')) {
  window.testeBvDesde = NOW + 1e9;   // sem cartões de boas-vindas
  const fam = T.babies[0].family_id, baby = T.babies[0].id, made = new Date(NOW - 5 * DAY).toISOString();
  T.babies[0].night = [{ from: ymd(NOW - 30 * DAY), start: 19, end: 6 }];
  T.babies.forEach(b => Object.assign(b, { feeding: 'both', bottle_milk: 'breast_milk' }));   // sem os popups de novidade
  localStorage.setItem('cad-nov60-' + U.me, '1');
  T.babies.forEach(b => { for (const k of ['cad-mamadeira98-', 'cad-medalert-', 'cad-tarefaalert-']) localStorage.setItem(k + b.id, '1'); });
  T.medicines.length = 0; T.routines = T.routines || []; T.routines.length = 0;
  // "app-fam223-consulta" (item 225): o mesmo, com duas dúvidas sem resposta e três orientações de duas consultas.
  const day = n => ymd(NOW - n * DAY), q = (id, body, n, answer = null) => ({ id, family_id: fam, baby_id: baby, body, asked_on: answer ? day(n) : null, answer, created_at: new Date(NOW - (n + 1) * DAY).toISOString() });
  T.questions = CEN === 'app-fam223-vazio' ? [] : [
    q('q-1', 'Quando começar a introdução alimentar?', 3), q('q-2', 'Pode usar protetor solar?', 1),
    q('q-3', 'É normal ficar 3 dias sem cocô?', 12, 'Se estiver mamando bem e a barriga mole, pode esperar.'),
    q('q-4', 'Precisa acordar para mamar?', 12, 'Não precisa mais, o peso está subindo.'),
    q('q-5', 'Como limpar o nariz entupido?', 42, 'Soro fisiológico antes das mamadas.')];
  // Um peso anotado na consulta de 12 dias atrás, para o período "Desde a última consulta" (itens 217 e 225).
  if (CEN === 'app-fam223-consulta') T.weights.push({ id: 'w-con', family_id: fam, baby_id: baby, measured_on: day(12), grams: 5900, cm: 59.5, note: 'Consulta com o pediatra' });
  if (CEN !== 'app-fam223-vazio') {
    T.medicines.push({ id: 'm-1', family_id: fam, baby_id: baby, name: 'Vitamina D', amount: '2 gotas', schedule: 'fixed', times: ['20:00:00'], every_hours: null, start_date: ymd(NOW - 5 * DAY), days: null, stopped_at: null, created_by: U.me, created_at: made });
    const task = (id, kind, x) => ({ id, family_id: fam, baby_id: baby, kind, name: null, schedule: 'fixed', times: null, per_day: null, items: null, stopped_at: null, created_by: U.me, created_at: made, ...x });
    T.routines.push(task('r-b', 'bath', { times: ['19:00:00'], night: true }), task('r-m', 'massage', { schedule: 'need', night: true }), task('r-s', 'sunbath', { times: ['09:00:00'] }));
    T.entries.push({ id: 'sol-1', family_id: fam, baby_id: baby, kind: 'sunbath', at: new Date(new Date(NOW).setHours(9, 5, 0, 0)).toISOString(), author_id: U.me });
  }
}

// Onboarding novo e janela de sono (itens 40, 46, 47, 57, 60 e 61; 13/11).
// "conta-nova" (e "app-conta-nova", que finge o app do Android, com os avisos em window.avisos): conta
// recém-criada, sem nome nem família, para passar por todas as telas. O convite "teste-convite" vale e
// mostra a Família Andrade com a Helena. O que "Criar família" grava fica em T (window.testeT).
if (CEN === 'conta-nova' || CEN === 'app-conta-nova' || CEN.startsWith('onb-')) {
  ME = 'u-nova';
  T.consents = [];
  const fam = T.families.splice(0), mem = T.family_members.splice(0), kids = T.babies.splice(0);
  T.entries.splice(0);
  RPC.create_family = ({ family_name, baby_name, baby_birth }) => {
    const fid = 'f-nova', bid = 'b-nova', now = new Date().toISOString();
    T.families.push({ id: fid, name: family_name, creator_id: ME, created_at: now });
    T.family_members.push({ family_id: fid, user_id: ME, joined_at: now });
    if (baby_name) T.babies.push({ id: bid, family_id: fid, name: baby_name, birth_date: baby_birth, sex: null, created_at: now });
    return { data: fid };
  };
  RPC.invite_info = ({ tok }) => tok === 'teste-convite' ? [{ creator_name: 'Carol', family_name: fam[0].name, is_valid: true }] : [];
  RPC.invite_baby = ({ tok }) => tok === 'teste-convite' ? [{ baby_name: kids[0].name, birth_date: kids[0].birth_date }] : [];
  RPC.accept_invite = ({ tok }) => {
    if (tok !== 'teste-convite') return { error: { message: 'invite_not_found' } };
    T.families.push(...fam); T.family_members.push(...mem); T.babies.push(...kids);
    T.family_members.push({ family_id: fam[0].id, user_id: ME, joined_at: new Date().toISOString() });
    return { data: fam[0].id };
  };
  window.testeT = T;
}

// "janela" (e "app-janela", o app do Android com o aviso da janela ligado): a Helena com 2 meses, acordada
// há 45 min (faixa de 1h a 2h: "Janela de sono em 15 min"). ?acordada=MIN muda há quanto tempo acordou;
// ?bebe=menino, ?bebe=sem (sem menina ou menino), ?bebe=4m, ?bebe=7m (mamadeira e "Já come"), ?bebe=13m
// e ?bebe=semdata (só o contador) trocam o bebê. ?bebe=dormindo: a Helena dorme há 25 min.
// ?dias=N deixa só os sonos dos últimos N dias (com menos de 5, a faixa da idade e o contador do item 73);
// ?noite=H põe o começo da noite às H horas de hoje (para ver os casos perto da noite, item 60).
// "noite" (item 65): a Helena com a noite das 20h às 6h há 10 dias (antes disso, a regra antiga) e
// "Acompanhar o sono" desligado na família. Para ver as abas Bebê e Família, a tela de edição e Tendências.
if (CEN === 'noite') {
  T.babies[0].night = [{ from: ymd(NOW - 10 * DAY), start: 20, end: 6 }];
  T.family_settings[0].sleep_track = false;
}

if (CEN === 'janela' || CEN === 'app-janela') {
  const q = new URLSearchParams(location.search);
  if (q.get('acordada')) sessionStorage.setItem('teste-acordada', q.get('acordada'));
  if (q.get('bebe')) sessionStorage.setItem('teste-bebe', q.get('bebe'));
  const aw = +(sessionStorage.getItem('teste-acordada') || 45), bb = sessionStorage.getItem('teste-bebe') || '';
  const meses = { '4m': 4, '7m': 7, '13m': 13 }[bb] || 2, kid = T.babies[0];
  const d = new Date(NOW); d.setMonth(d.getMonth() - meses); d.setDate(d.getDate() - 3);
  kid.birth_date = bb === 'semdata' ? null : ymd(d.getTime());
  if (bb === 'menino') { kid.name = 'Theo'; kid.sex = 'M'; }
  if (bb === 'sem') { kid.name = 'Alex'; kid.sex = null; }
  if (bb === '7m') { kid.name = 'Theo'; kid.sex = 'M'; kid.feeding = 'bottle'; kid.bottle_milk = 'formula'; kid.eats_food = true; }
  rmWhere(e => at(e) >= NOW - 6 * 36e5 && (e.kind === 'sleep' || e.kind === 'wake'));
  add(NOW - aw * MIN - 70 * MIN, 'sleep');
  add(NOW - aw * MIN, 'wake'); if (bb === 'dormindo') add(NOW - Math.min(25, aw - 5) * MIN, 'sleep');
  for (const k of ['dias', 'noite']) if (q.get(k)) sessionStorage.setItem('teste-' + k, q.get(k));
  const dias = sessionStorage.getItem('teste-dias'), noite = sessionStorage.getItem('teste-noite');
  if (dias) rmWhere(e => at(e) < sod(NOW) - (+dias - 1) * DAY && (e.kind === 'sleep' || e.kind === 'wake'));
  if (noite) kid.night = [{ from: ymd(NOW - 30 * DAY), start: +noite, end: 6 }];
  T.profiles.find(p => p.id === U.me).sleep_alert = CEN === 'app-janela';
  // Item 163: ?manha=1 põe 21 dias com a soneca da manhã de 2h e as da tarde de 50 min; ?manha=noite, também a
  // última janela do dia mais longa (dorme às 20h).
  if (q.get('manha')) sessionStorage.setItem('teste-manha', q.get('manha'));
  const manha = sessionStorage.getItem('teste-manha');
  if (manha) {
    rmWhere(e => at(e) < NOW - 6 * 36e5 && (e.kind === 'sleep' || e.kind === 'wake'));
    const cama = manha === 'noite' ? 20 : 19, j = d => (d % 3 - 1) * 5;
    for (let d = 21; d >= 1; d--) {
      add(dia(d + 1, cama), 'sleep'); add(dia(d, 7), 'wake');
      for (const [h, m, dur] of [[8, 20, 120], [12, 10, 50], [14, 10, 50], [16, 30, 50]]) { add(dia(d, h, m), 'sleep'); add(dia(d, h, m + dur + (h < 12 ? j(d) : 0)), 'wake'); }
    }
  }
  // Prévia do i curto (item 101): ?nome=Bia troca o nome; ?propria=1 põe 14 dias de sonecas que dão 1h a 1h45.
  for (const k of ['nome', 'propria']) if (q.get(k)) sessionStorage.setItem('teste-' + k, q.get(k));
  if (sessionStorage.getItem('teste-nome')) { kid.name = sessionStorage.getItem('teste-nome'); kid.sex = 'F'; }
  if (sessionStorage.getItem('teste-propria')) {
    rmWhere(e => at(e) < NOW - 6 * 36e5 && (e.kind === 'sleep' || e.kind === 'wake'));
    for (let d = 14; d >= 1; d--) {
      add(dia(d + 1, 19), 'sleep'); add(dia(d, 6, 30), 'wake');
      add(dia(d, 7, 50), 'sleep'); add(dia(d, 9), 'wake'); add(dia(d, 10, 25), 'sleep'); add(dia(d, 11, 30), 'wake');
    }
  }
}

// "app-versao" (item 72): o app do Android com a 1.0.3 instalada e a 1.0.5 liberada na loja: o cartão
// "Versão nova do Soneca" na tela Hoje. ?instalada=1.0.5 (igual: não avisa), ?ios=1 (o app do iPhone),
// ?semtabela=1 (a tabela 026 ainda não existe: não avisa). window.abertos guarda o que o app abriu.
if (CEN === 'app-versao') {
  const P = new URLSearchParams(location.search), real = window.Capacitor, ios = P.get('ios') === '1';
  window.abertos = [];
  window.Capacitor = { ...real, isNativePlatform: () => true, getPlatform: () => ios ? 'ios' : 'android',
    registerPlugin: name => name === 'App' ? { getLaunchUrl: async () => ({}), addListener: () => ({ remove() {} }),
        getInfo: async () => ({ version: P.get('instalada') || '1.0.3', build: '9' }) }
      : new Proxy({}, { get: () => async () => ({}) }) };
  if (P.get('semtabela') !== '1') T.app_versions = [{ platform: 'android', latest: '1.0.5' }, { platform: 'ios', latest: '1.0.5' }];
}

// "onb-sem-familia": a conta que já tem nome e aceite dos Termos, mas nenhuma família (depois do bloco da conta nova).
if (CEN === 'onb-sem-familia') {
  T.profiles.push({ id: ME, display_name: 'Nova' });
  T.consents.push({ kind: 'terms', version: '1.9', family_id: null, created_at: '2026-10-13T12:00:00Z' });
}

// "onb-conta-nova" (item 86): conta que acabou de nascer (login por "Já tenho conta"): aceite dos Termos, sem perfil e sem família.
if (CEN === 'onb-conta-nova') {
  T.consents.push({ kind: 'terms', version: '1.9', family_id: null, created_at: '2026-10-13T12:00:00Z' });
}

// "aviso83" (item 83, 19/11): família sem remédio nem tarefa, com o bebê criado há ?horas= horas (padrão 4) —
// ?horas=26 é o dia 1, ?horas=80 o dia 3. ?tem=remedio ou ?tem=tarefa deixa a família com um dos dois;
// ?entrou=H põe a entrada desta pessoa na família há H horas.
if (CEN === 'aviso83') {
  const P = new URLSearchParams(location.search), h = +(P.get('horas') || 4), tem = P.get('tem');
  const quando = hh => new Date(NOW - hh * 36e5).toISOString();
  T.babies[0].created_at = quando(h);
  T.family_members.forEach(m => { m.joined_at = quando(h); });
  if (P.get('entrou')) T.family_members.find(m => m.user_id === ME).joined_at = quando(+P.get('entrou'));
  window.testeBvDesde = NOW + 1e9;   // sem cartões de boas-vindas
  T.medicines.length = 0; T.routines = T.routines || []; T.routines.length = 0;
  const fam = T.babies[0].family_id, baby = T.babies[0].id;
  if (tem === 'remedio') T.medicines.push({ id: 'm-9', family_id: fam, baby_id: baby, name: 'Vitamina D', amount: '2 gotas', schedule: 'fixed', times: ['08:00:00'], every_hours: null, start_date: ymd(NOW - DAY), days: null, stopped_at: null, created_by: U.me, created_at: quando(2) });
  if (tem === 'tarefa') T.routines.push({ id: 'r-9', family_id: fam, baby_id: baby, kind: 'sunbath', name: null, schedule: 'fixed', times: ['09:00:00'], per_day: null, items: null, stopped_at: null, created_by: U.me, created_at: quando(2) });
}

// "noite82" (item 82, 22/11): o cartão da rotina da noite. O relógio vai para ?hora=HH:MM (padrão 17:10, uma
// hora antes da noite das 18h); ?inicio=H muda o começo da noite do bebê (16 a 23); ?semnome=1 tira o nome do
// bebê; ?banho=1 deixa a tarefa Banho às 17:00 na rotina da família; ?feitos=1 já traz os 4 passos anotados
// (item 123: o cartão não aparece); ?passos=1 põe Banho e Massagem na rotina da noite (item 122); ?acordado=1 garante o bebê acordado. Sem cartões
// de boas-vindas.
if (CEN === 'noite82') {
  const P = new URLSearchParams(location.search);
  for (const k of ['hora', 'inicio', 'semnome', 'banho', 'feitos', 'passos']) if (P.get(k) != null) sessionStorage.setItem('teste-n82-' + k, P.get(k));
  const g = k => sessionStorage.getItem('teste-n82-' + k);
  const [H, M] = (g('hora') || '17:10').split(':').map(Number), off = sod(NOW) + H * 36e5 + M * MIN - NOW, RD = Date;
  window.Date = class extends RD { constructor(...a) { a.length ? super(...a) : super(RD.now() + off); } static now() { return RD.now() + off; } };
  window.testeBvDesde = NOW + 1e9;
  const kid = T.babies[0];
  if (g('inicio')) kid.night = [{ from: ymd(NOW - 30 * DAY), start: +g('inicio'), end: 6 }];
  if (g('semnome')) { kid.name = ''; kid.sex = null; }
  if (g('feitos')) {
    const t = Math.min(NOW, Date.now()) - 5 * MIN;   // o add descarta o que passa do relógio de verdade
    add(t, 'bath', { note: 'Rotina da noite' });
    for (const note of ['Levar o bebê para um ambiente com menos estímulos', 'Diminuir as luzes', 'Fazer menos barulho']) add(t, 'care', { note });
  }
  T.routines = T.routines || [];
  if (new URLSearchParams(location.search).get('acordado')) add(Math.min(NOW, Date.now()) - 5 * MIN, 'wake');
  if (g('banho')) T.routines.push({ id: 'r-b', family_id: kid.family_id, baby_id: kid.id, kind: 'bath', name: null, schedule: 'fixed', times: ['17:00:00'], per_day: null, items: null, stopped_at: null, created_by: U.me, created_at: '2026-09-01T00:00:00Z' });
  if (g('passos')) for (const [id, kind] of [['r-n1', 'bath'], ['r-n2', 'massage']]) T.routines.push({ id, family_id: kid.family_id, baby_id: kid.id, kind, name: null, schedule: 'need', times: null, per_day: null, items: null, night: true, stopped_at: null, created_by: U.me, created_at: '2026-09-01T00:00:00Z' });
}

// "janela-noite" (item 95): a Helena com 4 meses, noite das 19h às 7h e 7 dias em que a janela dela dá
// 1h15 a 2h45, com sonecas de 40 min. ?acordou=HHMM: o último "Acordou" de hoje (1540 ou 1300). ?dormiu=HHMM: a
// soneca de hoje em andamento; &fim=HHMM encerra essa soneca; &meses=13 muda a idade. A hora de "agora" vem do relógio fixado pelo script das capturas.
if (CEN === 'janela-noite') {
  const q = new URLSearchParams(location.search), kid = T.babies[0];
  for (const k of ['acordou', 'dormiu', 'fim']) { if (q.get(k)) sessionStorage.setItem('teste-' + k, q.get(k)); else if (q.get('cenario')) sessionStorage.removeItem('teste-' + k); }
  const hm = (d, v) => dia(d, Math.floor(v / 100), v % 100);
  const sono = (a, z) => { add(a, 'sleep'); add(z, 'wake'); };
  const d = new Date(NOW); d.setMonth(d.getMonth() - (+q.get('meses') || 4)); d.setDate(d.getDate() - 3);
  kid.birth_date = ymd(d.getTime());
  kid.night = [{ from: ymd(NOW - 30 * DAY), start: 19, end: 7 }];
  rmWhere(e => e.kind === 'sleep' || e.kind === 'wake');
  for (let k = 13; k >= 1; k--) { sono(hm(k + 1, 1930), hm(k, 700)); sono(hm(k, 810), hm(k, 850)); sono(hm(k, 1050), hm(k, 1130)); sono(hm(k, 1425), hm(k, 1505)); }
  sono(hm(1, 1930), hm(0, 700)); sono(hm(0, 810), hm(0, 850)); sono(hm(0, 1050), hm(0, 1130));
  const acordou = +(sessionStorage.getItem('teste-acordou') || 1540), dormiu = +(sessionStorage.getItem('teste-dormiu') || 0);
  sono(hm(0, acordou) - 40 * MIN, hm(0, acordou));
  const fim = +(sessionStorage.getItem('teste-fim') || 0);
  if (dormiu) add(hm(0, dormiu), 'sleep');
  if (dormiu && fim) add(hm(0, fim), 'wake');
  entries.sort((a, b) => at(a) - at(b));
  T.medicines.length = 0;
  window.testeBvDesde = NOW + 1e9;   // sem cartões de boas-vindas
  window.testeNovDesde = 1;          // sem o aviso "Novidade" da janela
}

// ?data=2026-12-24 finge a data só para o gorro de dezembro (item 107); o resto segue no relógio de verdade.
// Fica guardada na aba, como o cenário. ?data= (vazio) volta ao normal. Este arquivo não entra no app.
const DATA = new URLSearchParams(location.search).get('data');
if (DATA !== null) sessionStorage.setItem('teste-data', DATA);
if (sessionStorage.getItem('teste-data')) window.testeHoje = Date.parse(sessionStorage.getItem('teste-data') + 'T12:00:00');
// "ninar" (item 121): a Helena acordada desde 13:50, com ninadas antes de algumas sonecas (relógio às 14:05
// de 29/11).
if (CEN === 'ninar') {
  rmWhere(e => at(e) > dia(0, 13, 45));
  rmWhere(e => (e.kind === 'sleep' || e.kind === 'wake') && at(e) >= dia(0, 12, 30));
  add(dia(0, 12, 40), 'sleep'); add(dia(0, 13, 50), 'wake');
  for (let d = 0; d <= 6; d++) {
    const s = entries.filter(e => e.kind === 'sleep' && at(e) >= dia(d, 6) && at(e) < dia(d - 1, 0)).sort((a, b) => at(a) - at(b));
    s.forEach((e, i) => { const m = [25, 18, 32, 15, 22][(i + d) % 5]; if (i % 2 === 0) add(at(e) - m * MIN, 'ninar', { duration_min: m, author_id: ME }); });
  }
  entries.sort((a, b) => at(a) - at(b));
}

// "mamadas-peito", "mamadas-mamadeira", "mamadas-dois" (item 59): 90 dias só de mamadas, para a guia Mamadas
// de Tendências. Peito: lado e minutos (algumas sem minutos). Mamadeira: fórmula, ml (algumas sem ml) e sem
// `milk` nas antigas. Dois: peito e mamadeira, bebê com "Leite + Fórmula", mamadeiras de leite materno, de
// fórmula e antigas sem tipo. Mamadas de madrugada com intervalos de 2 a 5 h.
if (CEN.startsWith('mamadas-')) {
  const perfil = CEN.slice(8);
  rmWhere(e => e.kind === 'feed');
  Object.assign(T.babies[0], { feeding: { peito: 'breast', mamadeira: 'bottle', dois: 'both' }[perfil], bottle_milk: { peito: null, mamadeira: 'formula', dois: 'both' }[perfil] });
  for (let d = 90; d >= 1; d--) {
    const horas = [[0, 20], [3, 10], [6, 30], [9, 15], [12, 0], [14, 40], [17, 20], [20, 10], [22, 30]].filter((_, i) => rnd() < .82 || i === 0);
    horas.forEach(([hh, mm], i) => {
      const t = dia(d, hh, mm + Math.round((rnd() - .5) * 30));
      const garrafa = perfil === 'mamadeira' || (perfil === 'dois' && (i % 3 === 1 || rnd() < .15));
      if (garrafa) {
        const x = { src: 'bottle', ml: rnd() < .12 ? null : pick([90, 110, 120, 140, 150]) };
        if (perfil === 'dois' && d < 60) x.milk = rnd() < .5 ? 'breast_milk' : 'formula';
        if (perfil === 'mamadeira' && d < 30) x.milk = 'formula';
        add(t, 'feed', x);
      } else {
        const side = pick(['left', 'right', 'left', 'right', 'both']), sem = rnd() < .1;
        add(t, 'feed', { src: 'breast', side, left_min: !sem && side !== 'right' ? 8 + Math.floor(rnd() * 10) : null, right_min: !sem && side !== 'left' ? 6 + Math.floor(rnd() * 10) : null });
      }
    });
  }
  entries.sort((a, b) => at(a) - at(b));
}

// "meu-bebe" e "meu-bebe-vazio" (item 89, prévia da aba Meu bebê): a Helena com 3 meses, 7 momentos e medidas com a cabeça; e o mesmo bebê com 12 dias, sem nada anotado.
if (CEN === 'meu-bebe' || CEN === 'meu-bebe-vazio') {
  const vazio = CEN === 'meu-bebe-vazio';
  const m = (d, title, note = null) => ({ id: 'mb' + d, family_id: F, baby_id: B, happened_on: ymd(NOW - d * DAY), title, note, kind: 'primeira_vez', created_at: new Date(NOW - d * DAY).toISOString() });
  if (vazio) { T.babies[0].birth_date = ymd(NOW - 12 * DAY); T.weights = []; T.milestones = []; }
  else {
    T.weights.forEach((w, i) => { w.head_cm = [34.5, 36, 38, 39.8, 41.2][i]; });
    T.milestones = [m(88, 'Primeiro banho'), m(80, 'Fixou o olhar'), m(60, 'Primeiro sorriso'), m(45, 'Conheceu os avós'),
      m(30, 'Primeira saída de casa'), m(21, 'Firmou o pescoço'), m(9, 'Primeira gargalhada')].map(x => ({ ...x }));
  }
}

// "meu-bebe-v02" (item 89, prévia v02): a Helena com 50 dias, peso, comprimento e cabeça anotados e dois momentos.
// "meu-bebe-v02-7m": a mesma com 7 meses e o marco "Sentou sem apoio" registrado, para ver o marco na faixa.
if (CEN === 'meu-bebe-v02' || CEN === 'meu-bebe-v02-7m') {
  const dias = CEN === 'meu-bebe-v02' ? 50 : 215, nasc = NOW - dias * DAY;
  T.babies[0].birth_date = ymd(nasc);
  const pts = CEN === 'meu-bebe-v02' ? [[0, 3250, 49, 34.5], [14, 3600, 51, 36], [33, 4450, 54, 38], [49, 5000, 56.5, 39.2]]
    : [[0, 3250, 49, 34.5], [33, 4450, 54, 38], [62, 5400, 57.5, 39.8], [90, 6150, 60, 41.2], [150, 7300, 65, 43.2], [210, 8000, 68, 44.6]];
  T.weights = pts.map(([dd, g, cm, h], i) => ({ id: 'w' + i, family_id: F, baby_id: B, measured_on: ymd(nasc + dd * DAY), grams: g, cm, head_cm: h, note: null }));
  const m = (d, title) => ({ id: 'mb' + d, family_id: F, baby_id: B, happened_on: ymd(NOW - d * DAY), title, note: null, kind: 'primeira_vez', key: title, created_at: new Date(NOW - d * DAY).toISOString() });
  T.milestones = CEN === 'meu-bebe-v02' ? [m(40, 'Primeiro banho'), m(9, 'Primeiro sorriso')]
    : [m(200, 'Primeiro sorriso'), m(120, 'Rolou'), m(5, 'Sentou sem apoio')];
}
// "meu-bebe-v03-3m": a Helena com 3 meses, para ver as linhas de marcos de 2 a 4 meses.
if (CEN === 'meu-bebe-v03-3m') {
  const nasc = NOW - 92 * DAY; T.babies[0].birth_date = ymd(nasc);
  T.weights = [[0, 3250, 49, 34.5], [33, 4450, 54, 38], [62, 5400, 57.5, 39.8], [90, 6150, 60, 41.2]].map(([dd, g, cm, h], i) => ({ id: 'w' + i, family_id: F, baby_id: B, measured_on: ymd(nasc + dd * DAY), grams: g, cm, head_cm: h, note: null }));
  T.milestones = [['Primeiro sorriso', 40], ['Primeiro banho', 85]].map(([title, d]) => ({ id: 'mb' + d, family_id: F, baby_id: B, happened_on: ymd(NOW - d * DAY), title, note: null, kind: 'primeira_vez', key: title, created_at: new Date(NOW - d * DAY).toISOString() }));
}

// "tendencias-tarefas" (item 59): duas tarefas de 1 vez por dia e uma de 3. A massagem foi programada há
// 7 semanas, para os dias sem a tarefa aparecerem nas 12 semanas.
if (CEN === 'tendencias-tarefas') {
  const fam = T.babies[0].family_id, baby = T.babies[0].id;
  T.entries.splice(0, T.entries.length, ...T.entries.filter(e => !['tummy', 'sunbath', 'massage'].includes(e.kind)));
  const task = (id, kind, x, dias) => ({ id, family_id: fam, baby_id: baby, kind, name: null, schedule: 'fixed', times: null, per_day: null, items: null, stopped_at: null, created_by: U.me, created_at: new Date(sod(NOW) - dias * DAY + 6e4).toISOString(), ...x });
  T.routines = [task('r-s', 'sunbath', { times: ['09:00:00'] }, 90), task('r-t', 'tummy', { schedule: 'count', per_day: 3 }, 90), task('r-m', 'massage', { times: ['19:00:00'] }, 50)];
  const mark = (d, h, kind) => T.entries.push({ id: id(), family_id: fam, baby_id: baby, kind, at: new Date(sod(NOW) - d * DAY + h * 36e5).toISOString(), author_id: U.me });
  seed = 11;
  for (let d = 90; d >= 1; d--) {
    if (rnd() < (d > 45 ? .6 : .85)) mark(d, 9, 'sunbath');
    const vezes = pick(d > 45 ? [0, 1, 1, 2, 3] : [0, 1, 2, 3, 3, 3]);
    for (let i = 0; i < vezes; i++) mark(d, 10 + 3 * i, 'tummy');
    if (d <= 50 && rnd() < .7) mark(d, 19, 'massage');
  }
}

// "despertar-111" (item 111): três sonecas por dia e, ontem, uma de 13h00 às 13h30, 8 minutos
// acordada e outra das 13h38 às 14h30.
if (CEN === 'despertar-111') {
  rmWhere(e => e.kind === 'sleep' || e.kind === 'wake');
  const sono = (a, z) => { add(a, 'sleep'); add(z, 'wake'); };
  for (let d = 40; d >= 0; d--) {
    sono(dia(d + 1, 20), dia(d, 6, 30));
    if (d === 1) { sono(dia(1, 13), dia(1, 13, 30)); sono(dia(1, 13, 38), dia(1, 14, 30)); continue; }
    const j = ((d * 7) % 5 - 2) * 5;
    sono(dia(d, 9, j), dia(d, 10, 20 + j)); sono(dia(d, 12, 40 + j), dia(d, 14, 10 - j)); sono(dia(d, 16, j), dia(d, 17, j));
  }
  window.testeRegistros = entries;
}

// "retro-150" (prévia do item 150): a Helena faz 3 meses hoje, com momentos e "fotos" desenhadas (dados inventados).
if (CEN === 'retro-150') {
  window.testeRetro = true;   // o app deixa a animação parada e à mão em window.__retro
  // &meses=1|3|6|12 muda a idade; &longo=1 traz textos compridos e um momento com 2 fotos; &vazio=1, nada anotado.
  const P = new URLSearchParams(location.search), meses = +P.get('meses') || 3;
  const n3 = new Date(NOW); n3.setMonth(n3.getMonth() - meses);
  const nasc = sod(n3.getTime()), dias = Math.round((sod(NOW) - nasc) / DAY), d = k => nasc + k * DAY;
  T.babies[0].birth_date = ymd(nasc);
  for (const u of Object.values(U)) localStorage.setItem('cad-nov60-' + u, '1'); // sem o aviso da janela de sono por cima
  const cena = (bg, fg, corpo) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400"><rect width="400" height="400" fill="${bg}"/><g fill="none" stroke="${fg}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">${corpo}</g></svg>`;
  const rosto = '<circle cx="200" cy="200" r="96"/><path d="M160 185q12-12 24 0M216 185q12-12 24 0M165 235q35 32 70 0M190 104q4-34 34-26"/>';
  const FOTOS = {
    nascimento: cena('#F5CDB0', '#76401E', '<circle cx="200" cy="165" r="62"/><path d="M176 160q8-8 16 0M208 160q8-8 16 0M188 192q12 8 24 0M128 250q72-50 144 0l-30 80q-42 26-84 0z M150 262l100 44"/>'),
    banho: cena('#9CC8F0', '#1F4E80', '<path d="M80 220h240q0 90-70 90H150q-70 0-70-90zM120 220v-90q0-30 30-30t30 30"/><circle cx="225" cy="160" r="20"/><circle cx="270" cy="125" r="13"/>'),
    sorriso: cena('#9ED9B8', '#1F5A3B', rosto),
    passeio: cena('#F2D49A', '#68521E', '<path d="M110 220h170q0 60-85 60t-85-60zM195 220V130q85 6 85 90M110 220 90 150H65"/><circle cx="145" cy="312" r="20"/><circle cx="245" cy="312" r="20"/><circle cx="315" cy="90" r="30"/>'),
  };
  window.__blobs ||= {}; T.milestone_photos = []; T.milestones = [];
  const marco = (id, k, title, note, foto, extra = {}) => {
    T.milestones.push({ id, family_id: F, baby_id: B, happened_on: ymd(d(k)), title, note, kind: 'primeira_vez', created_at: new Date(d(k)).toISOString(), ...extra });
    if (foto) { const path = `r150/${id}.jpg`; window.__blobs[path] = new Blob([FOTOS[foto]], { type: 'image/svg+xml' }); T.milestone_photos.push({ id: 'p' + id, family_id: F, milestone_id: id, path, position: 0 }); }
  };
  marco('r0', 0, 'Nascimento', null, 'nascimento', { key: 'nascimento' });
  marco('r1', 7, 'Primeiro banho', 'Chorou antes, amou depois.', 'banho');
  marco('r2', 40, 'Primeiro sorriso', 'Foi para o pai, na troca de fralda.', 'sorriso');
  marco('r3', 49, 'Conheceu os avós', null, null);
  marco('r4', 72, 'Primeira saída de casa', 'Dormiu o passeio inteiro.', 'passeio');
  T.family_members.find(m => m.user_id === U.v).joined_at = new Date(d(14)).toISOString();
  T.weights = [[0, 3250, 49], [30, 4450, 54], [61, 5400, 57.5], [dias - 3, 6150, 60]].map(([k, g, cm], i) => ({ id: 'w' + i, family_id: F, baby_id: B, measured_on: ymd(d(k)), grams: g, cm, note: null }));
  rmWhere(e => at(e) < nasc);
  for (let k = 3; k < dias - 40; k++) { if (k % 3 === 0) add(d(k) + 15 * 36e5, 'tummy', { duration_min: 5 }); if (k % 2) add(d(k) + 19 * 36e5, 'bath'); if (k % 5 === 0) add(d(k) + 9 * 36e5, 'sunbath', { duration_min: 10 }); }
  // O primeiro alerta marrom (dia 24), um cocolossal (dia 33) e a noite mais longa (dia 58, 6h20).
  add(d(24) + 15 * 36e5 + 7 * MIN, 'diaper', { pee: true, poo: true, poo_size: 'grande', poo_alert: true });
  add(d(33) + 11 * 36e5, 'diaper', { pee: true, poo: true, poo_size: 'gigante' });
  const ini = d(58) + 23 * 36e5, fim = ini + 380 * MIN;
  rmWhere(e => (e.kind === 'sleep' || e.kind === 'wake') && at(e) >= ini - 4 * 36e5 && at(e) <= fim + 36e5);
  add(ini, 'sleep'); add(fim, 'wake');
  // Momentos e pesos depois dos 3 primeiros meses (com &meses=6 ou 12); com 1 mês, sai o que ainda não aconteceu.
  for (let m = 3; m < meses; m++) {
    marco('x' + m, m * 30 + 12, ['Rolou sozinha', 'Primeira fruta', 'Sentou sem apoio'][m % 3], m % 2 ? 'Ninguém esperava.' : null, m % 2 ? null : 'passeio');
    T.weights.push({ id: 'wx' + m, family_id: F, baby_id: B, measured_on: ymd(d(m * 30 + 2)), grams: 6000 + m * 300, cm: 60 + m * 1.5, note: null });
  }
  if (meses < 3) { T.milestones = T.milestones.filter(m => m.happened_on <= ymd(NOW)); T.weights = T.weights.filter(w => w.measured_on <= ymd(NOW)); }
  if (P.get('longo')) {
    T.babies[0].name = 'Maria Antonieta';
    marco('r5', 20, 'A primeira vez que dormiu a tarde inteira no colo da bisavó Aparecida', 'Ninguém quis acordar, então a família jantou sussurrando e a bisavó ficou duas horas sem se mexer.', 'sorriso');
    window.__blobs['r150/r5b.svg'] = new Blob([FOTOS.banho], { type: 'image/svg+xml' });
    T.milestone_photos.push({ id: 'pr5b', family_id: F, milestone_id: 'r5', path: 'r150/r5b.svg', position: 1 });
  }
  entries.sort((a, b) => at(a) - at(b));
  if (P.get('vazio')) { entries.length = 0; T.milestones = []; T.milestone_photos = []; T.weights = []; T.family_members = T.family_members.filter(m => m.user_id === U.me); }
  // Como o banco de verdade, a primeira página diz quantos registros há (o app busca de 1000 em 1000).
  const thenPag = Q.prototype.then;
  Q.prototype.then = function (ok, ko) {
    return thenPag.call(this, this.t === 'entries' && this.op === 'select' ? r => ok({ ...r, count: entries.length }) : ok, ko);
  };
}

// O convite da retrospectiva (item 150) só aparece no cenário retro-150; nos outros conta como já visto.
if (CEN !== 'retro-150') localStorage.setItem('cad-retro150-' + B, '99');

// O popup do criador (item 105) só aparece com ?opiniao=1; nos outros testes conta como já visto.
if (new URLSearchParams(location.search).get('opiniao')) localStorage.removeItem('cad-opiniao105-' + ME);
else localStorage.setItem('cad-opiniao105-' + ME, '{"n":2}');

// A Semana do bebê (item 156) só aparece com ?semana=1.
if (new URLSearchParams(location.search).get('semana')) localStorage.removeItem('cad-semana156-' + B);

// "antes" (e "app-antes", o app do Android com o aviso ligado): a Helena com 4 meses, noite das 19h às 7h e 30 dias
// inventados em que a janela antes da noite é bem maior que as do dia. ?bebe=sem (sem menina ou menino) ou
// ?bebe=nao (sem o padrão). O script das capturas fixa a hora. ?visto=1: o celular já viu a janela do dia.
if (CEN === 'antes' || CEN === 'app-antes') {
  const q = new URLSearchParams(location.search), kid = T.babies[0];
  const bb = q.get('bebe') || '';
  if (bb === 'sem') { kid.name = 'Alex'; kid.sex = null; }
  const d = new Date(NOW); d.setMonth(d.getMonth() - 4); d.setDate(d.getDate() - 3);
  kid.birth_date = ymd(d.getTime());
  kid.night = [{ from: ymd(NOW - 60 * DAY), start: 19, end: 7 }];
  rmWhere(e => e.kind === 'sleep' || e.kind === 'wake');
  const hm = (k, v, j = 0) => dia(k, Math.floor(v / 100), v % 100) + j * MIN;
  for (let k = 30; k >= 0; k--) {
    const j = ((k * 7) % 5 - 2) * 3;
    add(hm(k, 630, j), 'wake');
    for (const [a, z] of [[800, 900], [1030, 1130], [1300, 1400], [1530, 1615]]) { add(hm(k, a, j), 'sleep'); add(hm(k, z, ((k * 3) % 5 - 2) * 3 + j), 'wake'); }
    if (k) add(hm(k, bb === 'nao' ? 1750 : 1845, ((k * 11) % 5 - 2) * 5), 'sleep');
  }
  entries.sort((a, b) => at(a) - at(b));
  T.medicines.length = 0;
  window.testeBvDesde = NOW + 1e9; window.testeNovDesde = 1;
  for (const u of Object.values(U)) localStorage.setItem('cad-nov60-' + u, '1');
  T.profiles.find(p => p.id === U.me).sleep_alert = CEN === 'app-antes';
}

// Assinatura (item 169): &assinatura=gratis|basico|assinante|cancelada|membro|pioneira|antes, com qualquer cenário. Responde
// como o supabase/048; sem o parâmetro, o banco não responde e nada de assinatura aparece (como hoje).
// Família criada há 7 dias (gratis), há 36 (basico, assinante, cancelada, membro) ou em julho (pioneira; antes = o corte está
// gravado mas não chegou). "membro": quem abre é o Pedro e quem assinou foi a Carol. A que o teste criar agora
// vale pela data dela.
{
  const q = new URLSearchParams(location.search).get('assinatura');
  if (q) sessionStorage.setItem('teste-assinatura', q);
  const A = sessionStorage.getItem('teste-assinatura');
  if (A) {
  if (A === 'membro') { ME = U.p; T.consents = T.consents.filter(c => c.kind === 'terms'); }
  const pion = A === 'pioneira' || A === 'antes';
  if (!pion && T.families[0]) T.families[0].created_at = new Date(NOW - (A === 'gratis' ? 7 : 36) * DAY).toISOString();
  const ate = () => new Date(new Date(NOW).setFullYear(new Date(NOW).getFullYear() + 1)).toISOString();
  T.assinaturas = A === 'assinante' || A === 'cancelada' || A === 'membro' ? [{ family_id: F, loja: 'apple', plano: 'anual', situacao: A === 'cancelada' ? 'cancelada' : 'ativa', quem_assinou: U.me, valida_ate: ate() }] : [];
  window.testeAssinar = (family_id, plano) => T.assinaturas.push({ family_id, loja: 'apple', plano, situacao: 'ativa', quem_assinou: ME, valida_ate: ate() });
  RPC.acesso_da_familia = ({ p_family }) => {
    const f = T.families.find(x => x.id === p_family), fim = Date.parse(f?.created_at || new Date(NOW)) + 30 * DAY, a = T.assinaturas.find(x => x.family_id === p_family);
    const r = (acesso_completo, motivo, termina_em) => [{ acesso_completo, motivo, termina_em, corte_chegou: A !== 'antes' }];
    if (pion) return r(true, 'pioneira', null);
    if (a) return r(true, 'assinante', a.valida_ate);
    return r(true, Date.now() < fim ? 'periodo_gratis' : 'sem_assinatura', new Date(fim).toISOString());
  };
  }
}

// "berco" (item 146, rascunho): a Helena dorme agora desde 13:10; ?no=antes|berco|colo (o sono de agora),
// ?marcado=todo|pouco|nada (quantos dos dias anteriores têm lugar anotado). Ninadas antes de parte dos sonos.
if (CEN === 'berco') {
  const P = new URLSearchParams(location.search), no = P.get('no') || sessionStorage.getItem('teste-no') || 'antes', marcado = P.get('marcado') || 'todo';
  rmWhere(e => (e.kind === 'sleep' || e.kind === 'wake') && at(e) >= dia(0, 12, 0));
  rmWhere(e => at(e) > NOW);
  add(dia(0, 13, 10), 'sleep');
  const sl = entries.filter(e => e.kind === 'sleep' && at(e) < dia(0, 13, 0)).sort((a, b) => at(a) - at(b));
  const dias = marcado === 'todo' ? 40 : marcado === 'pouco' ? 2 : -1;
  sl.forEach((e, i) => {
    const d = Math.round((sod(NOW) - sod(at(e))) / DAY), w = entries.filter(x => x.kind === 'wake' && at(x) > at(e)).sort((a, b) => at(a) - at(b))[0];
    if (i % 2 === 0) add(at(e) - [25, 18, 32, 15, 22][i % 5] * MIN, 'ninar', { duration_min: [25, 18, 32, 15, 22][i % 5], author_id: ME });
    if (d > dias || !w || i % 7 === 3) return;   // um ou outro sono sem lugar
    const lap = [10, 20, 35, 15, 45][i % 5], len = (at(w) - at(e)) / MIN;
    e.places = len > lap + 10 ? [{ t: at(e) + lap * MIN, p: 'berco' }] : [{ t: at(e), p: 'colo' }];
    e.lap_min = Math.round(Math.min(lap, len));
  });
  const cur = entries.find(e => e.kind === 'sleep' && at(e) === dia(0, 13, 10));
  if (no === 'berco') cur.places = [{ t: dia(0, 13, 35), p: 'berco' }];
  if (no === 'colo') cur.places = [{ t: dia(0, 13, 35), p: 'berco' }, { t: dia(0, 14, 5), p: 'colo' }];
  const hoje = entries.filter(e => e.kind === 'sleep' && at(e) >= dia(0) && at(e) < dia(0, 13, 0)).sort((x, y) => at(y) - at(x));
  const fim = e => entries.filter(x => x.kind === 'wake' && at(x) > at(e)).sort((x, y) => at(x) - at(y))[0];
  const min = e => Math.round((at(fim(e)) - at(e)) / MIN);
  if (P.get('lista')) {   // do mais novo ao mais antigo: antigo, todo colo, todo berço, com trocas
    const [a1, a2, a3, a4] = hoje;
    a1.places = undefined; a1.lap_min = 15;
    a2.places = [{ t: at(a2), p: 'colo' }]; a2.lap_min = min(a2);
    a3.places = [{ t: at(a3), p: 'berco' }]; a3.lap_min = null;
    a4.places = [{ t: at(a4) + 20 * MIN, p: 'berco' }, { t: at(a4) + 50 * MIN, p: 'colo' }]; a4.lap_min = 20 + min(a4) - 50;
  }
  if (P.get('antigo')) { hoje[0].places = undefined; hoje[0].lap_min = 15; }
  if (P.get('ninar') === '0') rmWhere(e => e.kind === 'ninar');
  for (const e of entries) if (e.kind === 'sleep' && !e.places) e.places = null;   // a coluna do supabase/051
  entries.sort((a, b) => at(a) - at(b));
}

// Perfil (prévia de 27/12): &eu=Nome troca o nome de quem abre (para testar nome comprido); &kin=avoa&lado=mae escolhe o
// "Você é" (mae, pai, avoa, avo, tia, tio, prima, primo, baba, outro) e o lado (mae, pai); &familias=2 põe uma segunda família.
{
  const Q = new URLSearchParams(location.search), me = T.profiles.find(p => p.id === ME);
  if (Q.get('eu')) me.display_name = Q.get('eu');
  if (Q.get('kin')) { me.caregiver = Q.get('kin'); me.family_side = Q.get('lado') || null; }
  if (Q.get('familias') === '2') {
    T.families.push({ id: 'f-2', name: 'Família da Vó Lúcia', creator_id: U.v, created_at: '2026-08-01T00:00:00Z' });
    T.family_members.push({ family_id: 'f-2', user_id: ME, joined_at: '2026-08-02T00:00:00Z' }, { family_id: 'f-2', user_id: U.v, joined_at: '2026-08-01T00:00:00Z' });
  }
}

// Item 237: depois de recarregar, as dúvidas continuam como foram gravadas.
if (sessionStorage.getItem('teste-duvidas')) T.questions = JSON.parse(sessionStorage.getItem('teste-duvidas'));
