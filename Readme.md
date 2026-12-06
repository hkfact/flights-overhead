# Flights Overhead

A small web app that shows live aircraft around your location on a radar-style map. Share your location, pick a search radius, and see nearby flights as dots. Hover a dot to see its details.

Flight data comes from the [OpenSky Network](https://opensky-network.org/) API, proxied through a small Cloudflare Worker. The front end is static and hosted on GitHub Pages.

## Features

- **Radar map**: you're at the centre, flights are plotted by their real distance and bearing, north up
- **Hover cards**: callsign, country, altitude, speed, heading and distance for each flight (tap to pin on touch screens)
- **Adjustable radius**: a 5–100 km slider, plus a number input that accepts any distance
- **Direction ticks**: airborne flights show a small tick pointing the way they're heading
- **Airborne vs. on-ground** flights are colour-coded
- **Light and dark mode** that follow your system setting

## Project structure

```
.
├── index.html   # page markup (radar SVG, radius controls)
├── style.css    # all styling
├── script.js    # geolocation, API calls, radar rendering, hover card
└── worker/
    └── worker.js  # Cloudflare Worker source (deployed separately on Cloudflare)
```

## Requirements

- A Cloudflare account (free tier is fine) to host the Worker
- A browser that supports the Geolocation API

## Setup

1. **Deploy the Worker**: in the Cloudflare dashboard, create a Worker named `flights-api` and paste in the contents of `worker/worker.js`. No keys or environment variables are needed.
2. **Allow your site**: in `worker/worker.js`, make sure `ALLOWED_ORIGINS` includes your GitHub Pages origin (e.g. `https://<user>.github.io`).
3. **Point the front end at the Worker**: set `API_URL` in `script.js` to your Worker's URL.
4. **Host the front end** on GitHub Pages (or any static host).

### Running locally

Serve the front end on port 3000 (the Worker allows `http://localhost:3000` and `http://127.0.0.1:3000`):

```bash
npx serve -l 3000
```

Then open <http://localhost:3000>, click **Find flights near me**, and allow location access. Opening `index.html` directly from disk (`file://`) won't work, since geolocation and CORS both need a proper origin.

## How it works

1. The browser gets your coordinates with `navigator.geolocation`.
2. `script.js` converts your chosen radius (km) into a latitude/longitude bounding box and calls the local API.
3. The Worker validates the box and forwards it to OpenSky.
4. The response is trimmed to a true circle using the haversine distance, then each flight is drawn on the radar at its offset from you.

## API

### `GET /flights`

Returns the OpenSky `states/all` response for a bounding box.

| Query parameter | Description                     |
| --------------- | ------------------------------- |
| `lamin`         | Minimum latitude (−90 to 90)    |
| `lamax`         | Maximum latitude (−90 to 90)    |
| `lomin`         | Minimum longitude (−180 to 180) |
| `lomax`         | Maximum longitude (−180 to 180) |

Example:

```
https://flights-api.<your-subdomain>.workers.dev/flights?lamin=34.8&lamax=36.8&lomin=9.5&lomax=11.5
```

Responses:

- `200`: OpenSky JSON (`{ time, states: [...] }`)
- `400`: a parameter is missing, not a number, out of range, or min ≥ max
- `502`: OpenSky responded with an error (including rate limiting)
- `500`: the Worker failed to reach OpenSky

## Configuration

| What                      | Where                                   |
| ------------------------- | --------------------------------------- |
| API URL                   | `API_URL` in `script.js`                |
| Allowed front-end origins | `ALLOWED_ORIGINS` in `worker/worker.js` |

## Notes and limitations

- OpenSky's anonymous access is rate limited (now per Cloudflare IP rather than per user; the Worker caches identical requests for 10 seconds), and larger search areas use more of your allowance. Very large radii will often fail with an error.
- Positions are approximate: OpenSky reports the last known state, which can be several seconds old, and not every aircraft is covered.
- Distances and radar positions use a flat-earth approximation of about 111 km per degree, which is accurate enough at these scales but gets less exact for very large radii.

## Credits

Flight data provided by the [OpenSky Network](https://opensky-network.org/).
