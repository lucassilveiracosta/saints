// Abertura: a tampa Chocolate se abre num furo e o cookie que estava saindo da caixa
// pousa no hero. A posição final do cookie é a do CSS; aqui só calculamos de onde ele sai.

export function iniciarIntro() {
  const raiz = document.documentElement;
  const topo = document.getElementById("topo");
  const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduzir || !window.gsap || !window.ScrollTrigger) {
    raiz.classList.add("sem-intro");
    return;
  }

  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  // Celular: a barra de endereço que some/aparece muda a altura da tela e fazia o
  // ScrollTrigger recalcular no meio da rolagem (o "pulo"). E a rolagem por toque roda
  // fora do JS, então a seção andava antes de ser fixada. normalizeScroll traz a rolagem
  // para o mesmo passo do JS durante a abertura.
  ScrollTrigger.config({ ignoreMobileResize: true });
  if (ScrollTrigger.isTouch === 1) ScrollTrigger.normalizeScroll(true);

  const abertura = document.querySelector(".abertura");
  const capa = abertura.querySelector(".capa");
  const logo = abertura.querySelector(".capa__logo");
  const dica = abertura.querySelector(".capa__dica");
  const cookie = abertura.querySelector(".cookie-voador");

  topo.classList.add("is-escondido");

  // Geometria (sem transformações: offset* ignora transform)
  const W = () => abertura.clientWidth;
  // altura VISÍVEL (sem a área atrás da barra de endereço)
  const H = () => Math.min(abertura.clientHeight, window.innerHeight);
  const cw = () => cookie.offsetWidth;
  const centroX = () => cookie.offsetLeft + cw() / 2;
  const centroY = () => cookie.offsetTop + cookie.offsetHeight / 2;
  const escalaInicial = () => Math.min(W() * 0.8, 540) / cw();
  const dx = () => W() / 2 - centroX();
  // começa com só o topo do cookie aparecendo na borda de baixo (meia-lua saindo da caixa)
  const dyInicio = () => H() + cw() * escalaInicial() * 0.14 - centroY();
  const dyMeio = () => H() * 0.92 - centroY();

  const tl = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: abertura,
      start: "top top",
      end: "+=150%",
      scrub: 0.6,
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onLeave: () => { raiz.classList.add("intro-concluida"); topo.classList.remove("is-escondido"); },
      onEnterBack: () => { raiz.classList.remove("intro-concluida"); topo.classList.add("is-escondido"); },
    },
  });

  tl.fromTo(cookie,
      { x: dx, y: dyInicio, scale: escalaInicial, rotation: -28 },
      { x: dx, y: dyMeio, scale: () => escalaInicial() * 1.15, rotation: -6, duration: 0.3 }, 0)
    .to(dica, { autoAlpha: 0, y: 16, duration: 0.12 }, 0)
    .to(logo, { y: () => -H() * 0.16, scale: 0.6, autoAlpha: 0, duration: 0.3 }, 0.26)   // escala uniforme: não distorce
    .to(capa, { "--furo": "120vmax", duration: 0.5, ease: "power2.in" }, 0.3)
    .to(cookie, { x: 0, y: 0, scale: 1, rotation: 0, duration: 0.45, ease: "power2.inOut" }, 0.36);

  // o "Pular" leva para depois da abertura, já com o menu visível
  abertura.querySelector(".capa__pular")?.addEventListener("click", (e) => {
    e.preventDefault();
    const st = tl.scrollTrigger;
    window.scrollTo({ top: st.end + 2, behavior: "auto" });
    document.getElementById("queridinhos").focus?.({ preventScroll: true });
  });

  window.addEventListener("load", () => ScrollTrigger.refresh());
}
