# Sandlot

A baseball game for the arcade: plain JavaScript modules and one page, with no build step
and nothing to install, shipped as a small container of static files.

## Read first

- `README.md` says how the game plays, rule by rule, and "What is where" says what each
  file is for. Keep it true: a change to how the game plays changes its paragraph too.
- The contract, `../arcade/docs/api.md`, in the arcade repository
  (`regal-beagle-dev/arcade`), checked out beside this one. The game reaches the arcade
  only through `jamma`, the script it loads from `/jamma.js`, and only in the ways that
  page gives.
- `../arcade/README.md` says how a game gets to the arcade, and how to check that it did.

## Rules

- **The contract changes first.** If the game needs something `jamma` doesn't have, stop
  and say so. It is added to the contract page, then to the lobby, and only then used
  here.
- **The game plays on any arcade, and on none.** It asks for anything newer only if it is
  there (`jamma?.loadFor?.(player)`), draws its own players on an arcade with no figures,
  and with no `/jamma.js` at all it skips the menu of players and records nothing.
- **It is a game of its own.** Nothing is taken from an existing game: no names,
  characters, art, music or levels.
- **The repository and its image are public.** No real names, no photographs and no
  recordings of anybody go in them, and nothing that says where anybody lives. Two of the
  parks are real places, drawn from photographs that are not kept here. The kids in
  `site/js/roster.js` are made up.
- **Never point a test, or a browser you drive, at the real arcade.** Everything it is
  sent is kept for good. Use the stand-in below.
- **Something new to play ships turned off.** It is a setting in `site/arcade.json` whose
  default is off, read in `site/js/kept.js`, and a grown-up turns it on. A change to how
  something already there looks, or is got to, needs no setting.
- **Build what was asked for**, and nothing for later.
- Don't change another repository to make this one work, except the one line that pins a
  release, below.

## How it is written

- `site/` is exactly what ships. There are no dependencies, and no step between a file
  and the browser.
- **One thing to a file, named for it.** A class has a file of its own: `bench.js` is
  `Bench`.
- **What the game does is worked out apart from what is drawn.** The rules are plain
  functions that draw nothing and have tests: `flight.js`, `fielding.js`, `inning.js`,
  `game.js`, `lineup.js` and the rest. `scene.js` draws. `main.js` is the game as it is
  played, and the screens.
- **Everything is in feet and seconds**, from home plate, as the top of `field.js` says.
- **A number that shapes the game has a name**, at the top of its file, with a line
  saying what it is.
- **Comments are plain words** saying what something is and why: a few lines at the top
  of each file, and a line or two over anything that would otherwise look arbitrary.
  Write them the way the ones already there are written.
- **The arcade draws every player.** The game never draws a limb: it asks a figure from
  `jamma.figure` for a move, and only for moves the arcade says it knows.
- **Everything on the field is timed by the game's clock**, `clock` in `main.js`, from
  `clock.js`: `clock.now`, `clock.after` and `wait`. Never `performance.now()` or a bare
  `setTimeout`, or a pause won't hold it.
- **A name on the page means one thing.** `tests/page.test.js` fails when the game looks
  up a class that isn't on the page exactly once, or a screen makes something the page
  already has a name for. When in doubt pick a new name: `.turn`, `.arm`, `.plays` and
  `.who` have each been used twice by mistake, and each time something disappeared.
- **A test's name is a sentence about what the game does.** A rule of play that changes
  has its test changed or added with it.

## See it and check it

```sh
npm test                 # Node's own test runner. CI runs the same.
node dev/serve.mjs       # http://127.0.0.1:8170/play/sandlot/?all=on
node dev/kit.mjs         # once, and again when the lobby's figures change
```

- `dev/serve.mjs` serves the game the way the arcade does, with `dev/jamma.js` standing
  in for the arcade: four made-up players, saves kept in the browser, and nothing sent
  anywhere. Settings are at the game's defaults, and the address changes them:
  `?all=on` turns on everything a grown-up can turn on, `?games=on&stats=on` only those.
- `dev/kit.mjs` builds the arcade's moving figures out of `../lobby`, which needs its
  packages installed. Without them the stand-in still works, and the game draws players
  of its own.
- **Look at what you changed.** Tests don't see a card that no longer fits or a fielder
  who floats. Drive the stand-in with Playwright, which the lobby has installed
  (`createRequire('../lobby/')`), look at the pictures, and try a short screen and
  WebKit as well as Chromium. `HOOKS=file.js node dev/serve.mjs` adds a file to the end
  of `main.js`, for a script that has to set up a play.
- Say what you checked and what you didn't. A script playing a game is not a child
  playing it on a tablet.

## Getting a change to the arcade

1. **Branch** off `main` as `crr/<what-it-does>`. Commit as you go, one thing to a
   commit: a subject that starts with what the commit does, as the history has them
   ("Lets…", "Draws…", "Ends…"), and a body that says why.
2. **Set the version** in `site/js/version.js`, in the pull request that should ship:
   the middle number for something new to see or play, the last for a fix.
3. **Push the branch and open a pull request.** CI runs `npm test`. The owner merges it.
   Don't merge it yourself.
4. **Merging is the release.** The `image` workflow publishes
   `ghcr.io/regal-beagle-dev/sandlot:<version>` and tags the commit. See that it did:

   ```sh
   gh run list --repo regal-beagle-dev/sandlot --workflow image --branch main --limit 1
   token=$(curl -s "https://ghcr.io/token?scope=repository:regal-beagle-dev/sandlot:pull" | jq -r .token)
   curl -s -o /dev/null -w '%{http_code}\n' -H "Authorization: Bearer $token" \
     -H "Accept: application/vnd.oci.image.index.v1+json" \
     https://ghcr.io/v2/regal-beagle-dev/sandlot/manifests/<version>    # 200 when it is out
   ```

5. **Pin it.** Nothing reaches the arcade until the arcade repository names the new
   version: a pull request there that changes `tag:` in
   `deploy/games/sandlot/values.yaml` and nothing else. `../arcade/CLAUDE.md` says who
   merges it. Merging that one is the deploy.
6. **The owner checks the rollout**, with the commands in `../arcade/README.md`. An agent
   has no way in to the cluster, and doesn't run anything on the machines it is on.

A release isn't done until step 5 is merged. When handing work back, finish with
numbered steps and the exact commands: what to merge, then what to look at.
