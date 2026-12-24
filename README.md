# Christmas Ukrainian

Offline web app: 25 spoken Ukrainian phrases for a family Christmas. Hear a phrase, say it, get 1 to 3 stars, then take a listening quiz. No Cyrillic on screen.

- No build step. `index.html` is the app, `phrases.js` the phrases, `match.js` the on-device sound matching, `audio.js` the clips (base64 MP3).
- Bump `VERSION` in `sw.js` on every release.
- Recordings are rated on the phone and never saved. In a browser tab, the browser's own speech recognition may be used, which can send audio to the browser maker.
- Audio: Piper `uk_UA-ukrainian_tts-medium` voices (CC0 dataset).
