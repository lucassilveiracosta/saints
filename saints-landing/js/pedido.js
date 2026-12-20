// Carrinho, lista do formulário, comanda ao vivo e envio para o WhatsApp. Sem backend.

const WHATSAPP = "5581998022315"; // ← confirmar com a Saint's
const CHAVE = "sc-carrinho";
const LIMITE_MSG = 1800;

const carrinho = new Map(); // id -> { nome, qtd, preco }
const ouvintes = new Set();
let catalogo = [];

const $ = (s) => document.querySelector(s);
const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const totalItens = () => [...carrinho.values()].reduce((s, i) => s + i.qtd, 0);
export const qtdDe = (id) => carrinho.get(id)?.qtd ?? 0;
export const aoMudar = (fn) => ouvintes.add(fn);

function salvar() {
  try { sessionStorage.setItem(CHAVE, JSON.stringify([...carrinho])); } catch { /* modo privado */ }
}
function restaurar() {
  try {
    const dados = JSON.parse(sessionStorage.getItem(CHAVE) || "[]");
    dados.forEach(([id, item]) => { if (item?.qtd > 0) carrinho.set(id, item); });
  } catch { /* ignora */ }
}

export function alterarQtd(id, delta) {
  const info = catalogo.find((c) => c.id === id);
  if (!info) return;
  const nova = Math.max(0, Math.min(99, qtdDe(id) + delta));
  if (nova === 0) carrinho.delete(id);
  else carrinho.set(id, { nome: info.nome, qtd: nova, preco: info.preco });
  salvar();
  renderizar();
  ouvintes.forEach((fn) => fn());
}

function plural(n) { return `${n} cookie${n === 1 ? "" : "s"}`; }

function renderizar() {
  const total = totalItens();

  // contadores (menu e botão flutuante)
  document.querySelectorAll("[data-contador]").forEach((c) => {
    c.textContent = total;
    c.hidden = total === 0;
  });
  const flut = $("#flutuante");
  flut?.setAttribute("aria-label", total ? `Fazer pedido, ${plural(total)} na caixa` : "Fazer pedido");

  // lista do formulário
  document.querySelectorAll(".sabor").forEach((li) => {
    const q = qtdDe(li.dataset.id);
    li.querySelector("[data-qtd]").textContent = q;
    li.classList.toggle("tem-itens", q > 0);
  });

  // comanda
  const lista = $("#comanda-itens");
  lista.replaceChildren(...[...carrinho.values()].map((i) => {
    const li = document.createElement("li");
    li.innerHTML = `<span class="q">${i.qtd}×</span><span></span><span></span>`;
    li.children[1].textContent = i.nome;
    li.children[2].textContent = i.preco ? brl(i.preco * i.qtd) : "";
    return li;
  }));
  $("#comanda-vazia").hidden = total > 0;
  $("#comanda-total").textContent = plural(total);
  $("#limpar-pedido").hidden = total === 0;

  const itens = [...carrinho.values()];
  const temTodosPrecos = itens.length > 0 && itens.every((i) => typeof i.preco === "number" && i.preco > 0);
  const valor = $("#comanda-valor");
  valor.hidden = !temTodosPrecos;
  if (temTodosPrecos) valor.textContent = `Estimado: ${brl(itens.reduce((s, i) => s + i.preco * i.qtd, 0))}`;

  if (total > 0) $("#erro-itens").textContent = "";
}

function montarLista() {
  const ul = $("#lista-sabores");
  ul.replaceChildren(...catalogo.filter((c) => c.disponivel).map((c) => {
    const li = document.createElement("li");
    li.className = "sabor";
    li.dataset.id = c.id;
    li.innerHTML = `
      <span class="cookie-arte" style="--cor-cookie: var(--sc-${c.cor || "caramelo"})" aria-hidden="true"></span>
      <span class="sabor__nome"></span>
      <span class="qtd">
        <button type="button" data-delta="-1"></button>
        <span data-qtd aria-live="polite">0</span>
        <button type="button" data-delta="1"></button>
      </span>`;
    const nome = li.querySelector(".sabor__nome");
    nome.textContent = c.nome;
    if (c.peso) { const s = document.createElement("small"); s.textContent = c.peso; nome.append(s); }
    const [menos, mais] = li.querySelectorAll("button");
    menos.textContent = "−"; mais.textContent = "+";
    menos.setAttribute("aria-label", `Tirar um ${c.nome}`);
    mais.setAttribute("aria-label", `Adicionar um ${c.nome}`);
    return li;
  }));
  ul.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-delta]");
    if (b) alterarQtd(b.closest(".sabor").dataset.id, Number(b.dataset.delta));
  });
}

function montarMensagem(d) {
  const itens = [...carrinho.values()].map((i) => `• ${i.qtd}x ${i.nome}`).join("\n");
  const total = totalItens();
  const dataBR = d.data ? d.data.split("-").reverse().join("/") : "";
  const linhas = (obs) => {
    const l = [
      "Olá, Saint's Cookies! 🍪 Quero fazer um pedido:",
      "", "*Cookies:*", itens, "",
      `*Total:* ${plural(total)}`,
      `*Nome:* ${d.nome.trim()}`,
      `*Tipo:* ${d.tipo}`,
    ];
    if (d.tipo === "Entrega" && d.endereco?.trim()) l.push(`*Endereço:* ${d.endereco.trim()}`);
    if (dataBR) l.push(`*Data desejada:* ${dataBR}`);
    if (obs) l.push(`*Observações:* ${obs}`);
    return l.join("\n");
  };
  let msg = linhas(d.obs?.trim());
  if (msg.length > LIMITE_MSG && d.obs) {
    const sobra = Math.max(0, d.obs.length - (msg.length - LIMITE_MSG) - 1);
    msg = linhas(`${d.obs.slice(0, sobra).trim()}…`);
  }
  return msg;
}

function erro(campo, msg) {
  const input = document.getElementById(`f-${campo}`);
  const alvo = document.getElementById(`erro-${campo}`);
  alvo.textContent = msg;
  input?.setAttribute("aria-invalid", msg ? "true" : "false");
  return !msg;
}

function validar(d) {
  let ok = true;
  if (totalItens() === 0) {
    $("#erro-itens").textContent = "Escolha pelo menos um cookie.";
    ok = false;
  }
  ok = erro("nome", d.nome?.trim() ? "" : "Diga seu nome para a gente saber de quem é a caixa.") && ok;
  if (d.tipo === "Entrega") {
    ok = erro("endereco", d.endereco?.trim() ? "" : "Para entrega, diga o bairro e o endereço.") && ok;
  } else erro("endereco", "");
  return ok;
}

export function iniciarPedido(cookies) {
  catalogo = cookies;
  restaurar();
  // remove do carrinho itens que saíram do cardápio
  [...carrinho.keys()].forEach((id) => { if (!catalogo.some((c) => c.id === id && c.disponivel)) carrinho.delete(id); });
  montarLista();
  renderizar();

  const form = $("#form-pedido");
  const campoEnd = $("#campo-endereco");
  const data = $("#f-data");
  const hoje = new Date();
  data.min = new Date(hoje.getTime() - hoje.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  form.addEventListener("change", (e) => {
    if (e.target.name === "tipo") campoEnd.hidden = e.target.value !== "Entrega";
  });

  // links "Montar uma encomenda" pré-selecionam o tipo
  document.querySelectorAll("[data-tipo]").forEach((a) => a.addEventListener("click", () => {
    const r = form.querySelector(`input[name="tipo"][value="${a.dataset.tipo}"]`);
    if (r) { r.checked = true; campoEnd.hidden = r.value !== "Entrega"; }
  }));

  $("#limpar-pedido").addEventListener("click", () => {
    carrinho.clear(); salvar(); renderizar(); ouvintes.forEach((fn) => fn());
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    if (!validar(d)) {
      const primeiro = totalItens() === 0 ? form.querySelector(".sabor button") : form.querySelector('[aria-invalid="true"]');
      primeiro?.focus();
      return;
    }
    const texto = encodeURIComponent(montarMensagem(d));
    window.open(`https://wa.me/${WHATSAPP}?text=${texto}`, "_blank", "noopener");
    const conf = $("#confirmacao");
    conf.textContent = "Pedido a caminho do nosso WhatsApp! 🤎 É só tocar em enviar por lá.";
    conf.hidden = false;
  });
}
