# Christmas Ukrainian

Offline web app: 26 spoken Ukrainian phrases for a family Christmas. Hear a phrase, say it, get 1 to 3 stars, then take a listening quiz. No Cyrillic on screen.

Plain JavaScript, no build step.

- `index.html`, `app.css`, `app.js`: the app. `cards.js`: silent reading cards with spaced repetition. `data/cards.js`: their pictures and memory hooks. `data/phrases.js`: the phrases and credits.
- `audio/`: `<id>.mp3`, `<id>-2.mp3` (second voice, used in the quiz), `<id>-slow.mp3`.
- `ears/`: the rating. A small speech model turns a recording into sound features and `ears.js` compares them with every phrase. It runs in a worker on the phone; recordings are never uploaded or saved.
- `sw.js`: offline cache. Bump `CORE` on every release, and `HEAVY` only when `audio/`, `ears/` or `vendor/` change.
- `tools/files.py` rebuilds `files.json` (the offline file list). `tools/build_refs.mjs` rebuilds the reference sounds.

## Credits

- Speech model: encoder of OpenAI Whisper tiny (MIT), trimmed. Runtime: ONNX Runtime Web (MIT).
- Voices: Supertonic 3. Native-speaker recordings from Wikimedia Commons, trimmed and levelled, [CC BY 3.0 US](https://creativecommons.org/licenses/by/3.0/us/): `Uk-добрий день.ogg` (Association Shtooka, Світлана Чурак) and `Uk-привіт.ogg` (Галя Раптова, Nicolas Vion).
