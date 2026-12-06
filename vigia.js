// Vigia externo: roda no GitHub Actions (fora da VPS de producao) e avisa por e-mail se o app parar de responder.
// Envia direto pelo SMTP (o servico de e-mail do sistema estaria fora do ar junto com o servidor).
//   node vigia.js            confere e avisa so quando cai ou volta
//   node vigia.js --testar   manda um e-mail de teste
// Variaveis: EMAIL_HOST, EMAIL_PORT, EMAIL_SECURE, EMAIL_USER, EMAIL_PASSWORD, MONITOR_EMAIL, VIGIA_ESTADO (opcional).
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const { avaliar, montarMensagem } = require('./monitor');

const SITE = 'https://app.mxpack.com.br';
const ALVOS = [
  { id: 'app web', url: `${SITE}/` },
  { id: 'servico de e-mail', url: `${SITE}/email/api/captcha/config` }
];
const ESTADO = process.env.VIGIA_ESTADO || path.join(__dirname, 'estado.json');

async function conferir({ id, url }) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
    return { id: `VPS de producao: ${id}`, ok: r.status < 500, detalhe: `HTTP ${r.status}` };
  } catch (e) {
    return { id: `VPS de producao: ${id}`, ok: false, detalhe: 'sem resposta' };
  }
}

function enviar(assunto, texto) {
  const destino = process.env.MONITOR_EMAIL;
  if (!destino) throw new Error('sem MONITOR_EMAIL');
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: process.env.EMAIL_SECURE === 'true',
    auth: { user: String(process.env.EMAIL_USER || '').trim(), pass: String(process.env.EMAIL_PASSWORD || '').replace(/\s+/g, '') }
  }).sendMail({ from: process.env.EMAIL_USER, to: destino, subject: assunto, text: texto });
}

(async () => {
  if (process.argv.includes('--testar')) {
    await enviar('MXPack: vigia externo ativado', 'Teste: o vigia externo (GitHub Actions) passou a vigiar o app a cada 5 minutos.');
    console.log('e-mail de teste enviado');
    return;
  }
  let anterior = {};
  try { anterior = JSON.parse(fs.readFileSync(ESTADO, 'utf8')); } catch (_) { /* primeira execucao */ }
  const resultados = await Promise.all(ALVOS.map(conferir));
  resultados.forEach((r) => console.log(`${r.ok ? 'ok' : 'FALHA'} ${r.id} ${r.detalhe}`));
  const { estado, problemas, recuperados } = avaliar(anterior, resultados);
  if (problemas.length || recuperados.length) {
    const m = montarMensagem({ problemas, recuperados });
    console.log(m.assunto);
    // Se o envio falhar, o estado anterior fica e o aviso e tentado de novo.
    await enviar(m.assunto, m.texto);
  }
  fs.writeFileSync(ESTADO, JSON.stringify(estado));
})().catch((e) => { console.error('vigia:', e.message); process.exit(1); });
