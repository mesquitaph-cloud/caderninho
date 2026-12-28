// Monta a pasta www/ com os arquivos do site, para o Capacitor pôr dentro do app.
// O site continua sem build: a Vercel publica a raiz como está. Rodar com `npm run www`.
import { cpSync, rmSync, mkdirSync } from 'node:fs';

const FILES = ['index.html', 'styles.css', 'manifest.webmanifest',
  'app.js', 'config.js', 'util.js', 'clock.js', 'week.js', 'noites.js', 'growth.js', 'who.js', 'report.js', 'pediatra.js', 'legal.js', 'tendencias.js', 'janela.js', 'lembrete.js', 'carga.js', 'deslize.js', 'tarefas.js', 'noite.js', 'novidades.js', 'aviso83.js', 'convite35.js', 'opiniao.js', 'onboarding.js', 'login.js', 'eventos.js', 'sono-bloqueio.js', 'meubebe.js', 'vacinas.js', 'retro.js', 'retro-video.js', 'mp4.js', 'crop.js', 'semana.js', 'assinatura.js', 'compra.js', 'estrelas.js', 'toque.js'];
const DIRS = ['icons', 'fonts', 'vendor', 'termos', 'privacidade'];

rmSync('www', { recursive: true, force: true });
mkdirSync('www');
for (const f of FILES) cpSync(f, 'www/' + f);
for (const d of DIRS) cpSync(d, 'www/' + d, { recursive: true });
console.log('www/ pronta:', FILES.length, 'arquivos e', DIRS.length, 'pastas.');
