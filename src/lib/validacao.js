import { MODALIDADES, PERIODOS, POLITICA_VERSAO, UNIDADES } from './dados.js';

// Mesmas regras do banco (supabase/schema.sql). O banco é a palavra final; aqui é para o usuário ver o erro na hora.
const limpar = (v) => (typeof v === 'string' ? v.replace(/[\u0000-\u001F\u007F]+/g, ' ').replace(/\s+/g, ' ').trim() : '');

const ids = (lista) => lista.map((x) => x.id);
const SO_NA_XTREME_2 = MODALIDADES.filter((m) => m.soXtreme2).map((m) => m.id);

function dataValida(texto) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const [a, m, d] = texto.split('-').map(Number);
  const data = new Date(Date.UTC(a, m - 1, d));
  if (data.getUTCFullYear() !== a || data.getUTCMonth() !== m - 1 || data.getUTCDate() !== d) return false;
  const dia = 86_400_000;
  return data.getTime() >= Date.now() - 2 * dia && data.getTime() <= Date.now() + 61 * dia;
}

// Devolve { ok: true, dados } pronto para gravar, ou { ok: false, erros: { campo: mensagem } }.
export function validarInteressado(corpo) {
  const erros = {};
  const nome = limpar(corpo.nome);
  if (nome.length < 2 || nome.length > 80 || !/^\p{L}[\p{L}\p{M} '.-]*$/u.test(nome)) erros.nome = 'Informe seu nome.';

  let numero = String(corpo.whatsapp || '').replace(/\D/g, '');
  if (numero.startsWith('55') && numero.length >= 12) numero = numero.slice(2);
  if (!/^[1-9]{2}(9\d{8}|[2-5]\d{7})$/.test(numero)) erros.whatsapp = 'Informe o WhatsApp com DDD.';

  const email = limpar(corpo.email).toLowerCase();
  if (email && (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) erros.email = 'E-mail inválido.';

  const unidade = limpar(corpo.unidade);
  if (!ids(UNIDADES).includes(unidade)) erros.unidade = 'Escolha a unidade.';

  const modalidade = limpar(corpo.modalidade);
  if (!ids(MODALIDADES).includes(modalidade)) erros.modalidade = 'Escolha uma modalidade.';
  else if (SO_NA_XTREME_2.includes(modalidade) && unidade && unidade !== 'xtreme-2') {
    erros.modalidade = 'Essa aula é só na Xtreme 2 (Lagoa dos Gatos).';
  }

  const periodo = limpar(corpo.periodo);
  if (!ids(PERIODOS).includes(periodo)) erros.periodo = 'Escolha um período.';

  const dia = limpar(corpo.dia);
  if (dia && !dataValida(dia)) erros.dia = 'Escolha uma data nos próximos 60 dias.';

  const mensagem = limpar(corpo.mensagem);
  if (mensagem.length > 500) erros.mensagem = 'Use até 500 caracteres.';

  if (corpo.consentimento !== true) erros.consentimento = 'Precisamos da sua autorização para entrar em contato.';

  const origemBruta = limpar(corpo.origem);
  const origem = /^[\p{L}\p{N} _./-]{1,100}$/u.test(origemBruta) ? origemBruta : '';

  if (Object.keys(erros).length) return { ok: false, erros };
  return {
    ok: true,
    dados: {
      nome, whatsapp: `55${numero}`, email, unidade, modalidade, periodo,
      dia: dia || null, mensagem, origem, politica_versao: POLITICA_VERSAO,
    },
  };
}
