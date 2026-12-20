// Preloader "cookie assando": carrega só o essencial da abertura e sai em no máximo 4 s.

const CRITICOS = [
  "assets/logo/logo-principal-chocolate-bg.svg",
  "assets/logo/cookie-unico.svg",
  "assets/logo/logo-horizontal-caramelo.svg",
];
const LIMITE_MS = 4000;

export function iniciarPreloader() {
  const el = document.getElementById("preloader");
  const fill = document.getElementById("load-fill");
  const pct = document.getElementById("load-pct");

  return new Promise((resolve) => {
    const tarefas = CRITICOS.map((src) => new Promise((ok) => {
      const img = new Image();
      img.onload = img.onerror = ok;
      img.src = src;
    }));
    if (document.fonts?.ready) tarefas.push(document.fonts.ready.catch(() => {}));

    const total = tarefas.length;
    let feitas = 0;
    let encerrado = false;

    const atualizar = () => {
      const p = Math.round((feitas / total) * 100);
      pct.textContent = p;
      fill.style.setProperty("--falta", `${100 - p}%`);
    };

    const encerrar = () => {
      if (encerrado) return;
      encerrado = true;
      pct.textContent = 100;
      fill.style.setProperty("--falta", "0%");
      setTimeout(() => {
        el.classList.add("is-pronto");
        document.body.classList.remove("is-loading");
        el.setAttribute("aria-hidden", "true");
        resolve();
      }, 320);
    };

    tarefas.forEach((t) => t.then(() => { feitas++; atualizar(); if (feitas === total) encerrar(); }));
    setTimeout(encerrar, LIMITE_MS); // nunca prender quem chegou
  });
}
