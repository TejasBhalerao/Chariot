# True Self

An interactive 3D chariot that explains the structure of the self, based on the
Ratha Kalpana (the chariot allegory) in the Katha Upanishad (1.3.3–7).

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
| Whole scene | Brahm | The reality that pervades every part |

Live site: https://tejasbhalerao.github.io/Chariot/

## Run it locally

The site is static files with no build step. Three.js loads from a CDN.
ES modules do not load from `file://`, so serve the folder:

```sh
git clone https://github.com/TejasBhalerao/Chariot.git
cd Chariot
python3 -m http.server 8001
# open http://localhost:8001/
```

Use port 8001. The API functions only accept requests from
`http://localhost:8001`.

Running locally, the like, share, comment and telemetry features do not reach
a server. Those features need the Vercel functions in `api/` and an Upstash
Redis store (see below).

## Controls

- Drag to look around, scroll to zoom.
- Click any part of the chariot, horses, road, sun or wheels to open its lesson.
- The bottom bar, or `←` / `→`, steps through the lessons in order.
- `R` returns to the rider's seat. `M` switches between the controlled and
  uncontrolled modes of the horses. `Esc` closes a lesson.

## Project layout

```
index.html        page shell and UI markup
css/              styles: page layout, bottom bar
js/app.js         UI wiring: journey, lesson card, keyboard
js/scene.js       three.js scene: chariot, horses, road, lighting, camera
js/chariot.js     chariot, horse and driver models
js/dock.js        the bottom bar
js/content.js     lesson text (English); js/content-mr.js for Marathi
js/i18n.js        interface strings (English and Marathi)
js/tour-script*.js  tour narration text
js/like.js, share.js, comments.js, track.js  client side of the features
api/              Vercel functions: like, share, comments, telemetry
audio/            background music and tour narration (English and Marathi)
images/           textures and the 3D model
reference/        the first single-file prototype and source notes
```

`NOTES.md` holds the working notes on decisions and open items. Read it before
a larger change.

## Backend (optional locally)

The `api/` functions use Upstash Redis through Vercel. They read `REDIS_URL`,
and `STATS_TOKEN` and `LIKE_RESET_TOKEN` for the protected endpoints. Never
commit these values. Set them in the Vercel project's environment settings.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Content

The teachings are interpretive paraphrases, not a scholarly edition. Check
verses against a translation you trust before you rely on them or change them.

## Hosting

GitHub Pages serves the `main` branch as plain static files. The `api/`
functions run on Vercel, so the live site needs both.

## License

The code (HTML, CSS, JavaScript and the API functions) is released under the
[MIT License](LICENSE).

The images, 3D model, audio narration and the Marathi and English text are not
covered by the MIT License. Their terms are not set yet, so ask before you reuse
them.
