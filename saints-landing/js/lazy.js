// Lazy loading com blur-up: a miniatura borrada "assenta" na versão final ao chegar perto da tela.

let observador = null;

function carregar(img) {
  const full = new Image();
  full.sizes = img.sizes;
  if (img.dataset.srcset) full.srcset = img.dataset.srcset;
  full.src = img.dataset.src;
  full.decode()
    .then(() => {
      img.src = full.currentSrc || full.src;
      if (img.dataset.srcset) img.srcset = img.dataset.srcset;
      img.classList.add("is-loaded");
    })
    .catch(() => img.classList.add("is-error"));
}

export function observarLazy(raiz = document) {
  const imgs = raiz.querySelectorAll("img.lazy:not(.is-loaded)");
  if (!("IntersectionObserver" in window)) {
    imgs.forEach(carregar);
    return;
  }
  observador ??= new IntersectionObserver((entradas, obs) => {
    entradas.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      carregar(target);
      obs.unobserve(target);
    });
  }, { rootMargin: "300px 0px" });
  imgs.forEach((i) => observador.observe(i));
}
