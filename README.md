# Dosh Hajar · দশ হাজার

**Play it in the browser: https://sarnak-developing2310.github.io/dosh-hajar/**

A 3D life-sim set in Kolkata, autumn 2026, drawn to look like a hand-painted anime film. You are Arko, 22. You get off a train at Sealdah with one bag and ₹10,000, and you have to find a bed, a job and a life in the city.

![Farhad’s book stall on College Street](docs/stall.jpg)
![A lane in the last light](docs/street.jpg)

## What you can do today

- Walk the real street map of Kolkata. It is 32 km across and holds about 465,000 building outlines: College Street, Sealdah, Esplanade, Park Street, Gariahat, the Maidan and the river.
- Follow the story from the platform at Sealdah: tea, two accountancy books to sell, a bed before dark, work.
- Rent any of nine homes, from a hostel bed to a flat in Garia. The mess off Amherst Street and the youth hostel have rooms you can walk through.
- Ask for work at twelve workplaces, have an interview, get a trial, earn wages.
- Eat, drink and shop at the stalls and shops, at Kolkata prices and opening hours.
- Ride the trams, buses, shared autos, the metro and the suburban trains, or stop a yellow taxi and argue about the fare.
- Drive nearly all of it, from the driver's seat:
  - a car, a big car, a yellow taxi, an auto, a scooter, a motorbike, a minibus or a bus from any taxi stand, or a car parked at the kerb: walk up and press E;
  - a bus on its route: get on and ask the driver. The fares of the people you pick up at the stops are yours;
  - a tram: go to the front of the first car and take the controller;
  - a metro or suburban train: stand at the front of the train, inside or on the platform, and press E. Stop at the mark and the doors open.
  - W is power, S brakes, A and D steer on the road, Space is the horn or gong, V changes the view.
- Hire a bicycle for ₹50 a day, or buy an old one, at Netai's stall in Amherst Street, and ride it yourself: W pedals, S brakes, A and D steer, Shift stands up on the pedals, Space rings the bell, E gets on and off.
- Use the phone: map, messages, calls, job adverts, rooms to let, wallet, weather, calendar, camera, music.

## Not built yet

The river ferries sail past but cannot be boarded. Work shifts pass as a time-lapse. Durga Puja is still to come. Seven homes have a door and a bed but no rooms to walk through.

## Keys

| Key | |
|---|---|
| W A S D, Shift | walk, run |
| Mouse | look around |
| E | do the thing in front of you |
| T | wait: let time pass (hold it to let the day run) |
| X | sit down, stand up |
| P, M, N, F | phone, map, notebook, camera |
| V | change the view |
| Esc | step back, pause |

There are controls for gamepads and touch screens too, but they have been tested much less. A computer with a real graphics chip is best; Settings has Low, Medium, High and Ultra.

## What is measured and what is made up

Streets, building outlines, parks, water, tram tracks, railway and metro lines, stations and their gates come from OpenStreetMap. Building heights, and houses the map leaves out, come from satellite measurements. Neighbourhood temples, mosques and churches stand at their mapped places; their exact look is an estimate. Fares, opening hours and timetables follow published ones where they could be found.

House fronts, shops, stalls and the people in the street are generated in the manner of Kolkata; they are not copies of real ones. Every character, private shop, employer and landlord is invented.

## How it is made

Plain JavaScript and WebGL2, no engine and no libraries. The houses, people, trees, trams, signs, music and sounds are all generated in code; there is not one image, model or sound file in the game.

Run it from the source with any static web server:

```
python3 -m http.server 8000
```

Then open http://localhost:8000. `node --expose-internals tools/pack.mjs` makes the bundled version in `dist/`, and `node tools/pages.mjs <folder>` prepares it for GitHub Pages.

## Credits and licences

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Open Database License (ODbL) 1.0. The files `data/city-*.json`, `data/plots.json`, `data/streets.json`, `data/transit.json`, `data/raw_transit.json` and `data/shrines.json` are derived from it and are available under the same licence.
- Building heights, and the positions and sizes of the houses that are missing on the map (`data/infill.json`): Google Research, Open Buildings 2.5D Temporal Dataset, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Type: Tiro Bangla by Tiro Typeworks, Anek Bangla by Ek Type, Alkatra by Suman Bhandary, served by Google Fonts.
- No licence has been chosen yet for the code, story, drawings and music. Please ask before reusing them.
