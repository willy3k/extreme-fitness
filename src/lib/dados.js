// Dados reais da rede (Instagram @xtremefitnessacademiasx, nov/2026). Fonte única para site, app e painel.

export const INSTAGRAM = 'https://www.instagram.com/xtremefitnessacademiasx/';
export const DIRECT = 'https://ig.me/m/xtremefitnessacademiasx';

export const UNIDADES = [
  {
    id: 'xtreme-1', numero: 1, nome: 'Xtreme 1', cidade: 'Cupira-PE', endereco: 'Av. Juscelino Kubitschek',
    horarios: [['seg–sex', '5h–22h'], ['sábado', '6h–18h']],
    instagram: 'xtremefitness.1', mapa: 'Av. Juscelino Kubitschek, Cupira PE',
  },
  {
    id: 'xtreme-2', numero: 2, nome: 'Xtreme 2', cidade: 'Lagoa dos Gatos-PE', endereco: 'Av. Sete de Setembro, 339, Centro',
    horarios: [['seg–sex', '5h–21h'], ['sábado', '8h–12h']],
    instagram: 'xtreme_fitness2', mapa: 'Av. Sete de Setembro 339, Lagoa dos Gatos PE',
  },
  {
    id: 'xtreme-3', numero: 3, nome: 'Xtreme 3', cidade: 'Cupira-PE', endereco: 'Rua dos Correios',
    horarios: [['seg–sex', '5h–22h'], ['sábado', '6h–18h']],
    instagram: 'xtremefitness.3', mapa: 'Rua dos Correios, Cupira PE',
  },
  {
    id: 'xtreme-4', numero: 4, nome: 'Xtreme 4', cidade: 'Agrestina-PE', endereco: 'Final da Rua 21 de Abril',
    horarios: [['seg–sex', '4h30–22h'], ['sábado', '5h–18h'], ['domingo', '8h–12h']],
    instagram: 'xtremefitness.4', mapa: 'Rua 21 de Abril, Agrestina PE',
  },
];

export const PLANOS = [
  { nome: 'Mensal', meses: 1, mes: 70 },
  { nome: 'Bimestral', meses: 2, mes: 65 },
  { nome: 'Trimestral', meses: 3, mes: 60 },
  { nome: 'Semestral', meses: 6, mes: 55 },
  { nome: 'Anual', meses: 12, mes: 50, destaque: true },
];

export const MODALIDADES = [
  { id: 'musculacao', nome: 'Musculação' },
  { id: 'ritbox', nome: 'Ritbox' },
  { id: 'step-funcional', nome: 'Step + Funcional' },
  { id: 'danca', nome: 'Dança' },
  { id: 'zumba', nome: 'Zumba', soXtreme2: true },
  { id: 'jump', nome: 'Jump', soXtreme2: true },
  { id: 'localizada', nome: 'Localizada', soXtreme2: true },
  { id: 'jiu-jitsu', nome: 'Jiu-Jítsu', soXtreme2: true },
  { id: 'outra', nome: 'Ainda não sei' },
];

export const PERIODOS = [
  { id: 'manha', nome: 'Manhã' },
  { id: 'tarde', nome: 'Tarde' },
  { id: 'noite', nome: 'Noite' },
];

export const STATUS = ['novo', 'contatado', 'agendado', 'matriculado', 'perdido'];

// Mude junto com o texto de src/pages/Privacidade/Privacidade.jsx (fica gravada em cada pedido: prova de consentimento, LGPD).
export const POLITICA_VERSAO = '2026-11-30-alunos';

export const nomeDe = (lista, id) => lista.find((x) => x.id === id)?.nome ?? id;
