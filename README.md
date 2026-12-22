# Chariot of the Self

An interactive 3D learning tool that reads the human and the world through the
chariot metaphor of the Katha Upanishad (1.3.3–7).

| Chariot part | Sanskrit | Meaning in the tool |
| --- | --- | --- |
| Rider (you) | Atman | The Self, the witness |
| Chariot | Sharira | The body |
| Charioteer | Buddhi | Discernment, the intellect |
| Reins | Manas | The mind that links senses and intellect |
| Horses | Indriyas | The senses |
| Road | Vishaya | Objects of experience, the terrain |
| Sun on the horizon | Moksha | Liberation, the destination |
| Turning wheels | Samsara | The loop of birth and rebirth |
| Whole scene | Brahman | The reality that pervades every part |

## Run it

It is a static site with no build step. Three.js is loaded from a CDN.

ES modules do not load from `file://`, so serve the folder:

```sh
git clone https://github.com/TejasBhalerao/Chariot.git
cd Chariot
python3 -m http.server 8000
# open http://localhost:8000
```

## Controls

- **Landing view**: you sit on the chariot and look down the road, as the rider.
- **Drag** to look around, **scroll** to zoom.
- **Click** any part of the chariot, horses, road, sun or wheels to open its lesson.
- **Journey list** (top left) walks the lessons in order. `←` / `→` step through them.
- **Reset to my POV** (bottom right, or `R`) returns to the rider's seat.
- **Mode**: *Controlled Mind* keeps the horses steady; *Uncontrolled Senses* (`M`) lets them bolt.
- **Pause** (`P`) freezes the journey.
- **Reveal Brahman** (`B`) lights every surface with the same glow.
- **Light / dark** (top right, or `T`) switches the scene from golden hour to night. The Moksha sun stays lit.

## Project layout

```
index.html           page shell and UI markup
css/styles.css       layout, light/dark theme, responsive rules
js/app.js            UI wiring: journey list, lesson card, keyboard, theme
js/scene.js          three.js scene: chariot, horses, road, lighting, camera flights
js/content.js        lesson text (teachings, human and world lenses, quotes, reflections)
reference/           the original single-file prototype, kept for reference
```

## Notes

- Teachings are interpretive paraphrases, not a scholarly edition. Check the
  verses against a translation you trust before relying on them.
- Designs: a Figma file is planned for v2 and is not used yet.

## Hosting

GitHub repository `Chariot`. The site can later be published with GitHub Pages
from the `main` branch, since it is plain static files.
