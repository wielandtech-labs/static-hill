# Static Hill

An explorable, abandoned radio station: six hand-drawn SVG rooms and a sound
engine synthesized live with the Web Audio API. No build step, no dependencies,
no network requests.

## Run

    python3 -m http.server 8000    # then open http://localhost:8000

(ES modules need http://, so opening index.html from disk won't work.)

## Add your own music

Drop audio files into `tracks/` and list them in `tracks/tracks.json`:

    [{ "title": "My song", "file": "my-song.mp3" }]

They appear first on the reel-to-reel deck in the Archive.

## Layout

- `js/audio.js`  engine: buses, generative sequencer, stations, tapes, effects
- `js/rooms.js`  one object per room: `svg(S)` markup and `mount(api)` behavior
- `js/main.js`   state (localStorage), navigation, input, the on-air check

Spoilers: the breaker sequence is pinned up in the Archive; the right breakers
power the antenna; the roof shows the frequency; holding it on the Studio A
dial puts the station back on the air.
