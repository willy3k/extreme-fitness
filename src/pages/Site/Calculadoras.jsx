import { useState } from 'react';

const br = (n, casas = 1) => n.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });

// Formulário de calculadora: só calcula se os campos forem válidos (min/max do navegador).
function Calculadora({ id, titulo, calcular, children }) {
  const [resultado, setResultado] = useState('');
  const aoEnviar = (e) => {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;
    const v = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, x]) => [k, k === 'sexo' ? x : Number(x)]));
    setResultado(calcular(v));
  };
  return (
    <form className="painel calculadora rv" id={id} onSubmit={aoEnviar}>
      <h3>{titulo}</h3>
      {children}
      <button className="bt peq" type="submit">Calcular</button>
      <p className="resultado" role="status" aria-live="polite">{resultado}</p>
    </form>
  );
}

const Num = ({ id, nome, rotulo, ...resto }) => (
  <><label htmlFor={id}>{rotulo}</label><input id={id} name={nome} type="number" required {...resto} /></>
);

export default function Calculadoras() {
  return (
    <div className="calcs">
      <Calculadora id="calc-imc" titulo="IMC" calcular={({ peso, altura }) => {
        const imc = peso / (altura / 100) ** 2;
        const faixa = imc < 18.5 ? 'abaixo do peso' : imc < 25 ? 'peso adequado' : imc < 30 ? 'sobrepeso' : 'obesidade';
        return `IMC ${br(imc)} — ${faixa}.`;
      }}>
        <Num id="imc-peso" nome="peso" rotulo="Peso (kg)" inputMode="decimal" min="20" max="350" step="0.1" />
        <Num id="imc-altura" nome="altura" rotulo="Altura (cm)" inputMode="numeric" min="100" max="250" />
      </Calculadora>

      <Calculadora id="calc-agua" titulo="Água por dia" calcular={({ peso }) => `Cerca de ${br((peso * 35) / 1000)} litros por dia (mais nos dias de treino).`}>
        <Num id="agua-peso" nome="peso" rotulo="Peso (kg)" inputMode="decimal" min="20" max="350" step="0.1" />
      </Calculadora>

      <Calculadora id="calc-calorias" titulo="Gasto de calorias" calcular={({ sexo, idade, peso, altura, atividade }) => {
        // Fórmula de Mifflin-St Jeor
        const base = 10 * peso + 6.25 * altura - 5 * idade;
        const total = Math.round((sexo === 'm' ? base + 5 : base - 161) * atividade);
        return `Cerca de ${total.toLocaleString('pt-BR')} kcal por dia para manter o peso.`;
      }}>
        <div className="campos-lado">
          <div className="campo"><label htmlFor="cal-sexo">Sexo</label><select id="cal-sexo" name="sexo"><option value="m">Masculino</option><option value="f">Feminino</option></select></div>
          <div className="campo"><Num id="cal-idade" nome="idade" rotulo="Idade" inputMode="numeric" min="14" max="100" /></div>
        </div>
        <div className="campos-lado">
          <div className="campo"><Num id="cal-peso" nome="peso" rotulo="Peso (kg)" inputMode="decimal" min="20" max="350" step="0.1" /></div>
          <div className="campo"><Num id="cal-altura" nome="altura" rotulo="Altura (cm)" inputMode="numeric" min="100" max="250" /></div>
        </div>
        <label htmlFor="cal-atividade">Atividade</label>
        <select id="cal-atividade" name="atividade" defaultValue="1.55">
          <option value="1.2">Parado</option>
          <option value="1.375">Treino 1–3x por semana</option>
          <option value="1.55">Treino 3–5x por semana</option>
          <option value="1.725">Treino 6–7x por semana</option>
        </select>
      </Calculadora>
    </div>
  );
}
