# georgedelair.com

George DeLair’s personal website. The repository is ready to serve directly with GitHub Pages. Serving the site requires no build. All artwork, scripts and fonts are local. There are no analytics.

## Local preview

From the repository root, run

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the preview](http://127.0.0.1:8000/). Keep the terminal open while reviewing. Use the HTTP preview so that root-relative links, styles and images resolve correctly.

## Editing

- `index.html` contains the homepage copy, consulting questions, app links and inline pixel art. The landmark IDs preserve existing links.
- `styles.css` and `nav.js` provide shared typography, navigation and supporting page styles. The header and footer are plain HTML repeated in each page.
- `theme.js` picks day (light) or night (dark) before each page draws. It follows the visitor’s system setting until they use the switch in the header, then remembers their choice. Every page loads it ahead of the stylesheet. Night colors are at the top of `styles.css`, with the day overrides in `[data-theme=day]`.
- `home.css` and `home.js` set up the desk, show California time without requesting the visitor’s location, and load the interactive computer when WebGL 2 is available. Scrolling flies into the computer’s screen. The consulting offers and project notes come first, followed by the app studio. Keep `.screen` immediately after `.workstation` for the transition. The terminal commands WORK and APPS jump to `#services` and `#work` respectively.
- `assets/images/computer-day.webp`, `computer-night.webp`, `mail-day.webp` and `mail-night.webp` are the starting views and fallbacks. `mail.js` loads the live version beside the contact details.
- `studio.css` and `studio.js` power the four app demos. FileAtom checks for EXIF and XMP coordinates in the visitor’s browser. Nothing is uploaded. JPEG, PNG and WebP are supported, with limited support for HEIC. A missing GPS result does not rule out other location data. Sound stays off until a visitor turns it on. Product links work without the demos.
- `flow.css` and `flow.js` run the bike shop simulation in the homepage’s `#flow` section. The shop and staff are fictional. The three routes, sample shop records and reply templates live in `flow.js`. Edits stay in page memory. No message is sent, no customer record is stored and no external service is called.
- The portrait is `assets/images/george-delair.jpg`. Notes in `home.css` explain how to remove its tint for a new photo.
- `blog/` holds the notes index and permanent article paths. The PomBar policy lives at `privacy-policy/pombar.html`.
- Booking and email live in the homepage’s contact section. Google Calendar opens only when a visitor selects “Book a 15-minute introduction.” `meet/index.html` redirects old links there.
- `assets/fonts/` contains the Latin subsets of Space Grotesk and IBM Plex Mono from Fontsource and their SIL Open Font Licenses. `og-image.png` is the 1200 × 630 social preview. Its artwork is `_computer/share-image.html`. To change it, edit that page, open it in the local preview and save a 1200 × 630 screenshot over `og-image.png`.
- `404.html` appears at any address that doesn’t exist. Visitors can help the missing page jump over cookies on the computer’s screen. Its links and files all start with `/` because it can appear at any depth.

## Editing the computer

`_computer/` contains the original model, keyboard, pixel display, lighting and interaction code. GitHub Pages serves the generated ES module in `assets/computer.js`. If you edit the model or controls, rebuild that file from the project root with Node and npm installed.

```sh
cd _computer
npm install
npm run build
```

`tube.js` makes the screen look like an old television: its curve, glow, scanlines and static. The `kinds` list there sets how strong and long each burst of static is. Bursts stop when the computer is paused or the visitor prefers reduced motion. `runner.js` holds the rules of the game on the 404 page, including its speed and length, and `arcade.js` holds its pixel art and messages. `terminal.js` holds the startup text and the words the computer understands: HELP, HI, APPS, WORK, DEMO, CALL, DAY and NIGHT. What visitors type is not stored or sent.

Commit the rebuilt bundle alongside the source. The Three.js license is in `assets/three-LICENSE.txt`. When changing the model, camera or composition, also update the CSS fallback link over the screen, the social preview, and the six WebP renders. For the renders, run `npx esbuild posters.js --bundle --format=esm --outfile=../assets/posters.js` in `_computer`, open the local preview, and paste this in the browser console:

```js
const { posters } = await import('/assets/posters.js');
await posters((name, image) => {
  Object.assign(document.createElement('a'), { download: name, href: URL.createObjectURL(image) }).click();
});
```

Move the downloads into `assets/images/` and delete `assets/posters.js`.

## Review

Check keyboard navigation, the mobile menu, the computer’s screen link, day and night on every page, typing on the computer, the animation toggle, app demos, the automation example, and the booking link. Drag or use the arrow keys to rotate the computer. The DEMO command opens the bike shop. Pausing the computer or enabling reduced motion skips the fly-through. With JavaScript or WebGL blocked the computer image and screen link, site navigation, consulting questions, product links and contact options remain available.

Open an address that doesn’t exist to check the 404 page. Python’s preview server doesn’t use it, so open `/404.html` locally. Play with the space bar, by tapping the computer, and with the button. Reach 404 to see the page get home.

In the bike shop, try a repair, order and billing question. Each should go to a different person. Check that the draft matches the shop record, including the order number or the billing discrepancy. Edit a draft, choose “Skip 2 days” and check that the reminder goes to the staff member and your edit is intact. Approve it and verify the exact reply. Approve a second request immediately to see the two-day reminder canceled.

## GitHub Pages

The site uses the root of `main` at `georgedelair.com`. Keep `CNAME`, `robots.txt` and `sitemap.xml` with the root `index.html`. Include new scripts, styles, artwork, fonts, licenses and the generated `assets/computer.js` in the same release. The `_computer` source directory is for local editing. Keep `node_modules` out of version control. Pushing to `main` triggers publication.

© George DeLair. Font licenses are included alongside the font files.
