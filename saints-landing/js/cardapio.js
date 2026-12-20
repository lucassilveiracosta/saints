// Cardápio em abas (padrão WAI-ARIA), cartões, folha de detalhes, ranking "Os queridinhos"
// e o mini-cookie que voa até o pedido.

import { alterarQtd } from "./pedido.js";
import { observarLazy } from "./lazy.js";

const JANELA = { chocolate: "var(--sc-caramelo)", caramelo: "var(--sc-chocolate)", canela: "var(--creme-tostado)" };
const GIROS = ["-12deg", "9deg", "-4deg", "15deg", "-18deg", "5deg"];
const reduzir = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

let dados = null;

export async function carregarCardapio() {
  const resp = await fetch("data/cardapio.json", { cache: "no-cache" });
  if (!resp.ok) throw new Error(`cardápio: ${resp.status}`);
  dados = await resp.json();
  return dados;
}

function el(tag, attrs = {}, texto) {
  const n = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => (k === "class" ? (n.className = v) : n.setAttribute(k, v)));
  if (texto != null) n.textContent = texto;
  return n;
}

function arte(c, i = 0) {
  if (c.imagem) {
    const base = `assets/img/cookies/${c.imagem}`;
    return Object.assign(el("img", {
      class: "lazy", alt: c.nome, width: "800", height: "600",
      src: `assets/img/placeholder/${c.imagem}-tiny.webp`,
      "data-src": `${base}-800.webp`,
      "data-srcset": `${base}-480.webp 480w, ${base}-800.webp 800w, ${base}-1200.webp 1200w`,
      sizes: "(max-width: 640px) 90vw, (max-width: 1040px) 45vw, 380px",
      loading: "lazy",
    }));
  }
  const s = el("span", { class: "cookie-arte", "aria-hidden": "true" });
  s.style.setProperty("--cor-cookie", `var(--sc-${c.cor || "caramelo"})`);
  s.style.setProperty("--giro", GIROS[i % GIROS.length]);
  return s;
}

/* ---------- mini-cookie que voa ---------- */
function voar(origem) {
  if (reduzir()) return;
  const flut = document.getElementById("flutuante");
  const pedirTopo = document.querySelector(".topo__pedir");
  const alvo = [flut, pedirTopo].find((a) => a && a.offsetParent !== null && getComputedStyle(a).display !== "none" && !a.classList.contains("is-oculto"));
  if (!alvo) return;
  const a = origem.getBoundingClientRect();
  const b = alvo.getBoundingClientRect();
  const viajante = el("span", { class: "cookie-viajante cookie-arte", "aria-hidden": "true" });
  document.body.append(viajante);
  const x0 = a.left + a.width / 2 - 22, y0 = a.top + a.height / 2 - 22;
  const x1 = b.left + 18 - 22 + 16, y1 = b.top + b.height / 2 - 22;
  const anim = viajante.animate([
    { transform: `translate(${x0}px, ${y0}px) scale(.6) rotate(0deg)` },
    { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - 120}px) scale(1.1) rotate(-160deg)`, offset: 0.5 },
    { transform: `translate(${x1}px, ${y1}px) scale(.5) rotate(-320deg)` },
  ], { duration: 720, easing: "cubic-bezier(.22,.8,.24,1)" });
  anim.onfinish = () => {
    viajante.remove();
    if (alvo === flut) { flut.classList.remove("is-pulo"); void flut.offsetWidth; flut.classList.add("is-pulo"); }
  };
}

function avisar(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("is-visivel");
  clearTimeout(avisar.timer);
  avisar.timer = setTimeout(() => t.classList.remove("is-visivel"), 2200);
}

function adicionar(c, qtd, origem) {
  alterarQtd(c.id, qtd);
  voar(origem);
  avisar(`${qtd}× ${c.nome} na sua caixa`);
}

function linkAviseMe(c) {
  const txt = encodeURIComponent(`Olá, Saint's Cookies! Quando o ${c.nome} voltar, me avisa? 🍪`);
  return `https://wa.me/5581998022315?text=${txt}`;
}

/* ---------- cartão ---------- */
function cartao(c, i) {
  const art = el("article", { class: `cartao${c.disponivel ? "" : " is-esgotado"}` });
  const janela = el("button", { class: "cartao__janela", type: "button", "aria-label": `Ver detalhes de ${c.nome}` });
  janela.style.setProperty("--janela", JANELA[c.cor] || JANELA.caramelo);
  janela.append(arte(c, i));
  janela.addEventListener("click", () => abrirFolha(c, i));
  art.append(janela);

  if (!c.disponivel) art.append(el("span", { class: "cartao__selo" }, "Esgotado hoje"));
  else if (c.destaque) art.append(el("span", { class: "cartao__selo" }, "Mais pedido"));

  const corpo = el("div", { class: "cartao__corpo" });
  corpo.append(el("h3", { class: "cartao__nome" }, c.nome), el("p", { class: "cartao__desc" }, c.descricao));
  const meta = el("p", { class: "cartao__meta" });
  if (c.preco) meta.append(el("span", { class: "cartao__preco" }, brl(c.preco)));
  if (c.peso) meta.append(el("span", { class: "cartao__peso" }, c.peso));
  corpo.append(meta);

  const acoes = el("div", { class: "cartao__acoes" });
  if (c.disponivel) {
    let qtd = 1;
    const box = el("span", { class: "qtd" });
    const menos = el("button", { type: "button", "aria-label": `Menos ${c.nome}` }, "−");
    const out = el("output", { "aria-live": "polite", "aria-label": "Quantidade" }, "1");
    const mais = el("button", { type: "button", "aria-label": `Mais ${c.nome}` }, "+");
    menos.addEventListener("click", () => { qtd = Math.max(1, qtd - 1); out.textContent = qtd; });
    mais.addEventListener("click", () => { qtd = Math.min(24, qtd + 1); out.textContent = qtd; });
    box.append(menos, out, mais);
    const add = el("button", { class: "botao", type: "button" }, "Quero o meu");
    add.addEventListener("click", () => { adicionar(c, qtd, add); qtd = 1; out.textContent = 1; });
    acoes.append(box, add);
  } else {
    acoes.append(Object.assign(el("a", { class: "botao botao--contorno", href: linkAviseMe(c), target: "_blank", rel: "noopener" }, "Avise-me")));
  }
  corpo.append(acoes);
  art.append(corpo);
  return art;
}

/* ---------- folha de detalhes ---------- */
function abrirFolha(c, i) {
  const folha = document.getElementById("folha");
  const artEl = document.getElementById("folha-arte");
  artEl.replaceChildren(arte(c, i));
  document.getElementById("folha-titulo").textContent = c.nome;
  document.getElementById("folha-descricao").textContent = c.descricao;
  document.getElementById("folha-ingredientes").textContent = c.ingredientes || "A confirmar.";
  document.getElementById("folha-alergenicos").textContent = c.alergenicos || "A confirmar.";
  const acoes = document.getElementById("folha-acoes");
  if (c.disponivel) {
    const b = el("button", { class: "botao", type: "button" }, "Adicionar 1 ao pedido");
    b.addEventListener("click", () => { adicionar(c, 1, b); folha.close(); });
    acoes.replaceChildren(b);
  } else {
    acoes.replaceChildren(el("a", { class: "botao botao--contorno", href: linkAviseMe(c), target: "_blank", rel: "noopener" }, "Avise-me quando voltar"));
  }
  observarLazy(artEl);
  folha.showModal();
}

function prepararFolha() {
  const folha = document.getElementById("folha");
  folha.addEventListener("click", (e) => {
    if (e.target === folha || e.target.closest("[data-fechar]")) folha.close();
  });
}

/* ---------- abas ---------- */
function itensDaCategoria(cat) {
  if (cat.filtro === "destaque") return dados.cookies.filter((c) => c.destaque);
  return dados.cookies.filter((c) => c.categoria === cat.id);
}

function mostrarCategoria(cat) {
  const grade = document.getElementById("grade");
  const painel = document.getElementById("painel");
  painel.setAttribute("aria-labelledby", `aba-${cat.id}`);
  if (cat.especial) {
    const bloco = el("div", { class: "bloco-personalizado" });
    bloco.append(
      el("h3", {}, "Sabor, tamanho e caixa do seu jeito."),
      el("p", {}, "Mini cookies, logo da sua empresa na embalagem, sabor criado para a sua festa. Conte nas observações do pedido ou veja as encomendas para eventos."),
    );
    const a = el("a", { class: "botao botao--creme", href: "#personalizado" }, "Ver encomendas e eventos");
    bloco.append(a);
    grade.replaceChildren(bloco);
    return;
  }
  const cartoes = itensDaCategoria(cat).map(cartao);
  grade.replaceChildren(...cartoes);
  observarLazy(grade);
  if (!reduzir()) {
    cartoes.forEach((c, i) => c.animate(
      [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }],
      { duration: 380, delay: i * 60, easing: "cubic-bezier(.22,.8,.24,1)", fill: "backwards" },
    ));
  }
}

function montarAbas() {
  const lista = document.getElementById("abas");
  const abas = dados.categorias.map((cat, i) => {
    const b = el("button", {
      class: "aba", role: "tab", id: `aba-${cat.id}`, type: "button",
      "aria-selected": i === 0 ? "true" : "false", "aria-controls": "painel", tabindex: i === 0 ? "0" : "-1",
    });
    if (cat.especial) {
      b.insertAdjacentHTML("afterbegin", '<svg class="aba__icone" aria-hidden="true"><use href="#i-caixa"/></svg>');
    }
    b.append(document.createTextNode(cat.nome));
    b.addEventListener("click", () => selecionar(i));
    return b;
  });
  lista.replaceChildren(...abas);

  function selecionar(i, focar = false) {
    abas.forEach((a, j) => {
      a.setAttribute("aria-selected", String(i === j));
      a.tabIndex = i === j ? 0 : -1;
    });
    if (focar) abas[i].focus({ preventScroll: true });
    // rola só a fileira de abas (nunca a página)
    lista.scrollTo({ left: abas[i].offsetLeft - lista.offsetLeft - 16, behavior: reduzir() ? "auto" : "smooth" });
    mostrarCategoria(dados.categorias[i]);
  }

  lista.addEventListener("keydown", (e) => {
    const atual = abas.findIndex((a) => a.getAttribute("aria-selected") === "true");
    const mapa = { ArrowRight: atual + 1, ArrowLeft: atual - 1, Home: 0, End: abas.length - 1 };
    if (!(e.key in mapa)) return;
    e.preventDefault();
    selecionar((mapa[e.key] + abas.length) % abas.length, true);
  });

  selecionar(0);
}

/* ---------- ranking "Os queridinhos" ---------- */
function montarRanking() {
  const ol = document.getElementById("ranking");
  const top = dados.cookies.filter((c) => c.destaque && c.disponivel).slice(0, 3);
  ol.replaceChildren(...top.map((c, i) => {
    const li = el("li", { class: "ranking__item" });
    const pos = el("span", { class: "ranking__pos", "aria-hidden": "true" });
    pos.innerHTML = `${i + 1}<sup>º</sup>`;
    const nome = el("h3", { class: "ranking__nome" }, c.nome);
    const desc = el("p", { class: "ranking__desc" }, c.descricao);
    const acao = el("div", { class: "ranking__acao" });
    const add = el("button", { class: "botao botao--contorno", type: "button" }, "Quero o meu");
    add.addEventListener("click", () => adicionar(c, 1, add));
    if (c.peso) acao.append(add, el("span", { class: "ranking__peso" }, c.peso));
    else acao.append(add);
    const ilustr = el("span", { class: "ranking__arte", "aria-hidden": "true" });
    ilustr.style.setProperty("--giro", GIROS[(i + 2) % GIROS.length]);
    ilustr.append(arte(c, i));
    li.append(pos, nome, desc, acao, ilustr);
    return li;
  }));
}

export function iniciarCardapio() {
  prepararFolha();
  montarAbas();
  montarRanking();
}

export function falhaCardapio(tentar) {
  const grade = document.getElementById("grade");
  const box = el("div", { class: "falha" });
  box.append(el("p", {}, "Não conseguimos carregar o cardápio agora."));
  const b = el("button", { class: "botao", type: "button" }, "Tentar de novo");
  b.addEventListener("click", tentar);
  const w = el("a", { class: "botao botao--contorno", href: "https://wa.me/5581998022315", target: "_blank", rel: "noopener" }, "Pedir direto no WhatsApp");
  box.append(b, w);
  grade.replaceChildren(box);
  document.getElementById("ranking").replaceChildren();
}
