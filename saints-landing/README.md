# Saint's Cookies: landing page

Página única em HTML, CSS e JS puro. O pedido é montado na página e enviado pronto para o WhatsApp (`wa.me`), sem backend.

## Rodar localmente

O cardápio é carregado de `data/cardapio.json` via `fetch`, então a página precisa de um servidor (abrir o `index.html` direto do disco não carrega o cardápio):

```bash
cd saints-landing
py -m http.server 5173        # ou: npx serve .
# abrir http://127.0.0.1:5173
```

Hospedagem: qualquer host estático (Netlify, Vercel, Cloudflare Pages). Não há build.

## Onde mexer

| Quero mudar | Arquivo |
|---|---|
| Sabores, descrições, preços, pesos, alergênicos, esgotado | `data/cardapio.json` |
| Depoimentos (só reais, com autorização) | `data/feedbacks.json` |
| Número do WhatsApp | `js/pedido.js` (`WHATSAPP`), links em `index.html` e `js/cardapio.js` |
| Cores, fontes, raios, sombras | `css/tokens.css` |
| Textos das seções | `index.html` |

No `cardapio.json`:
- `preco: null` esconde o preço. Se todos os itens do pedido tiverem preço, a comanda mostra o valor estimado.
- `imagem: null` mostra o cookie vetorial da marca na cor de `cor` (`caramelo`, `canela` ou `chocolate`). Com foto, use o nome-base: `"imagem": "choc-belga"` carrega `assets/img/cookies/choc-belga-480.webp`, `-800.webp` e `-1200.webp`, com miniatura borrada em `assets/img/placeholder/choc-belga-tiny.webp` (blur-up automático).
- `destaque: true` coloca o sabor em "Os queridinhos" (os 3 primeiros) e na aba "Mais pedidos".
- `disponivel: false` mostra o cartão como "Esgotado hoje" com botão "Avise-me".

## Assets da marca

Os SVGs de `assets/logo/` e `assets/patterns/` foram extraídos do `images/Saint's - PDF vetor.pdf` (fundo removido e recortados no conteúdo) por `tools/build_assets.py`. Para refazer, primeiro converta o PDF em SVGs por página (em `images/svg/`) e rode:

```bash
python tools/build_assets.py ../images/svg assets
```

`assets/og-image.png` e `assets/favicon-512.png` foram gerados a partir de `tools/og.html` e `assets/logo/favicon.svg`.

## Pendências (precisam da Saint's)

1. **Fonte Rabert Conan** (`.woff2`/`.otf`) e licença web. Ao chegar: colocar em `assets/fonts/`, descomentar o `@font-face` em `css/tokens.css` e remover a DM Serif Display do `<link>` do Google Fonts no `index.html`.
2. **Cardápio real**: os 9 sabores e kits atuais são exemplos plausíveis, não o cardápio da loja. Preços e alergênicos também.
3. **Fotos** de cada sabor (1:1 ou 4:5, luz quente, fundo da paleta) e uma foto macro para o hero. Hoje o hero e os cartões usam o cookie vetorial do manual.
4. **Confirmar o WhatsApp** `5581998022315` (é o da bio do Instagram).
5. **Textos**: "Sobre" é provisório; tempos e temperaturas de "Como aquecer" precisam ser confirmados; horários e áreas de entrega não estão na página.
6. **Depoimentos reais** para `data/feedbacks.json`. Enquanto estiver vazio, a seção convida a ver os destaques do Instagram.
7. Regras de pedido (mínimo, antecedência, frete, pagamento) e domínio. Trocar o `og:image` por URL absoluta quando houver domínio.
8. Bastidores e galeria de eventos ficaram de fora por falta de fotos.

## Checklist técnico

- Preloader com saída garantida em 4 s; abertura com scroll (GSAP + ScrollTrigger via CDN), link "Pular abertura" e `prefers-reduced-motion` (mostra o hero direto).
- Abas no padrão WAI-ARIA (setas, Home/End), folha de detalhes em `<dialog>`, carrinho em `sessionStorage`.
- Validação: mínimo 1 cookie, nome, e endereço quando for entrega. Mensagem limitada a cerca de 1.800 caracteres.
- Testado em Edge (Chromium) a 390 × 844 e 1440 × 900. **Ainda falta** testar em iOS Safari, Android real e rodar o Lighthouse.
