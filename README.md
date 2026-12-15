# Maison Noël

Maison Noël is a one-page, bilingual Christmas project for a web design course. From a snow-covered square in Paris, visitors can send a Christmas card, throw a coin into the Trevi Fountain, decorate a tree, unwrap presents, plan a dinner, help Santa and ride a reindeer through an Arctic forest.

The visual design draws on Parisian Christmas windows. Ink-blue roofs, red ribbons, ivory façades and gold details repeat across the illustrated scenes. The ride changes to a photographic first-person perspective. The entire experience runs in the browser.

## Getting Started

Open the [Christmas square](https://lisixian0416-byte.github.io/christmas/) on GitHub Pages. Choose **EN** or **中文** at the top right, then select an illustrated object. **The Square** returns to the tree. The browser’s Back button works too.

### Run locally

From the unzipped project directory, run the following with Python 3 installed.

```sh
python3 -m http.server 8000 --directory docs
```

Visit [localhost:8000](http://localhost:8000). The project has no build step, third-party JavaScript dependencies, API keys or required accounts. Serve the files over HTTP so image-based canvas operations work. For link sharing with other people, use the published HTTPS version. Stop the local server with Ctrl+C.

### Full feature list

| Scene | How to use it |
| --- | --- |
| Christmas square | Watch the snow and tree lights. Toggle the original instrumental score. Choose a chapter or change languages. |
| Christmas post | Enter a message and, optionally, a recipient. Stamp and seal the note, drag the envelope to turn it over, then copy its link or open a prefilled email draft. Guests open the red seal to read it. |
| Trevi Fountain | Type a wish or make one silently. Rest the pointer on the coin and flick upwards, drag it up, scroll over it or click it. On a touchscreen, flick or tap. Speed and angle affect the arc, spin and landing. The toss button also works from the keyboard. |
| Christmas tree | Choose a bauble, star, bow, snowflake, light strand or local photo. Drag or use the arrow keys to crop a photo and adjust its zoom inside a wide instant-print frame. Tap a branch or drag from the tray. Move items, drag them off the tree, undo, clear or save a PNG. With the canvas focused, use the arrow keys and Enter. |
| Under the tree | Choose a parcel, drag to tear off its wrapping and tap the lid. A button can also tear the paper. Open 18 different virtual gifts, revisit the collection and start a fresh round. |
| Christmas dinner | Pick a starter, soup, three different mains, a side and one dessert from 16 Christmas dishes. Edit the menu, add the time and venue, download a PNG or share a link. Mobile devices with Web Share support can open the system share sheet. |
| Santa’s helper | Search a salon, a kitchen and a toy room for stockings. Pan across the rooms on a phone. Use a hint, then deliver a toy or play a prank. |
| Arctic ride | Drag sideways or use the arrow keys to steer. Watch the snow grooves and roadside pines move past together. Walk at 1 m/s or trot at 4.25 m/s. Hear soft hoofbeats on packed snow, pause the ride or switch between two tracks. Space pauses the ride when the controls are unfocused. |

The **Escape** key closes a dialog or returns to the square. The site respects the system’s reduced-motion preference. A browser may require a tap on the sound control before music starts.

## Implementation

The single HTML document uses hash navigation with CSS Grid and Flexbox. The View Transitions API provides scene transitions in supporting browsers. Canvas 2D handles placement, exported images, tear masks, snowfall and depth projection. CSS 3D transforms animate the envelope, lid and coin. A WebGL shader projects the snow trail, with a Canvas 2D fallback. The same camera model positions the tree roots. The gait controls hoof contacts and head motion. A damped pendulum simulates a hanging lantern. Web Audio synthesizes the square’s music and interaction sounds.

| Path | Purpose |
| --- | --- |
| `docs/index.html` | The only HTML page |
| `docs/base.css`, `docs/scenes.css` | Shared design, scenes and responsive layouts |
| `docs/js/core.js`, `docs/js/main.js` | State, navigation, translation, dialogs, audio and shared utilities |
| `docs/js/post.js`, `tree.js`, `gifts.js`, `table.js`, `trail.js`, `ride.js` | The seven activities |
| `docs/art/`, `docs/type/`, `docs/audio/` | Optimized artwork, locally served fonts, licenses and audio |
| `tools/foley.py` | Optional offline sound design script for the eight hoof sounds. The generated WAV ships in the website. |
| `tests/check.mjs` | Repeatable automated checks |
| `FEATURES.md` | Completed components |

## Data and sharing

- The language, gift progress, dish choices and Santa’s deliveries use local storage on the current browser. The tree, its photos and the sender’s draft stay in memory until the tab is refreshed or closed. Picture cropping and export happen entirely on the device.
- The greeting and invitation use URL fragments. Anyone who receives the full link can read the content. Omit sensitive details. No address is stored in the card link.
- Sending a card uses the visitor’s email application. The visitor reviews and sends the draft. The site does not operate a mail server.
- The prizes are imaginary. There is no purchase, drawing, redemption or brand affiliation.

## Verification and deployment

With a recent Node.js installation, run the following from the project root.

```sh
node tests/check.mjs
```

The checks simulate coin gestures and landings, load the scripts, check the web assets, validate both language dictionaries and shared fragment encoding, check 1,728 menus, test the ground and tree projection at four screen sizes, simulate the two gaits at 30, 60 and 120 fps, check audio scheduling and verify 1,000 shuffled gift decks.

The main branch contains the site in `docs/`. The release branch `gh-pages` contains the same files at its root. To publish a new release, copy the contents of `docs/` to the root of `gh-pages` and push that branch. Set **Settings → Pages → Deploy from a branch** to **gh-pages** and **/ (root)**. The site builds all share links from the address used to open it.

## Credits

The illustrations and photographic-style artwork were generated for this project using the supplied references. Cormorant Garamond and Jost are locally hosted with their Open Font Licenses. The reindeer scene uses web encodings of two recordings supplied for this project, TINY7’s *浆果* and Mitski’s *My Love Mine All Mine*. Their rights remain with their respective owners. Verify permission before redistributing the recordings in another publication. The quiet hoofbeats on snow are original synthesised effects. An original instrumental waltz accompanies the other scenes.

Created with Codex for the web design final project.
