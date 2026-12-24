# Ajuste une pile de radial-gradient CSS (ellipses, couleur unie, alpha décroissant)
# sur une image floue. Modèle = exactement ce que fait le navigateur :
# stops linéaires en alpha, composition "over" en sRGB, couche 1 = dessus.
import sys, json
import numpy as np
from PIL import Image, ImageFilter
from scipy.optimize import least_squares

path, n_blobs, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
W, H = 60, 80
img = Image.open(path).convert("RGB")
img = img.filter(ImageFilter.GaussianBlur(12)).resize((W, H), Image.LANCZOS)
T = np.asarray(img, dtype=np.float64) / 255.0  # H,W,3
ys, xs = np.mgrid[0:H, 0:W]
X = (xs + 0.5) / W
Y = (ys + 0.5) / H

# profil d'alpha (stops à 0, 20 … 100 %) : courbe douce type smoothstep
STOP_T = np.array([0, .2, .4, .6, .8, 1.0])
STOP_A = np.array([1, .896, .648, .352, .104, 0])

COLS, ROWS = int(sys.argv[4]) if len(sys.argv) > 4 else 4, int(sys.argv[5]) if len(sys.argv) > 5 else 5

def render(p, n):
    out = np.broadcast_to(p[:3], (H, W, 3)).copy()
    blobs = p[3:].reshape(n, 8)
    for b in blobs[::-1]:  # du dessous vers le dessus
        cx, cy, rx, ry = b[:4]; c = b[4:7]; a = b[7]
        t = np.sqrt(((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2)
        al = a * np.interp(t, STOP_T, STOP_A)
        out = c * al[..., None] + out * (1 - al[..., None])
    return out

def resid(p, n):
    return (render(p, n) - T).ravel()

# départ : grille d'ellipses, chacune de la couleur de l'image sous son centre
init = [*T.reshape(-1, 3).mean(0)]
lo = [0, 0, 0]; hi = [1, 1, 1]
for j in range(ROWS):
    for i in range(COLS):
        cx, cy = (i + .5) / COLS, (j + .5) / ROWS
        c = T[min(H-1, int(cy*H)), min(W-1, int(cx*W))]
        init += [cx, cy, 1.4 / COLS, 1.4 / ROWS, *c, 0.85]
        lo += [-0.4, -0.4, 0.05, 0.05, 0, 0, 0, 0]
        hi += [1.4, 1.4, 1.6, 1.6, 1, 1, 1, 1]
n = COLS * ROWS
params = np.array(init)
res = least_squares(resid, params, args=(n,), bounds=(lo, hi), max_nfev=n_blobs, x_scale="jac", verbose=0)
params = res.x
rmse = np.sqrt(np.mean(res.fun ** 2)) * 255
print("final rmse (0-255)", rmse)
def rgba(c, a): return f"rgba({round(c[0]*255)}, {round(c[1]*255)}, {round(c[2]*255)}, {a:.3f})"
layers = []
for b in params[3:].reshape(n, 8):
    c = b[4:7]; a = b[7]
    if a < 0.01: continue
    stops = ", ".join(f"{rgba(c, a*sa)} {round(st*100)}%" for st, sa in zip(STOP_T, STOP_A))
    layers.append(f"radial-gradient({b[2]*100:.1f}% {b[3]*100:.1f}% at {b[0]*100:.1f}% {b[1]*100:.1f}%, {stops})")
base = params[:3]
json.dump({"layers": layers, "base": "#%02x%02x%02x" % tuple(round(v*255) for v in base), "rmse": rmse}, open(out, "w"), indent=1)
Image.fromarray((np.clip(render(params, n), 0, 1) * 255).astype(np.uint8)).resize((300, 400), Image.BICUBIC).save(out.replace(".json", "-model.png"))
