# Sandlot

A baseball game for the arcade, played on its side. The batter is seen from behind the
plate, the way a ball game is on television, and swings by tapping. There are two ways to
play, and two more once a grown-up turns them on.

**An inning.** A team is in the field and plays by itself. The pitcher throws strikes
wherever they like, three strikes is an out, and a ball that is hit is a play: a fly ball
somebody can get under is caught, and a ground ball is picked up and thrown to a base. A
runner who has to run can be forced out, two can go on one ball, and whoever isn't out
takes the bases they can. Three outs and the inning is over, and it says how many runs
came in.

**Three pitches.** A fastball, a changeup and a curve, each told apart by one thing. A
changeup is slow: it takes well over a third as long again to arrive and is all but straight, so
a batter timing the fastball is early. A curve comes nearly as fast as a fastball and
bends: it sets out high and to the pitcher's arm side and breaks down and across late,
from one o'clock to seven as a right-hander sees it, which from behind the plate is down
and to the right.
All three still finish in the strike zone, so every pitch a batter sees is a strike. Only
a player who pitches throws a ball: see "The player pitches". Until a grown-up lets the others in, every
pitch is a fastball, and when a batter is fooled the call says which pitch it was. In
batting practice the batter picks which of the allowed pitches come, with a button for
each beside the nine squares, so a curve can be looked at by itself.

**The family bats in order.** In an inning the player bats first, and then everybody else
in the arcade takes a turn, but the one who is pitching. The player swings for all of
them. Whoever gets on base stands there as themselves, so a grown-up on second is a head
taller than the kid on first. In a short order somebody can still be on base when their
turn comes round: they come in to bat, and a faint one of them holds the base, as a ghost
runner does in the back yard.

**Batting practice.** A bucket of balls and nobody in the field. Every pitch comes to one
of the parts of the strike zone the batter has picked, and each ball is called by where it
went: a ground ball, a line drive, a fly ball, a home run over the fence, a foul, or a
swing and a miss.

**An inning on the mound.** The player pitches and the computer bats: the rest of the
family in order, with kids from down the road to make three. The player's team is in the
field and plays by itself, as it does when they bat. It is off until a grown-up turns it
on: see "The player pitches".

**A game.** Three innings against the kids from down the road. The player pitches the top
of each and bats the bottom, with the rest of the family. It is off until a grown-up turns
it on too: see "A game".

- **Tap to swing.** Anywhere on the field, or the space bar. The bat is over the plate a
  moment after the tap, so the swing starts before the ball gets there.
- **Timing is the game.** On time is hit square. Early pulls the ball and late sends it the
  other way, and the game says which it was after every swing. Much too early or late
  misses.
- **Pick what comes, in practice.** The nine squares marked "Pitch to" are the nine parts
  of the strike zone. A low pitch is hit on the ground and a high one in the air, so the
  high ones are the ones that go over the fence.
- **Move in the box.** Drag the batter, or use the arrow keys. The fat part of the bat is
  a reach away from the batter, so standing closer puts it on an outside pitch and
  standing back puts it on an inside one. Too far away and the ball is out of reach.
- **Bats left or right**, and stands in any of the arcade's stances.
- **Three places to play**, picked on the main menu by a small picture
  of each. They are three sizes: see "Three parks".
- **A hit is followed.** The camera leaves the plate for a seat high up behind home and
  turns to keep the ball in the middle of the picture, while the batter runs at the speed
  they always run. Once a fielder has the ball it comes in closer, to show what they do
  with it. After a ball over the fence it comes back for the batter, all the way round. A
  small map shows the bases, the runners, the fielders and where the ball went. Once a
  play has been called, a tap goes on to the next pitch.

## The main menu

The game opens on **"Who is playing?"**, and whoever is picked gets the main menu, in the
middle of the field as that is: the park behind it, and a row for each thing there is to
do.

- **The ways to play** are the rows: a game, an inning, an inning pitched and batting
  practice, whichever of them a grown-up allows. Under each is the best the player has
  done at it.
- **My player** is a card of its own, to one side: which hand they bat with, their
  stance, whether their side wears jerseys in a game, and their stats. They see
  themselves stand at the plate as they choose.
- **The park** is picked on the menu, with its name beside the three to pick from.
- **Change player** goes back to "Who is playing?", as **Stop** does under the field.
- **Everything comes back to it.** The card at the end of an inning or a game has
  **Menu**, and so do picking sides and the lineup card, under the field.
- **Pause** is a round button at the top of the field while anything is being played,
  and Escape does the same. The game's clock stops, so the ball stays in the air and
  everybody stays where they are, and a card has **Keep playing** and **Main menu**. A
  game that is left this way isn't finished, so the arcade has it as one that was
  abandoned. A game nobody is looking at pauses itself: a tablet that was put down, or
  went to sleep.
- **In a game the pause card has Swap pitcher too.** See "A game".
- Everything on the field is timed by that one clock, in `site/js/clock.js`. The arcade's
  figures move by their own, so a pitcher caught in the middle of a wind-up finishes it
  and holds the ball there until the game goes on.

A row for a season, once there is one, goes in the same list.

## The fielders play by themselves

There are nine of them: the pitcher, who is one of the other players in the arcade, the
catcher, four infielders and three outfielders. The camera behind the plate looks over the
catcher, so they are only seen once it has gone up to follow a ball. The play is worked out
the moment the ball leaves the bat, in `site/js/fielding.js`:

- Whoever can be under a ball in the air soonest catches it, if they can be there as it
  comes down.
- Otherwise the first one who can be where the ball is picks it up, or the nearest goes
  and gets it when it has stopped.
- **Every base is covered.** The first and third basemen take their own. On a ball to the
  left side the second baseman takes second, and on one to the right the shortstop does.
  With the ball in the outfield, the middle infielder on that side goes out to be the
  cutoff. Home is the catcher's, so a throw there never waits for somebody to run in. When
  it is the catcher who has the ball, the pitcher comes home, or the third baseman.
- **A throw waits for whoever is to take it.** A fielder has the ball for 0.85 of a second
  before they can throw it, an outfielder for 1.25, and longer after a dive or a ball
  hit over them. After that they hold it until the throw would get to the base as
  somebody does, which is what a pause before a throw is.
- **A runner who has to run can be forced.** The fielders take the most outs there are,
  each one behind the last. With as many either way they go the way that gives the best
  chance of one more, which is a double play by the book: the nearest force and then
  first. After an out they throw on for another if it could be close, whether or not it is
  in time. With two out a routine ball is just thrown to first.
- **A runner who doesn't have to run** goes when they are sure of the next base, and has
  to be tagged, which takes a moment longer than a force. One on second goes on a ground
  ball hit behind them. On a fly that is caught they wait on the base, and go after the
  catch if the throw can't beat them, so a deep one scores the runner from third.
- **With nobody to be had**, everybody takes what bases they are sure of, never past the
  runner ahead, and the ball comes in ahead of whoever is furthest round. Nobody throws
  further than 130 feet: a longer one goes by way of the cutoff.
- **A play at the plate.** From the outfield, with a runner coming home who will be there
  less than 1.8 seconds before the ball could be, the throw is home, by the cutoff when it
  is a long way. The runner was sure of beating it and does, but it is close, and they
  slide. One who will be home long before isn't thrown at.
- **A runner going right past is tagged.** When the ball can't be got to a base ahead of a
  runner who has to run, and they come within a few steps of whoever has it, that fielder
  tags them on the way. Somebody down after a dive reaches out from where they lie. The
  call is made where the tag was, and says "Tagged out!". A fielder never goes for a tag
  when the base can be had, so a double play is still second and then first.
- Nothing scores on a play that makes the third out with a catch or a force.

A fielder who has the ball has it in the glove, moves it to the hand to throw, and lets it
go from there: `figure.at('hand-glove')` and `figure.at('hand-throwing')` say where those
are.

- **A fielder dives** for a fly they only just get under, and an infielder for a ground
  ball going by at full stretch. Having dived, they are three tenths of a second longer
  getting up to throw, which is sometimes the difference: an infielder who dives throws
  out a batter of the usual speed about half the time, and the slowest nearly always. An
  outfielder only dives at the end of a
  long run: a few steps to a fly is a catch. A dive is toward the ball, whichever side of
  them it is on in the picture, and they leave the ground a glove's reach short of it, so
  it is the glove that gets there. Then they get straight up, on to hands and knees first,
  with their feet where the dive ended, and throw as they come to their feet.
- **Everybody runs the way they are going**: sideways across the picture, or with their
  back to the camera when it is straight out and their front when it is straight in.
- **Nobody starts or stops all at once.** A play is worked out as straight lines at a
  steady speed. Shown that way a fielder is at full speed the moment they move and stock
  still the moment they stop, so `site/js/glide.js` has everybody drawn toward where the
  play will have them a moment from now. They gather speed, slow as they get there, round
  a base, and are still there when the play says: within a foot as the ball arrives.
- **A throw goes the way the ball does.** A fielder turns to face whoever they throw to,
  and whoever takes a throw turns to face it. Everybody with nothing to do turns to watch
  the ball, once it has been another way from them for a third of a second.
- **Whoever is about to throw keeps the ball at their chest**, where the catch left it,
  and doesn't drop their hands in between.
- **Whoever is at a base for the ball has a foot on it.** A fielder comes on to the base a
  second and a half before a throw gets to them, which is how a runner is forced out, and
  steps off it half a second after. One who runs the ball there touches it the same way.
  Anybody else at a base stands beside it, on the side the runner doesn't come in from and
  inside first, and a second one behind the first. The base is the runner's, and two
  people on one spot are one muddle in the picture.
- **Each fielder waits for a pitch in a way of their own.** One has hands on their knees
  and comes down off them, one stands and comes a little way down, one shifts from foot to
  foot, one leaves it late, and the catcher squats throughout. They start at different
  moments, take most of a second over it, and the most anybody moves is from standing to
  half way down. After a pitch nobody hit they go back, not together, and the catcher
  throws the ball back to the pitcher.
- **Between pitches somebody now and then does something of their own**: an infielder
  claps or hops, an outfielder waves, or sits down in the grass when the wait has been a
  long one and gets up when the pitcher winds up. Only ever one of them at a time.
- **The catcher is in the gear**: a cap on backwards under a cage, a chest protector and
  shin guards, which are items of the arcade's.
- **An infielder laid out stops a ball that was going through.** It is knocked down, not
  picked up, so it is another four tenths of a second before it could be thrown, and with
  nobody to be had they just hold on to it. A hit to the outfield becomes a single that
  goes nowhere.
- **Whoever dived gets up before they run anywhere.** From the ground they can throw, to
  whoever is covering a base. To take the ball to a base themselves they are a second
  getting to their feet first, so nobody slides along the ground to a bag.
- **A ball over an outfielder's head is a double.** They have to go back for it and turn
  round before they can throw.
- **A throw can be a bad one**: about one in ten is in the dirt, which whoever takes it
  digs out a moment later, and about one in twenty-five is wide, which pulls them off the
  base. Either can let a runner off. A fielder can have rates of their own, `low` and
  `wide`, for when players have arms of their own.
- **A ball that rolls under a dugout's roof is out of sight.** The ball is drawn over
  everything else, so the game asks whether a roof is between it and the camera, and
  doesn't draw it there. A foul ball that rolls in to a dugout stays in it.
- **Whoever scores goes off to their dugout.** A runner who comes home gets up, if they
  slid, is pleased about it for a moment, and jogs off to their side's dugout, where the
  park has one, or off to their side of the field. They are gone when they get there.
- **A runner slides** when they and the ball get to a base within about half a second of
  each other, safe or out, and gets up afterwards. Nobody slides into first.
- **A batter finishes the swing, drops the bat and goes.** The bat lies where they stood
  until somebody stands in again. One who only goes to first runs on through the base,
  slowing for six feet, and walks back to it if they were safe.
- **A strikeout looks like one.** Caught looking, a batter lets the bat down and hangs
  their head. Down swinging, they are twisted round by the swing and end up sat on the
  ground with the bat beside them.
- **A ball hit back past the pitcher makes them duck**, unless it is theirs to field.
- **A runner who slides in safe** gets up and pumps a fist, and so does a fielder who
  dived and caught one.
- **The count moves as the play does.** An out shows, and sounds, the moment it is made,
  and a run the moment it comes home. A ball into a glove pops.
- **A call pops up over the base**: OUT! in red wherever somebody is put out, and SAFE! in
  green where a runner gets in on a tight one. The words in the middle of the picture
  still say what came of the whole play.
- **Those words are on a dark plate of their own**, as the count is, so they read the same
  over grass, sky or a barn roof. With nothing to say there is no plate.
- **Everybody in the field takes a ball over the fence their own way.** A moment after it
  is hit, and one after another: hands to their head, hands on their hips, a head hung, a
  toe in the dirt, hands on their knees, a slump, sitting down where they stand, or only
  turning to watch it. No two do the same, and which of them does which is different
  every time. The pitcher slumps when it is called, and the catcher walks out of the way.
- **A ball over the fence is chased as far as the fence.** The outfielder it goes over runs
  back for it, pulls up, and watches it go. The ball comes down behind the fence, or the
  barn or the house, and is gone from the picture as soon as the top of that is in front
  of it.
- **Whoever hits one over the fence watches it go.** They stand in the box for a second,
  flip the bat away end over end and put their arms up, and the camera stays behind the
  plate with them before it goes after the ball. The play gives them that second: they
  set off later than on any other hit.
- **After a ball over the fence**, the catcher walks out in front of the plate, out of the
  way. Whoever scores ahead of the batter waits close round the plate, clapping, the
  first of them within reach of a hand, and when the batter gets home they slap hands and
  dance.
- **A throw on a very close play is taken at full stretch**: whoever is at the base steps
  toward the throw with the glove right out, the figure's `reach`. It, the `high-five`,
  `get-up` and `dance` are newer moves, so the game looks in `jamma.moves` first. On an
  arcade that doesn't have them it is a plain catch and a cheer, a fielder throws facing
  the camera, as its figures can't throw sideways either, and the catcher is dressed as
  the other fielders are.

They run 14 feet a second to a runner's 17, take half a second to react and nearly a
second to get rid of the ball, an outfielder a little longer, and throw 52 feet a second.
That wait before a throw is on purpose, and is where a sure-handed fielder will be quicker.
The outfielders play in, the way children do. Those numbers decide how many balls are
hits, and a small change in any of them is a big change in the score: a tenth of a second
quicker to react takes a third off the runs. As they are, a batter with loose timing
scores about two runs an inning and one with good timing about five. A fielder can have
`runs`, `throws` and `reacts` of their own and a runner a `speed`, which is where players
who are quicker or have a better arm will come in.

A ball comes down as a ball does: it bounces less the steeper it fell, skims on when it
came in low, rolls to a stop, and comes back off the fence when it doesn't clear it.

## The player pitches

Off until a grown-up turns on "Players can pitch an inning". Then the card before the first
pitch has a third button.

- **It is the same picture as batting**, from behind the plate: the player is the one on
  the mound, and the computer's batter is in the box.
- **Aim.** The catcher's mitt, with a gold ring in its pocket, is where the pitch is wanted,
  anywhere in the strike zone. A mouse has it under it while it is on the zone. A finger
  slides it by as far as the finger slides, so it is never under the finger. The arrow
  keys move it too.
- **Wind up, and stop the meter.** A click, a tap or the space bar starts the wind-up and a
  marker along a meter, there and back once. Another stops it. In the green the pitch goes
  where it was aimed. In the yellow it is somewhere near. In the red, or never stopped, it
  is a fat one over the middle, belt high or a little up.
- **The green is a size of its own for every pitch.** It is biggest for a fastball in the
  middle of the zone, smaller for a changeup and smaller again for a curve, and it shrinks
  toward the corners.
- **A grown-up says how hard it is**: easy, medium or hard, for everybody or for one
  player. Easy has half as much green again as medium, and hard seven tenths of it.
- **A pitcher's arm tires.** After every twelve pitches the green is 88 hundredths of what
  it was, down to half of what a fresh arm has. A gauge under the meter shows how much is
  left in the arm, and how many pitches have been thrown. In a game it carries from inning
  to inning.
- **A changeup ends a little under where it was aimed, and a curve further under.**
- **A pitch is picked with a key or a button**: 1 for a fastball, 2 for a curveball and 3
  for a changeup. The buttons are beside the field, each with its key written on it, and
  only the pitches a grown-up allows are there. With only fastballs allowed there is
  nothing to pick.
- **A pitch can be a ball.** One that ends outside the zone and is let go is a ball, and
  four is a walk, which brings a run in when the bases are full. A fastball in the green is
  a strike wherever it is aimed. In the yellow, one aimed at a corner is a ball more often
  than not. A curve aimed at the bottom of the zone ends under it, which is a ball unless
  the batter goes after it. The mitt goes to where the pitch is going as it is thrown, and
  the ring stays where it was aimed.
- **The computer's batter** takes a pitch on a corner more often than one in the middle,
  misses it more often, is further out with its timing and hits it softer. A changeup has
  it out in front and a curve is missed more, though less the second time running. A fat
  one is seen all the way and hit as hard as the bat can. With two strikes it swings at
  nearly anything in the zone. A pitch outside is mostly let go, less so the nearer it is
  and when it fools them, and one that is chased is missed more and hit softer. What the
  bat then does to the ball is the same as for a player's swing.
- **The inning ends at three outs, or at five runs** if they come first. Runs past the
  fifth don't count, unless a home run brought them in.
- **It says what was thrown**: how many runs got in, how many were struck out, how many
  walked and how many pitches it took, with the most a player has struck out in an inning
  kept.

How the batter does is a handful of numbers at the top of `site/js/hitter.js`, and the
meter's are at the top of `site/js/mound.js`. With these, a player who stops the meter in
the green about half the time gives up a little under a run an inning and strikes out
one, and one who never does gives up three or four before the inning is called. One who
aims only at the corners, and is in the yellow half the time, throws a ball with three
pitches in ten and walks a batter every fourth inning.

## A game

Off until a grown-up turns on "Players can play a whole game". Then "Play a game" is the big
button on the card.

- **Three innings.** The visitors bat first in each. The player's side is at home, so the
  player pitches the top and bats the bottom.
- **Or the player's side is the visitors.** "In a game", on My player, is Home or
  Visitors. Visiting, the player bats the top of each inning and pitches the bottom. It is
  the other side then that doesn't bat again once it is ahead after the top of the last,
  and that has won the moment it goes ahead in the bottom of it. The score has the
  visitors first wherever it is shown, whichever side they are: over the field, on the
  scoreboard, and in the box score. Each side keeps its own color and its own bench.
- **The ball can be given to somebody else.** Pause, in a game, has **Swap pitcher**:
  everybody on the player's side, whoever is pitching first, then the pitchers, the best
  of them first, then the rest. Each has how good an arm they are and how much of it is
  left. Picking one goes on with the game. With a lineup card the two change places in
  the field, for this game only: the card as it was written is the one that is kept.
  Without one the ball goes to whoever of the family was picked. It happens between
  pitches: at once when the player's side is in the field and nothing is in the air,
  after the play that is on, or at the start of the next half when the side is at bat.
- **An arm tires by its own pitches.** Whoever comes in is fresh, and whoever comes back
  has what they had thrown. The box score names everybody who pitched.
- **The sides change over on the field, both at once.** After the third out the camera
  goes up over the infield, and the side that was in the field jogs off to its side of it
  while the other side jogs on from its own. The home side's is by third and the
  visitors' by first: its dugout, where the park has one there.
- **Two sides, in their own shirts.** The home side is the player and all of the family,
  who bat in order, with eight of the kids from down the road in blue behind them in the
  field. The visitors are nine more of those kids in orange, who bat in order when the
  player pitches, and pitch and field when the player bats. See "The kids from down the
  road". Once a grown-up turns on picking sides, the home side is the player and the
  eight they picked, in the order and at the places their lineup card has them. See "Picking sides"
  and "The lineup card".
- **In their own clothes, or in jerseys.** The card before a game asks. In their own
  clothes the family wears what they came in, and the fielders and the visitors are in
  plain shirts of their side's color. In jerseys the family puts on the home side's shirt
  and cap, each with the number its player picked in the dressing room, or one made from
  their name, the same every time, and the fielders and the visitors have numbers of their
  own. An arcade from before shirts had numbers draws its one number on all of them.
- **Every half inning ends at three outs, or at five runs** if they come first, the same
  rule as an inning pitched by itself.
- **A side's order goes on from where it got to.** Whoever was due up when a side's half
  ended leads off its next one, so all nine of a side get to bat.
- **The side that bats last doesn't bat again once it has won.** Ahead after the top of
  the third, the home side has won. In the bottom of the third it has won the moment it
  is ahead.
- **A tie goes on**, an inning at a time, to the sixth at the latest. After that it is a
  tie.
- **The score is on the count**: which half of which inning, and each side's runs on its
  own color, the visitors first.
- **It ends with a box score**, on a card in the middle of the field: the score inning by
  inning with each side's runs, hits, home runs and errors, then every batter's times at
  bat, runs, hits, home runs, runs batted in, walks and strikeouts for both sides, and
  what the player did on the mound. An error is a throw that wasn't a good one and let a
  runner off.
- **After a win the side is up behind the card**, with the score on it: all of them,
  heads and shoulders over the top of it, jumping, cheering and pumping their fists.
- **It is recorded as played, not as won**: `completed`, with no score, and `won`, the
  runs for and against, hits, home runs, pitches, strikeouts and walks as `stats`. Sandlot
  asks no questions, so a win earns no points. The games a player has won are kept in
  their save.

## The kids from down the road

There are twenty of them, in `site/js/roster.js`: each has a name, a look, the hand they
bat and throw with, and ten stats from 1 to 5. They were drawn up on a page of their own,
where a grown-up changes their stats, and the list here is copied from it.

- **Two sides are picked every time a player starts**, in `site/js/sides.js`: nine for the
  other team, one of whom can pitch, and eight to play the field behind the family. They
  are dealt out in turns from the best of them down, with some luck in it, so the sides are
  about even and not the same two each time. Three of them sit each one out.
- **Who plays where is worked out from their stats**, in `site/js/positions.js`. The best
  arm pitches. Then each place is filled in turn by whoever is left that suits it best,
  the places worth most first: centre and short, which want range and speed, then
  catcher, second and third, which want the glove, then right, left and first.
- **They bat in an order**: whoever gets on and runs goes first, the best hitters follow,
  and the one who hits it furthest of the rest bats fourth.
- **They wear what they wear**, under their side's plain shirt, or its jersey and cap.
  A left-hander bats and throws left-handed.
- **Their stats count when a grown-up has turned stats on.** At the plate it is the same
  as for a player: contact is room to be early or late, power is how hard the ball is
  hit, and speed is their legs. One who pitches in a game throws as hard as their velocity
  and with as much break as they have. In the field speed is how fast they run, velocity
  how hard they throw, defense how soon they are off after the ball, and fielding how
  seldom a throw of theirs is a bad one. With stats off they all play the same.
- With the kids as they are, and the best of them in the places that matter, a batter
  scores about as much against them as against fielders without stats.

A brother's or a sister's own build comes along when they are on the player's side: the
arcade's `jamma.loadFor(player)` reads what this game kept for them, which is the stats
they built, the hand they bat with and how they stand. With stats on they hit, run, throw
and field as they built themselves, and in any way of playing they bat with their own
hand, standing their own way. Somebody who has built nothing plays as the game does
without stats, and on an arcade from before `loadFor` that is everybody but the player.

## Picking sides

Off until a grown-up turns on "Players pick their side for a game and write its lineup",
which also needs stats on, since a side is picked by what each kid is good at. Then "Play
a game" goes to the lot first.

- **The player's side starts as only the player.** Everybody else stands on the lot: the
  rest of the family, and all twenty kids. Nobody is on a side until they are picked, and
  the other captain's side starts empty. Under each of them is their name, and a small
  picture for each thing they are known for: the bat for contact, the burst for power, the
  bolt for speed, the glove for fielding and the ball for pitching.
- **The lot is the whole width of the field, and the two sides are along the bottom of
  it**, each a row of nine in the order they were picked, the player's on the left.
  Whose pick it is is at the top in the middle, with the ways back on its left and
  "Pick for me" and "Pick the rest" on its right, so all the height between is the kids'.
- **Everybody is on the lot at once, however many there are.** They stand in rows, in the
  order they came, from the top left: the family, then the kids. It is two rows or
  three, whichever makes each of them biggest on the screen as it is: three on a tablet
  on its side, and two on a screen that is wide for its height (`rowsFor` in
  `site/js/bench.js`). Nobody stands in front of anybody, and nothing scrolls: a captain
  sees everybody who is left, and who the other captain takes. Twenty-three kids and a
  family of four are nine to a row in three rows.
- **A tap on somebody is how to meet them.** They come up on a card of their own, doing
  what they do best, with what is said about them, the places they are best at, and five
  bars: contact, power, speed, fielding, which is the glove and range evened out, and
  pitching, which is the four pitching stats evened out. The arrows on the card go to the
  next one and the one before. The big button picks them.
- **The captains take turns, the player first.** Whoever is picked puts on their side's
  shirt and runs over to it. The other captain, in `site/js/sides.js`, takes whoever has
  the most in them, with some luck in it, and an arm first if they have nobody to pitch.
  The kid they have an eye on shifts from foot to foot a moment before they say so.
- **A side is nine.** The player picks eight, and is the ninth. The other side is nine
  kids. Once the player's side is full the other captain takes the rest of theirs
  quickly, and whoever is left waves and plays next time.
- **The family is the player's to pick, or not.** A brother or a sister is on the side
  only if the player taps them. The other captain never takes one of them, and neither
  does "Pick for me" or "Pick the rest", which take who a coach would from the kids: the
  same as the other captain, with no luck in it. "Start over" puts everybody back on the
  lot.
- **The side is kept in the player's save**, as who was picked, so the next game goes
  straight to the lineup card. "New sides" on the card picks again. A kept side is picked
  again if any of it is no longer there to be picked. The other side is the one its
  captain took, until the player stops. After that it is nine of the kids the player
  doesn't have, picked afresh each game.

## The lineup card

After the sides are picked, and before every game with picked sides.

- **The card is the order they bat in**, one to nine: a face, a name, the place they play
  and their five bars as five small columns. Beside it is the field, bigger than the
  card, with each of them standing at their place: on the mound, behind the plate, at a
  base or between two, and out in the grass.
- **Somebody is dragged to where they go.** On to a row of the card, they bat there, and
  everybody between where they were and where they are now moves up or down one. On to a
  place in the field, they play there, and whoever was there goes to where they came
  from. It works from the card or from the field, with a finger or a mouse.
- **Or a tap picks them out**, which shows their five bars and the places they are best
  at in a corner of the field. Then a tap on another row changes the two of them over in
  the order, and a tap on a place in the field moves them there. A tap on the same one
  again lets go of them.
- **A place is green, yellow or red**: green when it suits whoever is there, yellow when
  it nearly does, and red when they are out of place. What suits a place is in
  `site/js/positions.js`: short and centre want range and speed, first only a glove, and
  the mound an arm.
- **A coach says what they would change**, in the other corner of the field, a thing at a
  time, the mound first and then up the middle, and only about somebody who is out of
  place where the coach has somebody who isn't. "Do it" makes the change. "Lineup" writes
  the whole card again the way a coach would, which is also how it starts: the best arm
  on the mound, the fast ones with range at centre and short, whoever gets on and runs
  batting first and the one who hits it furthest fourth.
- **Whoever is on the mound pitches.** The player still aims and works the meter, but the
  green is as wide as that pitcher's control, the pitch as fast as their velocity and the
  arm lasts as long as their pitching, and they throw with their own hand. With the
  player there, it is the player's own build.
- **The player swings for all nine**, each with a bat of their own: the room to be early
  or late, and how hard it is hit, are the batter's. Each runs as fast as their own legs.
- **In the field each is where the card has them**, and runs, throws, reacts and handles
  the ball as their own stats have it. The family wears what it does at the plate.
- **The card is kept in the player's save** as it was left, and is used again while it
  still fits the side. Otherwise it is the coach's. "Play again" after a game plays the
  same sides with the same card, and "Change the lineup" beside it goes back to the card.

## Stats

Off until a grown-up turns on "Players have stats". Then "My player", on the main menu,
has a row for them, which opens the card where a player places their points.

- **Every stat is from 1 to 5.** A player starts with 1 of each and has 15 points to place,
  or as many as a grown-up gives them, from 5 to 30, for everyone or for one player.
- **A stat at 3 plays the way the game does without stats.**
- **Not everybody pitches.** Six stats are everybody's: hitting contact, hitting power,
  speed, fielding, defense and an arm. Three more are a pitcher's own: control, break and
  pitching. A build says whether it is a pitcher's, and only a pitcher's places points in
  those three. They come out of the same points, so a pitcher is that much less of a
  hitter or a fielder.
- **A player isn't a pitcher until they say so.** With 15 points, what a player has until
  they change it is 3 all round in the six, and three points to spare. On the mound they
  are at the least, which is five eighths of the green and an arm that tires every eight
  pitches. A pitcher who is 3 all round in all nine needs 18 points.
- **What each one does:**

  | Stat | What a level above 3 does |
  | --- | --- |
  | Hitting contact | 8 hundredths more room to swing early or late |
  | Hitting power | The ball leaves the bat 5 hundredths faster |
  | Speed | 6 hundredths faster round the bases, and 5 hundredths faster to a ball in the field |
  | Fielding | A quarter fewer throws in the dirt or wide |
  | Defense | Off after a ball 4 hundredths of a second sooner |
  | Arm | A throw from the field is 6 hundredths faster. A pitch gets there 6 hundredths sooner, and is harder to time and missed a little more |
  | Pitching control | 15 hundredths more green on the meter |
  | Pitching break | A curve or a changeup moves more and fools a batter more |
  | Pitching | Two more pitches before the arm tires a notch, with half a level of arm and a quarter of control and of break |

- **The three in the field only matter when a player is in the field**, which is when a
  lineup card puts them there, in a game with picked sides. In any other game the kids
  from down the road field behind the family.
- **Pitching is how long an arm lasts.** Everybody's tires a notch every twelve pitches,
  stats or no stats. With stats, each level of pitching above 3 is two pitches more to a
  notch and each one below two fewer, so from 8 at the first level to 16 at the fifth.
- **Who pitches for the player's side.** With picked sides, whoever the lineup card has on
  the mound. In any other game the player, if they are a pitcher. One who isn't gives the
  ball to the best pitcher in the family, and works the meter for them. With no pitcher
  in the family the player has to, and isn't good at it. An inning pitched by itself is
  always the player's own arm.
- **Somebody who can't pitch is shown with an arm** where a pitcher is shown with
  pitching: on a kid's card when sides are picked, and on the lineup card.
- **Bunt is named and takes no points yet.** There is no bunting.
- **Placing them.** The card has the points still to place as a row of coins, and a row
  for each stat: five marks, a button either side, and what that level does against the
  game without stats, in green when it is more and red when it is less. A tap on a mark
  puts the stat there, as far as the points go, and a tap on the last one filled takes it
  off. Under the six is "Pitcher", No or Yes, and a pitcher's three rows come after it.
  Saying No again gives back every point that was in them. The player stands beside it
  and shows what the stat is for: a swing, a run, a ball picked up, one taken over their
  head, a throw or a pitch. "Start again" takes every point back, and "Even them out"
  spreads them as far as they go.
- **A build from before there was fielding** keeps what it placed, and is a pitcher's if
  it had a point in control, break or pitching. It has nothing in fielding or defense, so
  until its player has been to their stats they field as the game plays, as they did
  before, and the main menu says "Fielding is new: take a look". Once they have been, it
  is what they left it as.
- **Everybody has stats of their own.** The kids from down the road have theirs, and a
  brother or a sister the ones they built. One of the family who has built nothing plays
  as the game does at the plate and in the field, and is no pitcher. The fielders the
  game makes up, when nobody has been picked, play as the game does without stats.
- **A build is kept in the player's save**, and put right when it is read: whole numbers in
  range, and no more placed than there are points. One with too many, because a grown-up
  has since given fewer, loses them from its highest stats first.
- **A level can go past 5, to 7**, in what the stats do, for a boost that lasts a while.
  Nothing gives one yet.

The numbers are at the top of `site/js/stats.js`.

## Three parks

A park is a size of its own, and so the game plays differently in each. They are data, in
`site/js/parks.js`:

| Park | Bases | Pitcher | Fence | What is there |
| --- | --- | --- | --- | --- |
| The barn | 52 ft | 40 ft | 131 ft to the barn, 160 to 168 ft down the lines | The barn is all of center field, 23 feet to its ridge, with its low end to the right |
| Travis field | 60 ft | 46 ft | 200 ft, 4 ft tall | A ball field, all turf: green, and red where dirt would be, with a warning track, black chain link, a scoreboard that keeps the score, lights and a dugout each side |
| Oma's front yard | 45 ft | 34 ft | 122 to 131 ft of rails | The gravel drive is the warning track, with the farmhouse across it |

- **A fence is the back of fair ground.** It ends 7 degrees past each foul line, and what
  runs along it, a warning track or a walk, ends there too. Foul ground is open: nothing
  stops a foul ball, which rolls on until it stops.
- **The barn is home.** It is where somebody plays until they pick another park, and the
  first of the three to pick from. A park kept from before there was a home park doesn't
  count as picked.
- **All three are real places**, drawn from photographs of them. The photographs are not
  in this repository, and must not be: it is public.
- **Travis field is turf all over.** The green is carpet, and so is the red where a ball
  field has dirt: the infield, the mound, round the plate, and a warning track all the
  way round inside black chain link with a yellow cap.
- **It is in a town, and there are no hills behind it.** Past the fence is a gravel walk,
  then a parking lot behind center field with cars in it, whose roofs show over the fence
  from behind the plate, and a small park either side: a playground with a slide and
  swings and a picnic shelter to the left, and trees. The trees beyond are a long way
  back.
- **Its scoreboard keeps the score.** It stands past the fence in left center, where all
  of it is seen from behind the plate, and says what the count at the top of the screen
  says: in a game each side's runs and the inning, in an inning by itself the runs of
  whoever is batting, in practice the fair balls, and a lamp for each ball, strike and
  out, three, two and two, lit as they come.
- **The barn is close and tall, and it is all of center field.** From behind the plate it
  is the only thing to see: 131 feet away, where the fence is 160 and more down the
  lines, so about one ball in six comes off it. A ball hit on a line comes back off its
  front. One hit higher comes down on its tin roof, with a clang, runs down the roof and
  drops off the eave, which gives a batter time for second. Only one hit high clears the
  ridge, 23 feet up, for a home run. Its low end, to the right, is lower, and takes less.
- **Round the barn**: the old shed is the dugout, in foul ground along the third base
  line, open toward the field, with a bench down its back, bats and a cooler, and chain
  link behind. From the seat up high it is seen from behind: a long tin roof down the
  line. It is the home side's. Left field is chain link, with grass going a long way back to the farmhouse
  and a big oak. Right field is a rail fence, with a plowed field past it that goes back
  to far trees. The yard is worn bare along the foot of the barn.
- **Oma's front yard**: home plate is by her front door, so her house is behind whoever
  bats and is not in the picture. The gravel drive is the warning track, all the way
  round inside a rail fence. Past the left field corner is the barn, with the tin shop
  beside it. Left field is the playground: a tower with a slide, and swings. The white
  farmhouse, with its porch and its dormer, is from right of center round toward the
  right field line, with cedars and an oak past it.
- **A fence is as far and as tall as it is wherever the ball gets to it.** A park says it
  as a run of spots round from left to right, and a ball over a low part of it is a home
  run where the same ball comes back off the barn.
- **The barn is as tall as its roof is drawn**, wherever a ball gets to it: 23 feet along
  the ridge, less where the roof is hipped at its left end, and from 15 feet down to 9
  along its low end. A ball that gets to it below the roof just there comes back, however
  near the top it was, and only one that clears what is drawn is gone.
- **A ball off a wall is never caught.** Whoever is nearest picks it up where it comes
  down, and it is called for what it came off: "Off the barn roof", "Off the barn", "Off
  the fence".
- **A smaller park has a less lively ball**, at 94 and 82 hundredths of the speed off the
  bat, the way a yard is played with a softer one. Without it the yard would be all home
  runs. With it, a batter with loose timing scores a little under two runs an inning in
  every park. The barn and the yard have about twice the home runs of the ball field and
  fewer doubles.
- **The fielders stand where the park puts them**: the infield by how far apart its bases
  are, and each outfielder about three quarters of the way to the fence behind them.
- **What a park looks like is drawn from the same measures**, in `site/js/scenery.js`: the
  fence, a wall that is the side of a building, with a roof that begins at its eave, the
  ground inside the bases (skinned, worn into paths, or bare patches at the bases), bare
  ground along the foot of a fence, a plowed field, a walk or a parking lot past it, and
  the things around it, each standing where the park says. A new park is a new entry in
  the list.

## The field is to scale

Everything on the field is measured in feet against a player four feet tall, and drawn by
one camera 23 feet behind the plate, so a thing three times as far away is a third of the
size. The plate is 17 inches, a third of a batter. Each batter's box is as wide as a
batter is tall and half as long again. On the biggest field the mound is 46 feet out, the
bases 60 feet apart and the fence 200 feet away, as on a field for children.
`site/js/field.js` lays a park out as a field, and nothing else in the game places
anything.

A camera is where it is, the spot it looks at and how long its lens is, and the whole
field is drawn again through whichever one is in use, so the same measures hold when the
camera moves.

## In the arcade

At `/play/sandlot/` it loads the arcade's script, `jamma`, from `/jamma.js`, and uses it
the way [the arcade's contract](https://github.com/regal-beagle-dev/arcade/blob/main/docs/api.md)
tells every game to:

- It opens on **"Who is playing?"**, with each player drawn beside their name, and then
  its main menu.
- **The batter is the player's own avatar, with a body that moves**, from `jamma.figure`:
  seen from behind, holding the arcade's bat, standing in the stance they picked, and
  swinging. **The pitcher is one of the other players**, a brother or a sister, who winds
  up and throws. **The rest are the batting order** after the player, each right handed
  and in a stance of their own, and each is announced as they come up. The ball leaves from where `figure.at('hand-throwing')` says the hand is.
  A home run gets a fist pump from the batter and a slump from the pitcher, and nothing
  else gets a fuss.
- **The fielders are the arcade's players too**: `jamma.figure` with nobody to draw, in a
  cap and shirt this game puts on them with `figure.wear`, each with a `number` on the top.
  In a game the family wears the same over their own clothes, with no number said for a
  player who has picked one, so the shirt shows theirs.
- **One inning, or one bucket, is one run.** It finishes `completed`, with the runs that
  came in, or how many balls were fair, as the score. An inning pitched has no score: it
  sends how many pitches, strikeouts, walks, runs allowed and hits as `stats`. There are no
  questions in Sandlot, so it earns no points.
- **The save is the player's choices**: which hand they bat with, their stance, the parts
  of the zone pitches come to, the park they play in, their stats, their best bucket, the
  most runs they have scored in an inning, the most batters they have struck out in one and
  the games they have won.
- **Stop** ends the session and goes back to "Who is playing?". So does half an hour with
  no key press, click or tap.
- **It says what a grown-up can adjust**, in `arcade.json`: how fast the pitches come
  (slow, medium or fast), how many balls are in a bucket (5 to 30), and which pitches are
  thrown (any of fastball, changeup and curve, and only fastballs until changed), whether
  players can pitch an inning or play a whole game (both off until changed), how hard
  pitching is (easy, medium or hard), and whether
  an inning at bat by itself ends at five runs (off until changed), whether players have
  stats (off until changed) and how many points each has to place (5 to 30). Each can be set for everyone or
  for one player, so the whole house can have all three while the youngest still sees only
  fastballs. A slower pitch also leaves more room to be early or late. The game asks for
  them every time an inning or a bucket starts.
- **That last one is how something new goes out before it is ready for everybody.** It
  ships turned off, as a setting, and a grown-up turns it on.
- **It is light or dark with the rest of the arcade.** The field stays a sunny day.

Anywhere else there is no `/jamma.js`. The game then skips the menu and plays with players
it draws for itself, nobody batting and nothing recorded. It does the same for the players
on an arcade too old to have `jamma.figure`.

The image serves every file with `Cache-Control: no-cache`, so a browser checks before it
reuses one and a new release reaches everyone the next time they open the game.

## What is where

| Path                  | What it is                                                             |
| --------------------- | ---------------------------------------------------------------------- |
| `site/js/parks.js`    | The places to play: each one's size, fence, look and what stands there |
| `site/js/field.js`    | A park laid out as a field, and where anything on it is in the picture |
| `site/js/scenery.js`  | What a field is drawn from: ground, fence, buildings, trees            |
| `site/js/pitch.js`    | Which part of the zone a pitch is for, and the way it gets there       |
| `site/js/contact.js`  | A swing: whether the bat meets the ball, and how the ball leaves it    |
| `site/js/flight.js`   | Where a hit goes, and what it is called                                |
| `site/js/camera.js`   | The camera behind the plate, and the one that follows a hit            |
| `site/js/mound.js`    | A player's pitch: the aim, the meter, and where the ball goes          |
| `site/js/hitter.js`   | The computer's batter: whether it swings, misses, and how well it times |
| `site/js/running.js`  | The bases, and where a runner on the way round them is                 |
| `site/js/fielding.js` | The fielders: who gets to a ball, each throw, and how far everyone gets |
| `site/js/inning.js`   | Balls, strikes, outs, who is on base and the runs                      |
| `site/js/game.js`     | A game: its innings, whose half it is, the score and when it is over   |
| `site/js/box.js`      | A game's box score: each batter's line, and a side's totals            |
| `site/js/stats.js`    | A player's stats: the points to place, and what a build does in play   |
| `site/js/team.js`     | The fielders on the picture as a play happens, and the ball they hold  |
| `site/js/roster.js`   | The kids from down the road: who they are, how they look and their stats |
| `site/js/positions.js` | Who plays where and bats when, from their stats                       |
| `site/js/bench.js`    | The lot where sides are picked                                         |
| `site/js/dugout.js`   | The lineup card                                                        |
| `site/js/builder.js`  | The card where a player places their stats                             |
| `site/js/bullpen.js`  | Who could take the ball, on a paused game's card                       |
| `site/js/people.js`   | Somebody off the field: on a tile, as a face, and in five bars         |
| `site/js/sides.js`    | Two sides picked from the kids, about as good as each other            |
| `site/js/glide.js`    | How anybody gets from one place to another: gathering speed, and slowing |
| `site/js/clock.js`    | The game's clock, which a pause stands still                           |
| `site/js/bucket.js`   | What a bucket counts, and the words for each pitch                     |
| `site/js/kept.js`     | A player's choices, and the rules a grown-up set                       |
| `site/js/scene.js`    | Everything that is drawn, through any camera: field, players, ball, map |
| `site/js/standin.js`  | A player drawn here, for when the arcade's aren't there                |
| `site/js/sounds.js`   | The sounds, made from plain tones                                      |
| `site/js/main.js`     | The screens, the pitch, the swing and the run, and what the arcade is told |

How a swing feels is a handful of numbers at the top of `site/js/contact.js`: how far out
the timing can be, how far along the bat a ball can be, and how hard a ball can be hit.
The tests check the field's scale, that every pitch is a strike, what each kind of swing
does, where a ball goes and how it lands, what the fielders make of it, how an inning is
counted, how a game goes from half to half and ends, what a pitcher's meter makes of a
pitch, what the computer's batter makes of it, how points are placed and what a build
does, and that no name on the page means two things.

## Run it

```sh
python3 -m http.server -d site 8080   # by itself, with no arcade
node dev/serve.mjs                    # with a stand-in arcade, at /play/sandlot/
npm test
```

By itself the game has no players to pick from and nothing a grown-up has turned on.
`dev/serve.mjs` serves it the way the arcade does, with `dev/jamma.js` in place of the
arcade's script: four made-up players, saves kept in the browser, and settings from the
address, where `?all=on` turns on everything there is. `node dev/kit.mjs` builds the
arcade's moving figures for it out of the lobby repository checked out beside this one.
None of `dev/` is in the image.

## Release it

Merging to `main` is the release. Set the version in `site/js/version.js` in the pull
request that should ship. When `main` gets a version that has no tag yet, GitHub Actions
publishes `ghcr.io/regal-beagle-dev/sandlot:<version>` and tags the commit it built. A
merge that leaves the version alone publishes nothing.
