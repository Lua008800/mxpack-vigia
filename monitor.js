// Regras do monitoramento (sem rede, sem relogio proprio): decide quando avisar e quando avisar que voltou.
// O estado guarda, por verificacao: falhas seguidas e se ja houve aviso. So avisa depois de FALHAS_PARA_AVISAR
// falhas seguidas (evita alarme falso por oscilacao) e so uma vez por problema.
const FALHAS_PARA_AVISAR = 2;

// resultados: [{ id, ok, detalhe }]. estado: { [id]: { falhas, avisado } }.
function avaliar(estado, resultados) {
  const proximo = {};
  const problemas = [];
  const recuperados = [];
  resultados.forEach((r) => {
    const antes = estado[r.id] || { falhas: 0, avisado: false };
    if (r.ok) {
      if (antes.avisado) recuperados.push({ id: r.id, detalhe: r.detalhe || '' });
      proximo[r.id] = { falhas: 0, avisado: false };
      return;
    }
    const falhas = antes.falhas + 1;
    const avisar = falhas >= FALHAS_PARA_AVISAR && !antes.avisado;
    if (avisar) problemas.push({ id: r.id, detalhe: r.detalhe || '' });
    proximo[r.id] = { falhas, avisado: antes.avisado || avisar };
  });
  return { estado: proximo, problemas, recuperados };
}

function montarMensagem({ problemas, recuperados }, agora = new Date()) {
  const hora = agora.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  const linhas = [];
  if (problemas.length) {
    linhas.push('Problemas detectados:');
    problemas.forEach((p) => linhas.push(`- ${p.id}: ${p.detalhe || 'sem resposta'}`));
  }
  if (recuperados.length) {
    if (linhas.length) linhas.push('');
    linhas.push('Voltaram ao normal:');
    recuperados.forEach((p) => linhas.push(`- ${p.id}`));
  }
  const assunto = problemas.length ? `MXPack: ${problemas.length} problema(s) no servidor` : 'MXPack: servidor normalizado';
  return { assunto, texto: `${linhas.join('\n')}\n\nVerificado em ${hora}.` };
}

module.exports = { avaliar, montarMensagem, FALHAS_PARA_AVISAR };
