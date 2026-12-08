# Birthday Surprise Website

Open the site through HTTPS when testing on a phone. Microphone access requires a secure context:
- Deploy to an HTTPS host (for example, GitHub Pages, Netlify or Vercel), then open the `https://` link in Chrome.
- On a computer, `http://localhost` is also treated as secure for local development.
- Opening `index.html` directly as a `file://` URL or using an ordinary `http://` website will not allow microphone access.
- When prompted, tap **Allow** for microphone permission. If permission was denied earlier, change the site's Microphone permission in Chrome settings and reload.

An internet connection is needed for the Google Fonts and the Three.js cake.

## Customise
Edit **`js/config.js`**: name, password, hint, photos and captions, balloon messages, letter, quiz, game icons and finale messages.

- Photos: drop your images in `assets/images/` and change the paths in `config.js` (jpg, png, webp or svg). Portrait or square works best.
- Music: leave `musicFile` empty for the built-in "Happy Birthday" melody, or put an mp3 in `assets/audio/` and set `musicFile: "assets/audio/music.mp3"`.
- Colours and fonts: the variables at the top of `css/style.css`.

## Flow
Gift, secret code, 3D cake, camera, balloons, polaroid wall, letter, quiz, flip-and-match game, finale.

## Structure
```
index.html
css/style.css
js/config.js   (edit me)
js/main.js
assets/images/ (placeholders, replace)
assets/audio/
```
