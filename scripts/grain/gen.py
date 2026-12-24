# Génère _grain.scss à partir des ajustements (light-a, dark-a, light-b)
# Usage : python gen.py <opacité light-a> <opacité dark-a> <opacité light-b> <sortie>
import json, sys

grain_opacity = {"light-a": sys.argv[1], "dark-a": sys.argv[2], "light-b": sys.argv[3]}
out = sys.argv[4]
NOISE = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='256' height='256'%3E"
         "%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E"
         "%3CfeColorMatrix values='0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 0 1'/%3E"
         "%3CfeComponentTransfer%3E%3CfeFuncR type='linear' slope='2' intercept='-0.5'/%3E%3CfeFuncG type='linear' slope='2' intercept='-0.5'/%3E%3CfeFuncB type='linear' slope='2' intercept='-0.5'/%3E%3C/feComponentTransfer%3E"
         "%3C/filter%3E"
         "%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")

# Tuile hébergée dans les assets Webflow (source : webflow/grain-tile.png du dépôt)
TILE = "https://cdn.prod.website-files.com/6b2bdb2aec4fb91e08c0818d/6b2c55b41d23febf5e944967_grain-tile.png"
HEAD = """// Fonds « grain » en CSS : remplacent les images floues (Grain light A, dark A,
// light B) de l'accueil et du footer, qui pixelisaient.
// Les dégradés sont ajustés numériquement sur les images d'origine (écart moyen
// < 2,5/255) : pile d'ellipses radiales + couleur de fond, puis un grain animé (tuile PNG).
// Fichier généré par un script d'ajustement : modifier les couleurs à la main
// casserait la correspondance avec la maquette.
//
// STRUCTURE (Webflow) : un div avec la classe bg_image, à la place de l'image
//   <div class="bg_image" data-grain="light-a | dark-a | light-b"></div>
// OPTION : data-grain-crop="…" → cadrage de la maquette (voir _grain-crops.scss).
// Le parent doit être en position relative + overflow hidden (déjà le cas des
// section-box et home-facility_visual).
//
// Sans cadrage, le ::before reproduit object-fit: cover sur le ratio de l'image
// d'origine (1344 × 1800) grâce aux unités de container query.

[data-grain] {
  position: absolute;
  inset: 0;
  overflow: hidden;
  container-type: size;
  pointer-events: none;
}

[data-grain]::before {
  content: "";
  position: absolute;
  left: var(--grain-left, 50%);
  top: var(--grain-top, 50%);
  width: var(--grain-w, max(100cqw, 100cqh * 1344 / 1800));
  height: var(--grain-h, max(100cqh, 100cqw * 1800 / 1344));
  translate: var(--grain-shift, -50% -50%);
  // Miroir horizontal pour certains cadrages (rotate, car scale sert au survol)
  rotate: var(--grain-flip, none);
  background: var(--grain-bg);
}

// Grain : tuile PNG de bruit (noir/blanc semi-transparents, 128 px, assets Webflow) en
// surimpression. Le calque déborde de 64 px et saute de position environ 25 fois
// par seconde : déplacement composité par le GPU, sans recalcul ni flash.
[data-grain]::after {
  content: "";
  position: absolute;
  inset: -64px;
  background-image: url("__TILE__");
  background-size: 128px 128px;
  opacity: var(--grain-opacity, 0.2);
  will-change: transform;
  animation: grain-shift 0.4s steps(1) infinite;
}

@keyframes grain-shift {
  0% { transform: translate3d(0, 0, 0); }
  10% { transform: translate3d(-23px, 41px, 0); }
  20% { transform: translate3d(37px, -12px, 0); }
  30% { transform: translate3d(-51px, -33px, 0); }
  40% { transform: translate3d(14px, 58px, 0); }
  50% { transform: translate3d(49px, 21px, 0); }
  60% { transform: translate3d(-8px, -55px, 0); }
  70% { transform: translate3d(-42px, 9px, 0); }
  80% { transform: translate3d(28px, -44px, 0); }
  90% { transform: translate3d(-17px, 26px, 0); }
}

@media (prefers-reduced-motion: reduce) {
  [data-grain]::after {
    animation: none;
  }
}
""".replace("__TILE__", TILE)

parts = [HEAD]
for key in ["light-a", "dark-a", "light-b"]:
    d = json.load(open(f"{key}.json"))
    import re
    def hex8(m):
        r, g, b, a = int(m[1]), int(m[2]), int(m[3]), float(m[4])
        return "#%02x%02x%02x%02x" % (r, g, b, round(a * 255))
    layers = ",\n    ".join(re.sub(r"rgba\((\d+), (\d+), (\d+), ([\d.]+)\)", hex8, l) for l in d["layers"])
    parts.append(f"""
[data-grain="{key}"] {{
  --grain-opacity: {grain_opacity[key]};
  --grain-bg:
    {layers},
    {d["base"]};
}}
""")
open(out, "w").write("".join(parts))
print(out, sum(len(p) for p in parts), "octets")
