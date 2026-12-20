// Orquestra: preloader → abertura; cardápio e pedido carregam em paralelo.

import { iniciarPreloader } from "./preloader.js";
import { iniciarIntro } from "./intro-scroll.js";
import { carregarCardapio, iniciarCardapio, falhaCardapio } from "./cardapio.js";
import { iniciarPedido } from "./pedido.js";
import { observarLazy } from "./lazy.js";

async function cardapio() {
  try {
    const dados = await carregarCardapio();
    iniciarPedido(dados.cookies);
    iniciarCardapio();
  } catch (e) {
    console.error(e);
    falhaCardapio(cardapio);
  }
}

async function feedbacks() {
  try {
    const r = await fetch("data/feedbacks.json", { cache: "no-cache" });
    const { feedbacks: lista = [] } = await r.json();
    if (!lista.length) return; // sem depoimentos reais: fica o convite para o Instagram
    const ul = document.createElement("ul");
    ul.className = "depoimentos";
    lista.forEach((f) => {
      const li = document.createElement("li");
      li.className = "depoimento";
      const q = document.createElement("blockquote");
      q.textContent = f.texto;
      const ft = document.createElement("footer");
      ft.textContent = [f.nome, f.bairro, f.pedido].filter(Boolean).join(", ");
      li.append(q, ft);
      ul.append(li);
    });
    document.getElementById("feedbacks-conteudo").append(ul);
  } catch { /* mantém o convite */ }
}

function navegacaoAtiva() {
  const links = [...document.querySelectorAll(".topo__nav a[href^='#']")];
  const alvos = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  const io = new IntersectionObserver((entradas) => {
    entradas.forEach((en) => {
      if (!en.isIntersecting) return;
      links.forEach((a) => a.setAttribute("aria-current", String(a.getAttribute("href") === `#${en.target.id}`)));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  alvos.forEach((s) => io.observe(s));
}

function botaoFlutuante() {
  const flut = document.getElementById("flutuante");
  const vis = { abertura: true, pedido: false };
  const atualizar = () => flut.classList.toggle("is-oculto", vis.abertura || vis.pedido);
  const io = new IntersectionObserver((entradas) => {
    entradas.forEach((en) => { vis[en.target.dataset.flut] = en.isIntersecting; });
    atualizar();
  }, { threshold: 0.15 });
  const ab = document.querySelector(".abertura");
  const pe = document.getElementById("pedido");
  ab.dataset.flut = "abertura";
  pe.dataset.flut = "pedido";
  io.observe(ab);
  io.observe(pe);
  atualizar();
}

cardapio();
feedbacks();
navegacaoAtiva();
botaoFlutuante();
observarLazy();

iniciarPreloader().then(iniciarIntro);
