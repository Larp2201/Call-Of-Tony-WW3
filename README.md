# Call of Tony: WW3

A gritty PS2-style first-person shooter for PC, Android and iPhone. You play Sergeant Anthony "Tony" Was of the Polish Army, in the days when Franz Müller's German People's Front invades Poland.

## What's in it (v0.6)

- **Start menu** with Continue, New Game (Recruit / Regular / Hardened / Veteran), Mission Select, Trophies and Settings.
- **Intro:** the interrogation, then the Act I title card.
- **Act I camp: Szczecin Army Base.** Walk around, talk to the squad, and go to the marked spot to start the next mission.
  - Barracks with Tony's room, a storeroom and a common room
  - Mess hall: Marek's bigos, Szymon with his radio, and the TV news
  - Shooting range challenge (10 targets, 20 seconds)
  - Armoury cage to swap your rifle (Beryl, Glauberyt SMG, Mossberg shotgun)
  - Command tent: Kapitan Zieliński starts the mission
  - Hidden secrets 👀
- **Mission 1: Border Watch** (about 7 to 8 minutes). A night patrol past the abandoned Kamiński farm to the Kołbaskowo checkpoint, the watchtower and binoculars, the invasion, holding the sandbag line against three waves while Szymon radios Szczecin, the tank, fighting back through the overrun checkpoint, the retreat under artillery, and the escape in the truck. It has checkpoints, and a stats screen at the end.
- **Mission 2: Harbour of Fire** (dawn at the Port of Szczecin). Clear paratroopers out of the container yard, man the UKM machine gun while the last ferry to Ystad loads (watch the barrel heat), shoot down an attack helicopter with an RPG-7, clear warehouse 3, get the hidden civilians onto the ferry, and run from the exploding fuel depot.
- **Mission 3: The City Falls** (rainy evening in Szczecin's old town). Hold the old town square, fight down Wielka Street against troops on the balconies, dodge a tank through a café with a slow-motion breach, take the back alley to St. Jacob's, hear Warsaw abandon the city, meet Matka and the Free, hold the Long Bridge while thousands cross, then Marek's last stand and the truck out. **End of Act I.**
- **Trophies**, including hidden ones, and **gold controllers** (4 of 10 in this version).

Coming next: Act II, where you choose a side.

## Combat feel

Weapon sway and strafe tilt, a camera kick that recovers after each shot, iron sights that line up when aiming, flying brass, layered gunshots with an echo, sliding (sprint, then crouch), a dip when you land, enemies who flinch when hit, die in different ways and leave blood, enemy grenades with a "Granate!" shout and an on-screen indicator, red kill markers, a compass strip with the objective on it, and a heartbeat with muffled sound when you're nearly dead (plus ringing ears after a close explosion).

## Test Mode

On the start menu, **Test Mode** lets you jump straight to any mission and any checkpoint, including the camp before or after each mission. It has god mode, infinite ammo and grenades, game speed from 0.5x to 3x, fast dialogue, and an FPS and position readout. In a test run the pause menu also has jump to checkpoint, kill all enemies, teleport to objective, and quick toggles. Trophies, gold controllers and story progress are never saved in Test Mode.

## Downloads

Every push to `main` builds everything with GitHub Actions (about 10 minutes):

1. Open **Releases** (or **Actions** → latest run → Artifacts).
2. **PC:** download `Call-of-Tony-WW3-PC.zip`, unzip it and run `CallOfTony.exe`. If Windows warns about an unknown app, choose More info → Run anyway.
3. **Android:** download `Call-of-Tony-WW3.apk` on your phone and install it.
4. **iPhone:** open `Call-of-Tony-WW3.ipa` in Feather, sign it, then install.
5. **Browser:** `index.html` also runs in Chrome or Edge.

## Controls

**PC:** WASD to move, mouse to look, left click to fire, right click to aim, Shift to sprint, C to crouch (C while sprinting slides), Space to jump, R to reload, Q or 1/2 to swap weapons, G for a grenade, V for the knife, E to use or talk, Esc to pause. F11 toggles full screen.

**Controller:** left stick to move, right stick to look, RT to fire, LT to aim, A to jump, B to crouch, X to reload or use, Y to swap, RB for a grenade, L3 to sprint, Start to pause.

**Phone:** left side to move, drag the right side to look. You can hold FIRE and drag it to aim at the same time. AIM, RUN and DUCK are toggles.

## Project layout

- `game-src/src/*.js`: the game (a WebGL engine written from scratch, with no external libraries)
- `game-src/build.py`: bundles everything into `www/index.html`
- `android/`, `ios/`, `pc/`: the app wrappers
- `test/run.py`: the headless browser test harness
