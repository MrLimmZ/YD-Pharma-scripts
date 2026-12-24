# Génère webflow/grain-tile.png : tuile de bruit 128 px (PNG à palette,
# noir/blanc × 4 niveaux d'alpha). À réimporter dans les assets Webflow si modifiée.
import numpy as np
from PIL import Image

rng = np.random.default_rng(7)
N = 128
q = np.clip(np.round(rng.normal(0, 1, (N, N)) * 1.3), -4, 4).astype(int)
pal = [((0, 0, 0) if v < 0 else (255, 255, 255), round(abs(v) / 4 * 255)) for v in range(-4, 5)]
im = Image.fromarray((q + 4).astype(np.uint8), mode="P")
im.putpalette([c for rgb, _ in pal for c in rgb] + [0] * (768 - 27))
im.save("webflow/grain-tile.png", optimize=True, transparency=bytes(a for _, a in pal))
