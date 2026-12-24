# Fonds grain (dégradés CSS)

Les fonds `data-grain` (light-a, dark-a, light-b) imitent les images floues
« Grain » de la maquette. Ils sont calculés, pas dessinés à la main.

- `fit.py <image> <itérations> <sortie.json> 4 5` : ajuste 20 ellipses radiales
  sur une image d'origine (Python avec numpy, scipy, pillow).
- `gen.py <op. light-a> <op. dark-a> <op. light-b> <sortie.scss>` : écrit
  `src/styles/_grain.scss` à partir des JSON (opacités du grain : 0.03 0.045 0.03).
  À lancer depuis ce dossier.
- `make-tile.py` : régénère `webflow/grain-tile.png` (tuile de grain, hébergée
  dans les assets Webflow ; son URL est dans `gen.py`).

Après une modification : `npm run build`, puis recoller
`webflow/global-styles-embed.html` dans l'embed du composant Global Styles.
