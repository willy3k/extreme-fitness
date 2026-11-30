// Dados de EXEMPLO do app (esboço). Para ligar no sistema da catraca, troque o corpo destas funções
// por chamadas à API do sistema, mantendo o mesmo formato de retorno. As telas não mudam.
//
//   timeline()                -> [{ id, autor, data, titulo, texto }]
//   agenda(dataISO)           -> [{ id, inicio, fim, nome, professor, vagas, ocupadas, reservada }]
//   reservar(id) / cancelar(id) -> { ok: true } | { ok: false, motivo }
//   treino()                  -> { nome, exercicios: [{ nome, series, repeticoes, carga, descanso }] }
//   recordes() / recorde(id)  -> lista de exercícios com melhor marca / histórico de um exercício
//   checkin()                 -> { codigo, expiraEm } (código que a catraca lê)
//   perfil()                  -> { nome, plano, situacao, vencimento, treinosNoMes, avaliacoes }

// Aulas coletivas reais (Ritbox, Step + Funcional, Dança; na Xtreme 2 também Zumba, Jump, Localizada e Jiu-Jítsu).
// shortcut: horários e professores são de exemplo; o sistema real devolve a grade certa.
const GRADE = {
  0: [],
  1: [['06:00', '07:00', 'Step + Funcional', 'Equipe Xtreme', 20], ['18:30', '19:30', 'Ritbox', 'Equipe Xtreme', 20], ['19:30', '20:30', 'Dança', 'Equipe Xtreme', 25]],
  2: [['06:00', '07:00', 'Localizada', 'Equipe Xtreme · Xtreme 2', 20], ['18:30', '19:30', 'Zumba', 'Equipe Xtreme · Xtreme 2', 25], ['20:00', '21:00', 'Jiu-Jítsu', 'Equipe Xtreme · Xtreme 2', 16]],
  3: [['06:00', '07:00', 'Step + Funcional', 'Equipe Xtreme', 20], ['18:30', '19:30', 'Ritbox', 'Equipe Xtreme', 20], ['19:30', '20:30', 'Dança', 'Equipe Xtreme', 25]],
  4: [['06:00', '07:00', 'Jump', 'Equipe Xtreme · Xtreme 2', 15], ['18:30', '19:30', 'Zumba', 'Equipe Xtreme · Xtreme 2', 25], ['20:00', '21:00', 'Jiu-Jítsu', 'Equipe Xtreme · Xtreme 2', 16]],
  5: [['06:00', '07:00', 'Step + Funcional', 'Equipe Xtreme', 20], ['18:30', '19:30', 'Ritbox', 'Equipe Xtreme', 20]],
  6: [['08:00', '09:00', 'Aulão de sábado', 'Equipe Xtreme', 30]],
};

const EXERCICIOS = [
  ['agachamento', 'Agachamento livre', 'Pernas', 'kg', [60, 70, 80, 85]],
  ['leg-press', 'Leg press 45°', 'Pernas', 'kg', [160, 180, 200, 220]],
  ['levantamento-terra', 'Levantamento terra', 'Costas', 'kg', [80, 95, 105, 110]],
  ['supino', 'Supino reto', 'Peito', 'kg', [50, 55, 60, 62.5]],
  ['puxada', 'Puxada na frente', 'Costas', 'kg', [45, 50, 55, 60]],
  ['desenvolvimento', 'Desenvolvimento com halteres', 'Ombros', 'kg', [14, 16, 18, 20]],
  ['barra-fixa', 'Barra fixa', 'Costas', 'repetições', [3, 5, 7, 9]],
  ['prancha', 'Prancha', 'Abdômen', 's', [45, 60, 80, 95]],
  ['corrida-5k', 'Corrida 5 km (esteira)', 'Cardio', 'min', [34, 32, 30, 28.5]],
];
const MENOR_E_MELHOR = new Set(['min']);
const DATAS = ['2026-05-10', '2026-07-22', '2026-09-30', '2026-11-18'];

const espera = (v) => new Promise((ok) => setTimeout(() => ok(v), 120)); // simula a rede
const slug = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]+/g, '');
const reservas = new Set(); // shortcut: memória do aparelho; o sistema real guarda as reservas

function ocupacaoBase(id, vagas) {
  let soma = 0;
  for (const c of id) soma = (soma * 31 + c.charCodeAt(0)) % 9973;
  return Math.min(vagas - 1, Math.floor(((soma % 100) / 100) * vagas));
}

export function timeline() {
  return espera([
    { id: 4, autor: 'XTREME FITNESS', data: '2026-11-20T15:30:00Z', titulo: 'Após o uso, guardar pesos e acessórios', texto: 'Treinou, guardou. Assim o próximo aluno encontra tudo no lugar.' },
    { id: 3, autor: 'XTREME FITNESS', data: '2026-10-15T12:00:00Z', titulo: 'Mais que uma academia, é a sua rede!', texto: 'Aluno Xtreme tem livre acesso em todas as unidades: Cupira (Xtreme 1 e 3), Lagoa dos Gatos (Xtreme 2) e Agrestina (Xtreme 4). Aulas coletivas grátis.' },
    { id: 2, autor: 'XTREME FITNESS', data: '2026-09-05T12:00:00Z', titulo: 'Escolha o seu plano e vem ser Xtreme', texto: 'Mensal R$ 70 · Bimestral R$ 65/mês · Trimestral R$ 60/mês · Semestral R$ 55/mês · Anual R$ 50/mês. À vista, Pix ou cartão (consultar taxa).' },
    { id: 1, autor: 'XTREME FITNESS', data: '2026-09-01T12:00:00Z', titulo: 'Bem-vindo ao app da Xtreme', texto: 'Aqui você vê seu treino, reserva aulas, acompanha seus recordes e faz check-in na catraca pelo celular. Disciplina • Foco • Resultado.' },
  ]);
}

export function agenda(dataISO) {
  const [a, m, d] = dataISO.split('-').map(Number);
  const dia = new Date(a, m - 1, d).getDay();
  return espera((GRADE[dia] || []).map(([inicio, fim, nome, professor, vagas]) => {
    const id = `${dataISO}_${inicio.replace(':', '')}_${slug(nome)}`;
    const reservada = reservas.has(id);
    return { id, inicio, fim, nome, professor, vagas, ocupadas: ocupacaoBase(id, vagas) + (reservada ? 1 : 0), reservada };
  }));
}

export const reservar = (id) => { reservas.add(id); return espera({ ok: true }); };
export const cancelar = (id) => { reservas.delete(id); return espera({ ok: true }); };

export function treino() {
  return espera({
    nome: 'Treino A — Peito, ombro e tríceps',
    exercicios: [
      { nome: 'Supino reto com barra', series: 4, repeticoes: '8-10', carga: '60 kg', descanso: '90 s' },
      { nome: 'Supino inclinado com halteres', series: 3, repeticoes: '10-12', carga: '22 kg', descanso: '75 s' },
      { nome: 'Crucifixo na máquina', series: 3, repeticoes: '12-15', carga: '40 kg', descanso: '60 s' },
      { nome: 'Desenvolvimento com halteres', series: 4, repeticoes: '10', carga: '18 kg', descanso: '75 s' },
      { nome: 'Elevação lateral', series: 3, repeticoes: '12-15', carga: '8 kg', descanso: '45 s' },
      { nome: 'Tríceps na polia', series: 3, repeticoes: '12', carga: '30 kg', descanso: '60 s' },
    ],
  });
}

export function recordes() {
  return espera(EXERCICIOS.map(([id, nome, grupo, unidade, v]) => ({
    id, nome, grupo, unidade, melhor: MENOR_E_MELHOR.has(unidade) ? Math.min(...v) : Math.max(...v),
  })));
}

export function recorde(id) {
  const e = EXERCICIOS.find(([x]) => x === id);
  if (!e) return espera(null);
  const [, nome, grupo, unidade, v] = e;
  return espera({ id, nome, grupo, unidade, menorEMelhor: MENOR_E_MELHOR.has(unidade), historico: v.map((valor, i) => ({ data: DATAS[i], valor })) });
}

export function checkin() {
  // shortcut: código aleatório; o formato real é o que a catraca do sistema espera.
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return espera({ codigo: btoa(String.fromCharCode(...bytes)), expiraEm: Date.now() + 60_000 });
}

export function perfil() {
  return espera({
    nome: 'Aluno Exemplo',
    plano: 'Plano Anual · R$ 50/mês',
    situacao: 'Em dia',
    vencimento: '2026-12-10',
    treinosNoMes: 14,
    avaliacoes: [
      { data: '2026-11-03', peso: 82.4, gordura: 18.9, massaMagra: 66.8 },
      { data: '2026-08-04', peso: 85.1, gordura: 21.2, massaMagra: 67.1 },
      { data: '2026-05-06', peso: 88.0, gordura: 23.5, massaMagra: 67.3 },
    ],
  });
}
