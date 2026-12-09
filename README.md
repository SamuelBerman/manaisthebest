# Mana is the best 🍵

A very official, extremely scientific, totally unbiased website. 🐨

Lives at **https://samuelberman.github.io/manaisthebest/** once GitHub Pages is switched on.

## Publish it

1. Push this repo to GitHub.
2. In the repo, open **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, pick **main** and **/ (root)**, and save.
3. Give it a minute or two, then open the link above.

## Make it yours

It's plain HTML, CSS and JavaScript, with no build step. Edit a file, push, and you're done.

- **All the words** are in `index.html`. The love letter is near the bottom (search for "Dear Macha"). It's signed "your biggest fan", so swap in your own name if you like.
- **Fortunes**: the `FORTUNES`, `ITEMS`, `COLORS`, `LOVE` and `HUGS` lists in `assets/js/main.js`.
- **A photo on the player card**: save a picture as `assets/img/mana.jpg`, then in `index.html` replace the `<span class="mascot">…</span>` block with `<img src="assets/img/mana.jpg" alt="Mana">`. A comment marks the spot.
- **Colors** are CSS variables at the top of `assets/css/style.css`.

## Preview on your computer

From this folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Good to know

- The magic mirror only turns on the front camera after a tap. It shows the video on the page and never saves or sends anything. If the camera is blocked, it shows a sweet message instead.
- The page asks search engines not to list it (`noindex`), but anyone with the link can open it.
- If "reduce motion" is turned on, the falling petals and scroll effects are switched off.
