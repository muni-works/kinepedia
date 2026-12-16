# reel

The launch hype reel, made from the built site. Every frame is rendered by headless Chrome (Playwright, your installed
Chrome) from `dist/`, so the photos, names, prices and counts are the site's own. Nothing here is part of the site build.

v3 (current): built product cards, hard cuts on a 90 bpm grid (one beat = 20 frames at 30 fps), 32 s, 1080x1920.

```bash
npm run build && (cd dist && python3 -m http.server 4400 --bind 127.0.0.1 &)
cd reel
uvx --with playwright python extract.py           # photos, makers, names, prices -> products.json
uvx --with numpy python music3.py audio/temp3.wav # synthesized temp track (swap for a real one)
uvx --with playwright python reel3.py              # frames -> frames/seq3/ (about a minute)
SEQ=seq3 AUDIO=audio/temp3.wav OUT=kinepedia-reel-v3 ./cut.sh   # -> exports/, -14 LUFS, -1.5 dBTP
```

- `reel3.py`: the shot list, in beats. `stage.js`: layouts and motion (product card, counter grid, hook, price slam,
  type, end card). `fx.js`: effects for the two real-site shots (supply chain draw, /build/ total) and the v1/v2 drafts.
- The counts on the grid cards (103 robots, 42 hands …) are typed in `reel3.py`; update them after data changes.
- A shot shorter than 10 frames shows its price as is: a counter that can't finish would show a wrong figure.
- `reel.py` / `reel2.py` with `music.py` / `music2.py` are drafts 1 and 2, kept for reference.
- Frames, audio, exports and `products.json` are generated and ignored.
