import re, sys, os, pymupdf, numpy as np
SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(f"{OUT}/logo", exist_ok=True); os.makedirs(f"{OUT}/patterns", exist_ok=True)

def read(n):
    f = [x for x in os.listdir(SRC) if x.startswith(f"{n:02d}-")][0]
    return open(os.path.join(SRC, f), encoding="utf-8").read()

def strip_bg(svg):
    # remove o retângulo de fundo da prancheta
    return re.sub(r'<path transform="matrix\(1,0,0,-1,0,[\d.]+\)" d="M0 0H1200V[\d.]+H0Z" fill="#[0-9a-f]+"/>\n', "", svg, count=1)

def bbox(svg, scale=2):
    doc = pymupdf.open("svg", svg.encode())
    pix = doc[0].get_pixmap(matrix=pymupdf.Matrix(scale, scale), alpha=True)
    a = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.h, pix.w, pix.n)[:, :, 3]
    ys, xs = np.nonzero(a > 8)
    return xs.min()/scale, ys.min()/scale, (xs.max()+1)/scale, (ys.max()+1)/scale

def crop(svg, pad=0):
    ox, oy = [float(v) for v in re.search(r'viewBox="([-\d.]+) ([-\d.]+)', svg).groups()]
    x0, y0, x1, y1 = bbox(svg)
    x0 += ox; x1 += ox; y0 += oy; y1 += oy
    x0 -= pad; y0 -= pad; x1 += pad; y1 += pad
    w, h = x1-x0, y1-y0
    svg = re.sub(r'width="[\d.]+" height="[\d.]+" viewBox="[^"]+"',
                 f'width="{w:.2f}" height="{h:.2f}" viewBox="{x0:.2f} {y0:.2f} {w:.2f} {h:.2f}"', svg, count=1)
    return svg.replace(' xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape"', "")

def save(name, svg):
    open(f"{OUT}/{name}", "w", encoding="utf-8").write(svg); print(name, re.search(r'viewBox="([^"]+)"', svg).group(1))

# logos (fundo removido, recortados no conteúdo)
jobs = {
  "logo/logo-principal-caramelo.svg": 1,     # sobre creme
  "logo/logo-principal-creme.svg": 3,        # sobre caramelo/canela (tudo creme)
  "logo/logo-principal-chocolate-bg.svg": 4, # versão do manual para fundo chocolate (ícone caramelo)
  "logo/logo-horizontal-caramelo.svg": 13,
  "logo/logo-horizontal-creme.svg": 15,
  "logo/logo-complementar-caramelo.svg": 9,
  "logo/logo-alternativa-creme.svg": 7,
  "logo/icone-cookies-caramelo.svg": 17,
  "logo/icone-cookies-creme.svg": 19,
  "logo/logo-redonda-caramelo.svg": 21,
  "logo/logo-redonda-creme.svg": 23,         # para fundo canela
  "logo/logo-redonda-chocolate-bg.svg": 24,  # para fundo chocolate
}
for name, n in jobs.items():
    save(name, crop(strip_bg(read(n))))

# selo com fundo (favicon)
sel = crop(strip_bg(read(24)))
vb = [float(v) for v in re.search(r'viewBox="([^"]+)"', sel).group(1).split()]
side = vb[3] * 1.12; cx = vb[0] + vb[2]/2; cy = vb[1] + vb[3]/2
inner = re.search(r'<svg[^>]*>(.*)</svg>', sel, re.S).group(1)
fav = (f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="512" height="512" viewBox="{cx-side/2:.2f} {cy-side/2:.2f} {side:.2f} {side:.2f}">'
       f'<rect x="{cx-side/2:.2f}" y="{cy-side/2:.2f}" width="{side:.2f}" height="{side:.2f}" rx="{side*0.22:.2f}" fill="#612e15"/>{inner}</svg>')
save("logo/favicon.svg", fav)

# estampas completas (mantêm fundo)
save("patterns/estampa-tipografica.svg", read(26).replace(' xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape"', ""))
save("patterns/estampa-geometrica.svg", read(27).replace(' xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape"', ""))

# estampa C: ladrilho contínuo (sem fundo) extraído do <pattern> do PDF
p = read(25)
tile = re.search(r'(<g id="pattern_tile_2">.*?</g>\n)<pattern', p, re.S).group(1)
tile = re.sub(r'<clipPath id="clip_3">.*?</clipPath>\n', '', tile, flags=re.S).replace('<g clip-path="url(#clip_3)">', '<g>')
pat = re.search(r'<pattern id="pattern_2"[^>]*width="([\d.]+)" height="([\d.]+)">\n(<g transform="[^"]+">)', p)
w, h, gt = pat.group(1), pat.group(2), pat.group(3)
tile_svg = (f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{w}" height="{h}" viewBox="0 0 {w} {h}">\n'
            f'<defs>\n{tile}</defs>\n{gt}<use xlink:href="#pattern_tile_2"/></g>\n</svg>\n')
save("patterns/estampa-cookies-ladrilho.svg", tile_svg)

# um cookie isolado (com mordida) para ilustrações e o "mini-cookie" que voa
paths = re.findall(r'<path transform="matrix\(1.96208,0,0,-1.96208,991.7989,-2135.42\)" d="[^"]+" fill="#612e15"/>', tile)
one = (f'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="2600" viewBox="0 -2600 1200 2600">\n{paths[0]}\n</svg>')
one = one.replace('fill="#612e15"', 'fill="#000"')
save("logo/cookie-unico.svg", crop(one))
