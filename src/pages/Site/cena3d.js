/* Um mundo 3D só, atrás da página. A câmera desce por ele com a rolagem:
   barra com anilhas (herói) -> rede de 4 torres ligadas (unidades) -> halteres (planos) -> kettlebell (aulas)
   -> pilha de anilhas (aula grátis) -> só faíscas (calculadoras e dúvidas) -> X da logo (chamada final).
   iniciarCena(canvas) devolve a função que desmonta tudo (o React chama ao sair da página). */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import XP from './x-paths.js';

const celular = () => innerWidth < 768;
const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function iniciarCena(tela) {
  const fim = new AbortController();
  const { signal } = fim;
  let pedido = 0;
  const r = new THREE.WebGLRenderer({ canvas: tela, antialias: !celular(), powerPreference: celular() ? 'default' : 'high-performance' });
  // Celular costuma perder o contexto ao voltar de outro app: cai no fundo estático em vez de ficar preto.
  tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); document.documentElement.classList.add('sem3d'); }, { signal });
  r.setPixelRatio(Math.min(devicePixelRatio, celular() ? 1.1 : 1.35));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;

  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0x050506);
  cena.fog = new THREE.Fog(0x050506, 12, 34);
  const pm = new THREE.PMREMGenerator(r);
  cena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  cena.environmentIntensity = 0.55;
  const cam = new THREE.PerspectiveCamera(36, 1, 0.1, 120);

  cena.add(new THREE.HemisphereLight(0x8a8a99, 0x100000, 0.5));
  const sol = new THREE.DirectionalLight(0xffffff, 1.5); sol.position.set(-6, 8, 10); cena.add(sol);
  const contra = new THREE.DirectionalLight(0xff2a10, 3.2); contra.position.set(7, -2, -8); cena.add(contra);
  const brasa = new THREE.PointLight(0xff2200, 22, 16, 1.6); cena.add(brasa);

  const cromo = new THREE.MeshStandardMaterial({ color: 0xe6e9ee, metalness: 1, roughness: 0.16 });
  const borracha = new THREE.MeshStandardMaterial({ color: 0x141417, metalness: 0.25, roughness: 0.55 });
  const verm = new THREE.MeshStandardMaterial({ color: 0xd10500, metalness: 0.2, roughness: 0.42, emissive: 0x3a0000, emissiveIntensity: 0.6 });
  const brilhoV = new THREE.MeshStandardMaterial({ color: 0xff2a10, emissive: 0xff1800, emissiveIntensity: 2.2 });
  const textura = (w, h, desenhar) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; desenhar(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  };

  // Estações: uma por seção marcada com data-st (na mesma ordem).
  const ST = [0, -13, -26, -39, -52, -65, -78, -91];
  const mundo = [];
  const estacao = (i, g, pc, pm2, sc, girar) => { cena.add(g); mundo.push({ i, g, pc, pm: pm2, sc, girar }); };

  /* anilha com texto na face */
  const escreverFace = (g, w) => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, w); g.translate(w / 2, w / 2);
    g.fillStyle = '#fff'; g.font = 'italic 400 74px Anton, Impact, sans-serif'; g.textAlign = 'center';
    const s = 'XTREME FITNESS  ✕  20 KG  ✕  ';
    for (let k = 0; k < 2; k++) for (let i = 0; i < s.length; i++) {
      g.save(); g.rotate(((i + k * s.length) / (s.length * 2)) * Math.PI * 2); g.fillText(s[i], 0, -330); g.restore();
    }
  };
  const face = textura(1024, 1024, escreverFace);
  document.fonts?.load('italic 74px Anton').then(() => { escreverFace(face.image.getContext('2d'), 1024); face.needsUpdate = true; });
  const anilha = (R, esp, mat, comTexto) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(R, R, esp, 72), mat));
    for (const s of [1, -1]) {
      const borda = new THREE.Mesh(new THREE.TorusGeometry(R * 0.93, esp * 0.09, 10, 72), mat);
      borda.rotation.x = Math.PI / 2; borda.position.y = (s * esp) / 2; g.add(borda);
    }
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(R * 0.3, R * 0.3, esp * 1.08, 48), cromo));
    if (comTexto) for (const s of [1, -1]) {
      const d = new THREE.Mesh(new THREE.RingGeometry(R * 0.4, R * 0.82, 72),
        new THREE.MeshStandardMaterial({ map: face, transparent: true, roughness: 0.5, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide }));
      d.rotation.x = (-s * Math.PI) / 2; d.position.y = s * (esp / 2 + 0.006); g.add(d);
    }
    return g;
  };
  const deitar = (g) => { g.rotation.z = Math.PI / 2; return g; };

  /* 0. barra olímpica */
  const barra = new THREE.Group();
  const eixo = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 6, 32), cromo); eixo.rotation.z = Math.PI / 2; barra.add(eixo);
  for (const s of [1, -1]) {
    const luva = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2.3, 32), cromo); luva.rotation.z = Math.PI / 2; luva.position.x = s * 4.05; barra.add(luva);
    const colar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 32), cromo); colar.rotation.z = Math.PI / 2; colar.position.x = s * 2.9; barra.add(colar);
    const a1 = deitar(anilha(1.9, 0.42, verm, true)); a1.position.x = s * 3.22; barra.add(a1);
    const a2 = deitar(anilha(1.45, 0.34, borracha, false)); a2.position.x = s * 3.62; barra.add(a2);
    const trava = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.14, 32), verm); trava.rotation.z = Math.PI / 2; trava.position.x = s * 3.9; barra.add(trava);
  }
  const heroi = new THREE.Group(); heroi.add(barra);
  estacao(0, heroi, [5.4, -0.2, -2.5], [0.4, 4.6, -4], [1.05, 0.62], (t) => {
    barra.rotation.x = t * 0.25;
    heroi.rotation.set(0.18 + Math.sin(t * 0.6) * 0.05, -0.55 + Math.sin(t * 0.3) * 0.08, -0.22);
  });

  /* 1. rede: 4 torres ligadas por feixes com pulsos */
  const rede = new THREE.Group();
  const chao = new THREE.GridHelper(16, 32, 0x5a0a05, 0x221012); chao.position.y = -1.4; rede.add(chao);
  const topos = [[0.4, -3.6], [-1.6, 1.4], [-0.4, 2.2], [3, 3.2]].map(([x, z], i) => {
    const h = 2.2 + i * 0.35;
    const torre = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, h, 6), borracha); torre.position.set(x, -1.4 + h / 2, z); rede.add(torre);
    const anel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 40), brilhoV); anel.rotation.x = Math.PI / 2; anel.position.set(x, -1.4 + h, z); rede.add(anel);
    const bola = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), brilhoV); bola.position.set(x, -1.3 + h, z); rede.add(bola);
    return bola.position.clone();
  });
  const pulsos = [[0, 1], [0, 2], [1, 2], [2, 3], [1, 3], [0, 3]].map(([a, b], i, todos) => {
    const meio = topos[a].clone().lerp(topos[b], 0.5).add(new THREE.Vector3(0, 1.4, 0));
    const curva = new THREE.QuadraticBezierCurve3(topos[a], meio, topos[b]);
    rede.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 40, 0.025, 6), brilhoV));
    const ponto = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd2c0 })); rede.add(ponto);
    return { curva, ponto, fase: i / todos.length };
  });
  const redeG = new THREE.Group(); redeG.add(rede); redeG.rotation.x = 0.42;
  estacao(1, redeG, [4.6, 2.4, -3], [0, 2, -12], [0.8, 0.7], (t) => {
    rede.rotation.y = t * 0.18;
    for (const p of pulsos) p.ponto.position.copy(p.curva.getPoint((t * 0.35 + p.fase) % 1));
  });

  /* 2. halteres sextavados */
  const halter = () => {
    const g = new THREE.Group();
    const cabo = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.7, 20), cromo); cabo.rotation.z = Math.PI / 2; g.add(cabo);
    for (const s of [1, -1]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.62, 6), borracha); c.rotation.z = Math.PI / 2; c.position.x = s * 1.12; g.add(c);
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.04, 6), verm); f.rotation.z = Math.PI / 2; f.position.x = s * 0.8; g.add(f);
    }
    return g;
  };
  const halteres = new THREE.Group();
  const hs = [[-5.4, 1.6, -1], [5.6, 0.4, -2], [-4.6, -2.2, -3], [4.8, -3, 0]].map(([x, y, z], i) => {
    const h = halter(); h.position.set(x, y, z); h.userData = { y, fase: i * 1.7 }; halteres.add(h); return h;
  });
  estacao(2, halteres, [0, 0, 0], [0, 0, -8], [1, 0.55], (t) => {
    for (const h of hs) {
      const f = h.userData.fase;
      h.rotation.set(t * 0.4 + f, t * 0.3 + f, Math.sin(t + f) * 0.3);
      h.position.y = h.userData.y + Math.sin(t * 1.3 + f) * 0.15;
    }
  });

  /* 3. kettlebell */
  const kb = new THREE.Group();
  const corpo = new THREE.Mesh(new THREE.SphereGeometry(1.25, 48, 36), borracha); corpo.scale.y = 0.92; kb.add(corpo);
  const alca = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.17, 20, 48, Math.PI), verm); alca.position.y = 0.85; kb.add(alca);
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.5, 20), verm); p.position.set(s * 0.78, 0.68, 0); kb.add(p); }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.12, 40), cromo); base.position.y = -1.12; kb.add(base);
  const kbG = new THREE.Group(); kbG.add(kb);
  estacao(3, kbG, [5.2, 2.3, -2], [1.5, 3, -10], [0.9, 0.6], (t) => { kb.rotation.y = t * 0.5; kb.rotation.z = Math.sin(t * 0.8) * 0.12; });

  /* 4. pilha de anilhas (aula grátis) */
  const pilha = new THREE.Group();
  [[1.7, 0.4, verm, true], [1.45, 0.34, borracha, false], [1.2, 0.3, verm, false]].forEach(([R, e, m, tx], i) => {
    const a = anilha(R, e, m, tx); a.position.y = i * 0.5; a.userData.fase = i; pilha.add(a);
  });
  const pilhaG = new THREE.Group(); pilhaG.add(pilha); pilhaG.rotation.x = 0.5;
  estacao(4, pilhaG, [-5.2, -2.4, -3], [2.5, 4, -12], [0.9, 0.55], (t) => {
    pilha.children.forEach((a) => { a.rotation.y = t * (0.3 + a.userData.fase * 0.15) * (a.userData.fase % 2 ? -1 : 1); });
    pilha.position.y = Math.sin(t * 0.9) * 0.15;
  });

  /* 7. o X da logo em 3D, com os mesmos traços do SVG */
  const forma = (d) => {
    const n = d.replace(/[MLZ]/g, ' ').trim().split(/\s+/).map(Number);
    const s = new THREE.Shape(); s.moveTo(n[0], -n[1]);
    for (let i = 2; i < n.length; i += 2) s.lineTo(n[i], -n[i + 1]);
    return s;
  };
  const extrusao = { depth: 26, bevelEnabled: true, bevelThickness: 5, bevelSize: 3, bevelSegments: 3, curveSegments: 2 };
  const x1 = new THREE.Mesh(new THREE.ExtrudeGeometry(forma(XP[0]), extrusao), verm);
  const x2 = new THREE.Mesh(new THREE.ExtrudeGeometry(forma(XP[1]), { ...extrusao, depth: 16 }),
    new THREE.MeshStandardMaterial({ color: 0x8a0300, metalness: 0.5, roughness: 0.3, emissive: 0x220000 }));
  x2.position.z = -14;
  const xMalha = new THREE.Group(); xMalha.add(x1, x2); xMalha.scale.setScalar(0.022); xMalha.position.set(-125 * 0.022, 121 * 0.022, 0);
  const pivo = new THREE.Group(); pivo.add(xMalha);
  const xG = new THREE.Group(); xG.add(pivo);
  estacao(7, xG, [0, 2.0, -2], [0, 2.9, -3], [0.6, 0.75], (t) => { pivo.rotation.y = Math.sin(t * 0.7) * 0.55; pivo.rotation.x = Math.sin(t * 0.5) * 0.12; });

  /* faíscas */
  const N = celular() ? 320 : 900;
  const geo = new THREE.BufferGeometry();
  const P = new Float32Array(N * 3); const V = new Float32Array(N);
  for (let i = 0; i < N; i++) { P[i * 3] = (Math.random() - 0.5) * 26; P[i * 3 + 1] = 8 - Math.random() * (semMovimento ? 110 : 18); P[i * 3 + 2] = -9 + Math.random() * 12; V[i] = 0.4 + Math.random() * 1.4; }
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const brilho = textura(64, 64, (g) => {
    const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, '#fff'); rg.addColorStop(0.25, '#ffb27a'); rg.addColorStop(0.6, 'rgba(255,40,0,.5)'); rg.addColorStop(1, 'rgba(255,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
  });
  cena.add(new THREE.Points(geo, new THREE.PointsMaterial({ map: brilho, size: 0.16, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));

  /* tamanho e posição de cada objeto (computador x celular) */
  let largura = 0; let altura = 0;
  const ajustar = () => {
    // No celular a barra de endereço muda a altura ao rolar: só refaz o buffer se a mudança for grande.
    if (innerWidth === largura && Math.abs(innerHeight - altura) < 120) return;
    largura = innerWidth; altura = innerHeight;
    r.setPixelRatio(Math.min(devicePixelRatio, celular() ? 1.1 : 1.35));
    r.setSize(largura, altura, false);
    cam.aspect = largura / altura; cam.fov = celular() ? 52 : 36; cam.updateProjectionMatrix();
    for (const o of mundo) {
      const p = celular() ? o.pm : o.pc;
      o.g.position.set(p[0], ST[o.i] + p[1], p[2]);
      o.g.scale.setScalar(celular() ? o.sc[1] : o.sc[0]);
    }
  };
  addEventListener('resize', ajustar, { signal });
  ajustar();

  /* rolagem -> altura da câmera: a seção centrada na tela põe a câmera na estação dela.
     Topo e altura de cada seção ficam guardados (nada de ler o layout a cada quadro). */
  const secoes = [...document.querySelectorAll('[data-st]')];
  let medidas = [];
  const medir = () => { medidas = secoes.map((s) => ({ topo: s.getBoundingClientRect().top + scrollY, h: s.offsetHeight })); };
  medir();
  const observador = new ResizeObserver(medir);
  observador.observe(document.body);
  const alvoY = () => {
    const meio = scrollY + innerHeight / 2;
    let k = 0;
    medidas.forEach((m, i) => {
      const t = (meio - m.topo) / m.h;
      if (t >= 0) k = i + Math.min(t, 1) - 0.5;
    });
    k = Math.max(0, Math.min(ST.length - 1, k));
    const i = Math.floor(k); const f = k - i; const suave = f * f * (3 - 2 * f);
    return ST[i] + (ST[Math.min(i + 1, ST.length - 1)] - ST[i]) * suave;
  };

  let camY = alvoY(); let mx = 0; let my = 0;
  addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true, signal });
  const relogio = new THREE.Clock();
  let t = 0; let ultimo = 0; let pendente = false;
  const quadro = (agora = 0) => {
    pedido = 0;
    if (document.hidden) return;
    const intervalo = celular() ? 1000 / 30 : 1000 / 60;
    if (!semMovimento && agora - ultimo < intervalo - 1) { pedido = requestAnimationFrame(quadro); return; }
    ultimo = agora;
    // Passo pelo tempo real, não por quadro: a mesma velocidade em telas de 60 e 120 Hz.
    const dt = semMovimento ? 0 : Math.min(relogio.getDelta(), 0.1);
    t += dt;
    camY += (alvoY() - camY) * (semMovimento ? 1 : 1 - 0.92 ** (dt * 60));
    cam.position.set(mx * 0.8, camY - my * 0.5, celular() ? 15 : 12);
    cam.lookAt(0, camY, 0);
    brasa.position.set(-3, camY + 3, 6);
    for (const o of mundo) if (Math.abs(ST[o.i] - camY) < 16) o.girar(t);
    if (!semMovimento) {
      const a = geo.attributes.position.array;
      for (let i = 0; i < N; i++) {
        a[i * 3 + 1] += V[i] * dt; a[i * 3] += Math.sin(t * 2 + i) * 0.12 * dt;
        if (a[i * 3 + 1] > camY + 9) a[i * 3 + 1] = camY - 9 - Math.random() * 3;
        else if (a[i * 3 + 1] < camY - 13) a[i * 3 + 1] = camY + 8;
      }
      geo.attributes.position.needsUpdate = true;
    }
    r.render(cena, cam);
    // Movimento reduzido: cena parada, desenha só quando a rolagem ou o tamanho mudam (poupa bateria).
    // Sem isso, requestAnimationFrame já para sozinho com a aba em segundo plano.
    if (!semMovimento) pedido = requestAnimationFrame(quadro);
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(pedido);
      pedido = 0;
      pendente = false;
    } else if (!pedido) {
      pedido = requestAnimationFrame(quadro);
    }
  }, { signal });
  if (semMovimento) {
    const pedir = () => { if (!pendente) { pendente = true; pedido = requestAnimationFrame(() => { pendente = false; quadro(); }); } };
    addEventListener('scroll', pedir, { passive: true, signal });
    addEventListener('resize', pedir, { signal });
  }
  pedido = requestAnimationFrame(quadro);

  return () => {
    fim.abort();
    cancelAnimationFrame(pedido);
    observador.disconnect();
    pm.dispose();
    r.dispose();
  };
}
