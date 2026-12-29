# Sandlot

A baseball game for the arcade, played on its side. This first release has one thing in
it: **batting practice**.

A pitcher stands on the mound and throws a bucket of balls. Every one is a strike. The
batter is seen from behind the plate, the way a ball game is on television, and swings by
tapping. Each ball is called by where it went: a ground ball, a line drive, a fly ball, a
home run over the fence, a foul, or a swing and a miss.

- **Tap to swing.** Anywhere on the field, or the space bar. The bat is over the plate a
  moment after the tap, so the swing starts before the ball gets there.
- **Timing is the game.** On time is hit square. Early pulls the ball and late sends it the
  other way, and the game says which it was after every swing. Much too early or late
  misses.
- **Pick what comes.** The nine squares marked "Pitch to" are the nine parts of the strike
  zone. A pitch comes to one of the parts that are on. A low pitch is hit on the ground
  and a high one in the air, so the high ones are the ones that go over the fence.
- **Move in the box.** Drag the batter, or use the arrow keys. The fat part of the bat is
  a reach away from the batter, so standing closer puts it on an outside pitch and
  standing back puts it on an inside one. Too far away and the ball is out of reach.
- **Bats left or right**, and stands in any of the arcade's stances.
- **A hit is followed.** The camera leaves the plate for a seat high up behind home and
  turns to keep the ball in the middle of the picture, while the batter runs. A small map
  of the bases shows where the runner is and where the ball went. Until there are fielders
  a fair ball is a single, and a ball over the fence is a trot all the way round. Then the
  picture cuts back to the plate for the next pitch.
- **A bucket is twelve balls**, and at the end it says how many were fair, how many went
  over the fence, and the longest.

## The field is to scale

Everything on the field is measured in feet against a player four feet tall, and drawn by
one camera 23 feet behind the plate, so a thing three times as far away is a third of the
size. The plate is 17 inches, a third of a batter. Each batter's box is as wide as a
batter is tall and half as long again. The mound is 46 feet out, the bases 60 feet apart
and the fence 200 feet away, as on a field for children. `site/js/field.js` holds all of
it, and nothing else in the game places anything.

A camera is where it is, the spot it looks at and how long its lens is, and the whole
field is drawn again through whichever one is in use, so the same measures hold when the
camera moves.

## In the arcade

At `/play/sandlot/` it loads the arcade's script, `jamma`, from `/jamma.js`, and uses it
the way [the arcade's contract](https://github.com/regal-beagle-dev/arcade/blob/main/docs/api.md)
tells every game to:

- It opens on **"Who is batting?"**, with each player drawn beside their name.
- **The batter is the player's own avatar, with a body that moves**, from `jamma.figure`:
  seen from behind, holding the arcade's bat, standing in the stance they picked, and
  swinging. **The pitcher is one of the other players**, a brother or a sister, who winds
  up and throws. The ball leaves from where `figure.at('hand-throwing')` says the hand is.
  A home run gets a fist pump from the batter and a slump from the pitcher, and nothing
  else gets a fuss.
- **One bucket is one run.** It finishes `completed`, with how many balls were fair as the
  score, and the swings, home runs and longest hit as its stats. There are no questions in
  batting practice, so it earns no points.
- **The save is the player's choices**: which hand they bat with, their stance, the parts
  of the zone pitches come to, and their best bucket.
- **Stop** ends the session and goes back to "Who is batting?". So does half an hour with
  no key press, click or tap.
- **It says what a grown-up can adjust**, in `arcade.json`: how fast the pitches come
  (slow, medium or fast) and how many balls are in a bucket (5 to 30). Each can be set for
  everyone or for one player. A slower pitch also leaves more room to be early or late.
- **It is light or dark with the rest of the arcade.** The field stays a sunny day.

Anywhere else there is no `/jamma.js`. The game then skips the menu and plays with players
it draws for itself, nobody batting and nothing recorded. It does the same for the players
on an arcade too old to have `jamma.figure`.

The image serves every file with `Cache-Control: no-cache`, so a browser checks before it
reuses one and a new release reaches everyone the next time they open the game.

## What is where

| Path                  | What it is                                                             |
| --------------------- | ---------------------------------------------------------------------- |
| `site/js/field.js`    | The field's measures, and where anything on it is in the picture       |
| `site/js/pitch.js`    | Which part of the zone a pitch is for, and the way it gets there       |
| `site/js/contact.js`  | A swing: whether the bat meets the ball, and how the ball leaves it    |
| `site/js/flight.js`   | Where a hit goes, and what it is called                                |
| `site/js/camera.js`   | The camera behind the plate, and the one that follows a hit            |
| `site/js/running.js`  | The bases, where a runner is, and how far a hit lets them go           |
| `site/js/bucket.js`   | What a bucket counts, and the words for each pitch                     |
| `site/js/kept.js`     | A player's choices, and the rules a grown-up set                       |
| `site/js/scene.js`    | Everything that is drawn, through any camera: field, players, ball, map |
| `site/js/standin.js`  | A player drawn here, for when the arcade's aren't there                |
| `site/js/sounds.js`   | The sounds, made from plain tones                                      |
| `site/js/main.js`     | The screens, the pitch, the swing and the run, and what the arcade is told |

How a swing feels is a handful of numbers at the top of `site/js/contact.js`: how far out
the timing can be, how far along the bat a ball can be, and how hard a ball can be hit.
The tests check the field's scale, that every pitch is a strike, what each kind of swing
does, where a ball goes, and that no name on the page means two things.

## Run it

```sh
python3 -m http.server -d site 8080
npm test
```

## Release it

Merging to `main` is the release. Set the version in `site/js/version.js` in the pull
request that should ship. When `main` gets a version that has no tag yet, GitHub Actions
publishes `ghcr.io/regal-beagle-dev/sandlot:<version>` and tags the commit it built. A
merge that leaves the version alone publishes nothing.
