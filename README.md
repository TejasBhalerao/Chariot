# True Self

An interactive 3D chariot that shows the structure of the self, using the
chariot allegory of the Katha Upanishad (1.3.3–7).

**Try it:** https://tejasbhalerao.github.io/true-self/

Sit in the rider's seat, look down the road, and click each part of the chariot
to learn what it stands for:

| Part | Sanskrit | What it stands for |
| --- | --- | --- |
| Rider (you) | Atman | The Self, the witness |
| Chariot | Sharira | The body |
| Charioteer | Buddhi | Discernment, the intellect |
| Reins | Manas | The mind that links senses and intellect |
| Horses | Indriyas | The senses |
| Road | Vishaya | Objects of experience |
| Sun on the horizon | Moksha | Liberation, the destination |
| Turning wheels | Samsara | The loop of birth and rebirth |
| Whole scene | Brahm | The reality that pervades every part |

Available in English and Marathi, with a background music option.

## Run it on your computer

It is a static site with no build step. Clone it, serve the folder, and open it
in your browser:

```sh
git clone https://github.com/TejasBhalerao/true-self.git
cd true-self
python3 -m http.server 8001
# open http://localhost:8001/
```

Use port 8001. The API only accepts requests from that address. Like, share,
reflections and visit counts do not reach a server when you run it locally.

**Keys:** `R` returns to your seat, `M` switches the horses between controlled
and uncontrolled, `Esc` closes a lesson, and the arrow keys move through the
lessons.

## Contribute

We welcome improvements to the 3D scene, the lesson text, translations and
accessibility. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, then open an
issue or a draft pull request. The notes on design decisions are in
[NOTES.md](NOTES.md).

## Sources

The teachings are interpretive paraphrases of the Katha Upanishad, not a
scholarly edition. Check the verses against a translation you trust before you
rely on them. Source notes are in `reference/`.

## License

The code is released under the [MIT License](LICENSE).

The images, the 3D model, the audio narration and the text are not covered by
the MIT License. Ask before you reuse them.
