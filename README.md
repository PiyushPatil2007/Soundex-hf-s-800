# SOUNDEX — Music Player HF-S 800

An animated, scroll-driven product page for a retro-futuristic transparent cassette player, built with HTML, CSS and vanilla JavaScript.

## Features

- Loading screen and product scan-in intro
- Real-time 3D cassette player (Three.js) with mouse response, opening door and spinning reels
- Canvas audio-waveform animation with a moving playhead (visual only, no sound)
- Scroll-controlled exploded view with six separate layers
- Oversized condensed headlines and an orange "Buy Now" poster section
- Responsive layouts, reduced-motion support and a fallback when WebGL is unavailable

## Run it

Open `index.html` in a browser, or use the **Live Server** extension in VS Code. No build step or install is needed.

## Project structure

| File | Purpose |
| --- | --- |
| `index.html` | Page structure |
| `styles.css` | Main layout and styling |
| `script.js` | Intro, scroll animations, waveform and controls |
| `product3d.js` | 3D player model |
| `fx.js`, `fx.css` | Lighting details, cursor ring and layered fallback |
| `assets/` | Images, textures, font and Three.js |

## Configuration

Set `PURCHASE_URL` at the top of `script.js` to link the Buy Now button to a real store. Until then it shows a placeholder notice. There is no checkout or payment system.

## Credits

- This is a front-end recreation made from reference images and video. The visual design and product artwork are not my original work; the cassette label carries **Zajno** (zajno.com) branding. All rights to them remain with their owners. This project is not affiliated with or endorsed by them.
- [Three.js](https://threejs.org) r149, MIT License
- [Barlow Condensed](https://fonts.google.com/specimen/Barlow+Condensed), SIL Open Font License
