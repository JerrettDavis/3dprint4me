# Sculpted holiday characters (geometry contract v2)

`sculpt.js` constructs closed analytic relief meshes with a flat bed-facing back.
The head surface includes brow fullness, recessed eye sockets, cheeks and muzzle
fullness; its height varies continuously across the face. Rounded limbs, ears,
antler branches, feet, scarf folds and hats are geometry in the exported model.

Reindeer use a continuous full torso split around the captured links. Snowmen
use graduated snowballs with the final section incorporated into the head;
there is no additional small neck snowball. Gingerbread friends have two lower
feet and swept shoulder arms, a shorter cookie torso and raised icing.

Colored face details stand above the body surface: face 14%, cream trim 10% and
accent 12% of the underlying local height. They have embedded roots rather than
nearly coincident, conformal shallow shells. Color volumes are carved from the
remaining body and earlier materials, so the exported object uses at most five
disjoint material colors. The raised relief is visible in a single-color model.

Reindeer and cookie torso layouts occupy 67% of the configured bed-plane length,
leaving room for a larger head. The cookie has a full rounded pelvis overlapping
both lower limbs and its shortened torso. Snowman joint distribution uses 80%
of the length, with the head extending down to the final joint so its snowballs
stack without a long exposed neck. The head and scarf reserve the other moving
loop throughout their volume, just as the torso shells do.
The overall X extent remains the configured length (80–140 mm).
Invalid count/length combinations still fail the 6.5 mm core-width rule.

The original `jointSpec`/`jointPair` mechanism and the two-link fit sample are
unchanged. Complete-character torso shells reserve the other segment's exact
loop expanded by the selected clearance, plus a 0.03 mm geometric margin. Shell
seams fan open at the sides rather than enclosing a movable link between rigid
parallel walls. Regression tests check the selected minimum gap and an
independent five-degree planar bend in both directions on the default reindeer.
The regression grid covers every section count and hanger choice, minimum,
middle and maximum valid lengths, and 0.25/0.35/0.5 mm gaps for each character.
These are limited digital interference checks, not verified physical motion or
strength specifications.

Print on the flat back as exported. Keep supports out of captured joints and
start with the exact fit sample. Check sliced layers, especially small antler
branches, before printing a full character. Physical fit, movement and strength
still require test prints.
