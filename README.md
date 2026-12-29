# True Self

True Self is an interactive 3D experiment that explains the structure of the
self, based on the Ratha Kalpana from the Katha Upanishad. Each part of the
chariot maps to a part of you and your world to help you better guide your
senses, control the mind, and awaken to liberation.

**Live site:** https://tejasbhalerao.github.io/true-self/

| Part of the chariot | Sanskrit | What it stands for |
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

## What you can do

- Click a part of the chariot to read its lesson, or press **Begin** for a
  guided journey with narration. English and Marathi are both available.
- Like the page, share it, or leave a reflection. A reflection needs a name
  and text.
- Keys: `R` returns to your seat, `Esc` closes a lesson, and the arrow keys
  change the speed and move the chariot sideways.

## Sources

- The Katha Upanishad, chariot passage, verses 1.3.3 to 1.3.9. The Sanskrit
  text is on [GRETIL](https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/html/sa_kathopaniSad.htm).
- Background on the allegory: [Rath Katha (Wikipedia)](https://en.wikipedia.org/wiki/Ratha_Kalpana).

The lessons are interpretive paraphrases, not a scholarly edition. Check the
verses against a translation you trust before you rely on them.

## Run it on your computer

It is a static site with no build step. Clone it, serve the folder, and open
it in your browser:

```sh
git clone https://github.com/TejasBhalerao/true-self.git
cd true-self
python3 -m http.server 8001
# open http://localhost:8001/
```

Use port 8001. The API only accepts requests from that address. Likes, shares,
reflections and visit counts do not reach a server when you run it locally.

## Contribute

We welcome improvements to the 3D scene, the lesson text, translations and
accessibility. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, then open an
issue or a draft pull request. Design decisions are in [NOTES.md](NOTES.md).

## License

The code is released under the [MIT License](LICENSE).

The images, the 3D model, the audio narration and the text are not covered by
the MIT License. Ask before you reuse them.

---

[Made with ❤ in NY by Tejas Bhalerao](https://github.com/TejasBhalerao/true-self)
