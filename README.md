# Lab Rats

[Play Lab Rats on GitHub Pages](https://drygriff.github.io/lab-rat-game/)

A first-person 3D physics playground for one to four little scientists. Grab an artifact and find its three quirks. Keep an eye on the field notes for clues. Discoveries pay the lab 20 cheese each, with 30 extra for completing a specimen.

## Your first experiment

1. Walk up to the mint cube and press **E**. Watch what it does in your paws.
2. Press **2** and fire the heat ray. Try **3** to reverse the temperature change.
3. Switch back to paws with **1** and click to throw. Check **N** to see what you discovered.
4. Order a free specimen with **B** or visit the chute. Other specimens have randomly combined behaviors. Use **Recall** in field notes if one gets away.

Try attaching a balloon to a block. With empty paws, select the spring tool, click the balloon, then click the block. Switch the balloon on with **F**. Link the same pair again to remove the spring. The shop can replicate an artifact you're holding. Copies share its research progress. Try running on the exercise wheel or scoring a basket to earn extra cheese.

## Controls

| Control | Action |
| --- | --- |
| WASD, Shift, Space | Move, sprint, jump or wriggle free. Hold jump with a jetpack to fly. |
| Mouse or arrows | Look. If mouse capture is unavailable, drag to look. |
| E | Pick up, drop, drag heavy gear or use a station |
| Click | Throw with paws or fire the selected tool |
| R + mouse, mouse wheel | Rotate and adjust holding distance |
| 1 to 5 | Paws, heat, cold, UV, spring |
| F, L | Power equipment or toggle lab lighting |
| N, B | Field notes or shop |
| X | Recycle the held object |
| C | Copy the invitation link or room code |
| V | Toggle first-person and third-person cameras |
| Esc or P | Menu, settings, respawn or exit |

Touch controls work best in landscape. Drag on the left stick to walk and swipe elsewhere to look. Use the on-screen buttons to grab, fire, jump and switch equipment on. Hold Twist while swiping to rotate an object. Camera and lighting controls are in the menu.

## Playing with friends

Set a name and fur color under Settings. Pick **Host Game** and share the six-character code or press **C** to copy an invite. Friends can open the invite or use **Join Game**. Only share the code with people you trust. Everyone in a room can spend the shared cheese, recycle items and toss one another.

The host's tab runs physics. Keep it open and active. Solo and hosted games save separately in that browser's local storage. The save includes equipment, positions, research, spring links and cheese. Guests don't carry separate progress out of the room. Leaving as host ends the room. Resume the saved lab to get a new code.

The game is a static page. PeerJS Cloud provides signaling for WebRTC, and no game server or account is required. Connections depend on the public signaling service and compatible networks. Some firewalls, VPNs and restrictive networks can prevent joining. This build has no host migration or dedicated relay. Solo works offline from the downloaded HTML file.

## Development

Use a recent Node.js release with npm. The checked-in `index.html` is the generated GitHub Pages entry point. Set Pages to deploy from the root of `main`.

```sh
npm ci
npm start
npm test
npm run check
npm run test:room
```

The development server at [127.0.0.1 on port 4173](http://127.0.0.1:4173/) rebuilds on refresh. Browser checks use a local Chrome installation. The room check opens four separate browser sessions and uses live signaling.

Run `npm run build` before committing source changes. It generates `index.html`, `LICENSES.txt` and a standalone copy at `dist/Lab Rats.html`. Fonts, art, modules and libraries are embedded. No CDN requests are needed for solo play.

- `src/lab.js` defines the catalog, dimensions and seeded generator.
- `src/sim.js` runs the 60 Hz authoritative simulation with cannon-es. The lab holds up to 45 loose items.
- `src/models.js`, `src/hands.js`, `src/enclosure.js` and `src/view.js` build and animate the scene in Three.js.
- `src/net.js` handles peer connections. `src/main.js` handles inputs, sound, saves and interface state.
- [Artwork notes](assets/ART.md) and [dependency licenses](LICENSES.txt) accompany the build.
