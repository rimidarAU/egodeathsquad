# knn24
The site at knn24.egodeathsquad.au. Plain files, no build step; GitHub Pages serves `main`.

- `/` KNN 24 NEWS
- `/tv/` the news picture on its own, for a television. Same hour, same script as `/`
- `/opinion/` KNN 24 OPINION, with Folio
- `/news/` only forwards to `/`

Shared by all three pages: `studio.css`, `intro.js`, `footage.js`, `titles.mp3`, `waiting-theme.mp3`, `places/`, the map and the icons.
Shared by `/` and `/tv/`: `broadcast.js`, `studio.js`, `script.js`, `marrow.js`, `finale.js`, `rupture.js`, `waking.js`.

- The script is worked out from the UTC hour, so every device has the same one. Changing any line reshuffles the rest of that day.
- When a file changes, raise its `?v=` tag on every page that loads it.
- Each page has a strict Content-Security-Policy: no inline scripts and no style attributes.
- The header, footer and frame are the same on `/` and `/opinion/`: change them together.
