import Lenis from 'lenis';

// Movimento da página (rolagem suave, entrada dos blocos, preço contando, barra de progresso, cards inclinando).
// Devolve a função que desfaz tudo.
export function ligarEfeitos() {
  const fim = new AbortController();
  const { signal } = fim;
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$ = (s) => [...document.querySelectorAll(s)];

  // Rolagem suave e links internos (levando o foco junto, para teclado e leitor de tela).
  let lenis = null;
  let pedido = 0;
  if (!semMovimento) {
    lenis = new Lenis({ lerp: 0.085 });
    const quadro = (t) => { lenis.raf(t); pedido = requestAnimationFrame(quadro); };
    pedido = requestAnimationFrame(quadro);
  }
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    const alvo = link && link.getAttribute('href').length > 1 && document.getElementById(link.getAttribute('href').slice(1));
    if (!alvo || !lenis) return;
    e.preventDefault();
    if (!alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1');
    lenis.scrollTo(alvo, { offset: -70, duration: 1.4, onComplete: () => alvo.focus({ preventScroll: true }) });
    history.replaceState(null, '', link.getAttribute('href'));
  }, { signal });

  // Barra de progresso e topo sólido.
  const progresso = document.getElementById('prog');
  const topo = document.getElementById('topo');
  const aoRolar = () => {
    const total = document.documentElement.scrollHeight - innerHeight || 1;
    progresso.style.transform = `scaleX(${Math.min(1, scrollY / total)})`;
    topo.classList.toggle('sol', scrollY > 40);
  };
  addEventListener('scroll', aoRolar, { passive: true, signal });
  aoRolar();

  // Entrada dos blocos + preço contando.
  const contar = (el) => {
    const alvo = Number(el.dataset.v);
    const inicio = performance.now();
    const passo = (agora) => {
      const k = Math.min(1, (agora - inicio) / 900);
      el.textContent = String(Math.round(alvo * (1 - (1 - k) ** 3)));
      if (k < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  };
  const observador = new IntersectionObserver((itens) => {
    for (const item of itens) {
      if (!item.isIntersecting) continue;
      item.target.classList.add('in');
      if (!semMovimento) item.target.querySelectorAll('.num').forEach(contar);
      observador.unobserve(item.target);
    }
  }, { threshold: 0.12 });
  $$('.rv').forEach((el, i) => { el.style.transitionDelay = `${(i % 5) * 80}ms`; observador.observe(el); });

  // Cards de plano inclinam seguindo o mouse.
  if (matchMedia('(hover: hover)').matches && !semMovimento) {
    for (const card of $$('.plano')) {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transition = 'box-shadow .3s, border-color .3s';
        card.style.transform = `rotateY(${x * 16}deg) rotateX(${-y * 14}deg) translateZ(10px)`;
      }, { signal });
      card.addEventListener('pointerleave', () => { card.style.transition = ''; card.style.transform = ''; }, { signal });
    }
  }

  return () => {
    fim.abort();
    cancelAnimationFrame(pedido);
    lenis?.destroy();
    observador.disconnect();
  };
}
