# A Million Beers — Chat Stats

A small web app that reads your **WhatsApp group chat export** (the “A million beers” group where you post numbered beers) and shows fun stats: who posts the most, when you post, milestones, and silly facts.

## How to use

1. **Export your WhatsApp chat**
   - Open the group chat in WhatsApp
   - Tap the group name → **Export chat**
   - Choose **Without media** (the app only needs the `.txt` file)
   - Save the file somewhere (e.g. `WhatsApp Chat - A million beers.txt`)

2. **Open the app**
   - Double-click `index.html` to open it in your browser, or run a simple local server (e.g. `npx serve .` or Python’s `http.server`) and open the URL.

3. **Load the export**
   - Drag and drop the `.txt` file onto the page, or click the area and select the file.

4. **Browse the stats**
   - Total beers logged, leaderboard, beers over time, peak hour, milestones (e.g. who posted beer #100), and random facts.

Everything runs in your browser. The chat file is **never uploaded** anywhere.

## What counts as a “beer”?

- Messages that are (or look like) a **beer number**: e.g. `47`, `Beer #47`, `#47`, `No. 47`
- Messages that WhatsApp exported as **image/media** (e.g. “image omitted”) — those are treated as beer posts and given a sequential number by date.

## Tech

- Plain HTML, CSS, and JavaScript (no build step).
- [Chart.js](https://www.chartjs.org/) (loaded from CDN) for the graphs.
- Supports common WhatsApp export formats (with or without brackets, 12/24h).

## File layout

- `index.html` — Page structure and upload area
- `styles.css` — Layout and beer-themed styling
- `parser.js` — WhatsApp chat parsing and beer detection
- `stats.js` — Stats computation (leaderboard, milestones, facts)
- `app.js` — File handling, UI updates, charts

Enjoy the stats. 🍺
