# Maison Noël · Feature checklist

- [x] **Course project structure.** Static files live in `docs/`. The main branch includes the implementation checklist, tests and project documentation.
- [x] **Christmas square.** Seven illustrated links surround a single-page route system. The night sky has drifting snow and the tree has independently timed lights.
- [x] **Responsive and bilingual interface.** Grid and Flexbox change the layout across phones, tablets and desktops. Language choice is saved on the device. Each destination can be bookmarked.
- [x] **Motion and sound.** Browser view transitions connect scenes. Reduced motion removes automatic snow and transitions. A user-activated, original Web Audio score accompanies local effects.

- [x] **Christmas post.** A textured note, postage imprint, rotating envelope and wax seal lead to a shareable greeting. An optional email address opens a draft for the visitor to send. The recipient taps the seal to read the message.
- [x] **Trevi Fountain.** The pointer's recent velocity determines a coin's launch, spin and lateral path. A keyboard-accessible toss also runs the ballistic animation, splash and ripples.
- [x] **My Christmas tree.** Tap or drag baubles, stars, bows, snowflakes and light strings. Crop a local photo into a landscape instant print, reposition pieces, undo, clear and save a PNG. Arrow keys with Enter place ornaments too.
- [x] **Present collection.** Five parcel styles float on selection. Dragging tears the paper at the pointer with synchronized sound. Tap the lid to collect one virtual gift. A shuffled list and stored counter guarantee 18 distinct gifts per round.
- [x] **Santa’s visits.** Explore three illustrated homes, find a stocking, choose from four toys or two pranks, and keep track of deliveries. Small screens can pan across each room.
- [x] **Christmas dinner.** Seven plates offer a starter, soup, three different mains, side and one dessert from sixteen dishes. Complete the invitation with optional time and venue, download a 1200 × 1600 PNG, copy a link or share through the system sheet.
- [x] **Arctic ride.** A first-person canvas uses a depth-sorted forest, moving ground and snow, steering, two speeds, hoof sounds, swaying lantern and an animated warm glow. The two supplied tracks switch without showing titles.
- [x] **Reference revision.** The latest illustration set carries the same Paris skyline, blue-grey architectural penwork, red bows, wreaths, cutouts and window lights through the square, card, fountain, tree, parcels, menu and Santa’s rooms.
- [x] **Quality checks.** Automated tests verify all seven entry points, file references, language helpers, invitation parameters, card fragments and 1,000 separate 18-gift shuffles.
- [x] **Dinner correction.** Main 1–3 share four options. Each chosen main is disabled in the other slots. The live invitation, share link and printed image use the same course order. Compatible dishes are carried forward from the earlier local menu.
- [x] **Ground and forest.** The ruts move with the distance travelled. A level camera projects both the trail and trees. The reindeer and lantern keep their own gait. A Canvas 2D path works without WebGL.
- [x] **Detail pass.** Increased the contrast of the greeting and address field. Replaced the reduced fountain and tree images with full-width, higher-resolution illustrations and adjusted the placement coordinates.
- [x] **Riding pace and posture.** The walk covers 1 m/s. The trot covers 4.25 m/s. Alternating hoof strikes become diagonal pairs as the rider speeds up. The arm, deer and suspended lantern respond independently.
- [x] **Winter Foley.** Eight hoof contacts combine a low thud, the sound of the hoof edge and crushed snow. The music channel for the two ride tracks has 90% of its previous gain. Muting it silences the ride effects too.
- [x] **Final verification.** The test harness checks source audio, playback timing, pause, gain, changes in gait and body movement at three frame rates. The public dinner page was also checked by opening a shared invitation and downloading its image.
- [x] **Wide instant photo.** A 99∶62 exposure sits inside a warm white 108∶86 print with a wider lower margin. Drag or use the arrow keys to reframe a photo, adjust zoom, reset and place the print on the tree. The preview, thumbnail and export use one image. Rotated corners are draggable and a small brass clip attaches the print to the branch.
- [x] **Quieter ride.** Removed all harness bells from playback and the audio file. Each step plays one snow contact. The music and the six other activities keep their existing levels.
- [x] **Project path support.** Added checks for shared cards and invitations under the `/christmas/` project path. The static files use relative links to styles, scripts, artwork, fonts and audio.
- [x] **Soft footfalls.** The walk and trot now use 10% of the previous hoof gain, a further 20 dB reduction. Music and effects in other activities are unchanged.
- [x] **Single-flick toss.** A quick upward stroke launches the coin before release. A short drag, click, touch, wheel or keyboard press works too. Text is optional. A second event during the flight cannot trigger another toss.
