# Design

## Context

`game-box` derives its storage depth from a list of modules that stand on the
box's divider-slot rack (a slot every 3 mm in both side walls). The dice
holder locks itself into that rack with two tenons per side and is its own
divider: a divider plate only ever stands between two adjacent `cards`
modules. The owner wants the same thing for a small deck, so the adapter is a
holder of the second kind.

Constraints that shape this change:

- The dice holder's output must not change. Its tenon code moves into a
  shared place, and the moved code must build the identical solid.
- The adapter's walls follow the dice holder's (owner decision 2026-12-07):
  front 1.6 mm, back 1.2 mm, side walls and floor at least 1.2 mm.
- The front and back walls stop 12 mm below the top, so about 11 mm of the
  stack shows (owner decision 2026-11-21, no finger notch yet).
- The stack thickness is an input in millimetres (owner decision 3), so
  sleeved and bare stacks both work.

## Goals / Non-Goals

Goals:

- The adapter locks into the box's own slots with the dice holder's rule, and
  the rule lives in one shared place.
- The adapter is its own divider: it breaks a `cards` pair exactly like a
  dice holder, with no divider plate and no divider card next to it.
- Every number the adapter depends on is derived in the contract layer, so the
  kernel, the panel, the bounds and the export names cannot disagree.

Non-Goals:

- A finger notch or any other grip: the first version only shows the stack.
- Changing the dice holder, the cards modules, the cover, the divider cards
  or `card-box` in any way.
- Changing the slot rack, the depth rounding or the divider plate rule.

## Decisions

### Decision 1: The adapter's thickness is `stack + 3.2` mm

The adapter is as thick as its contents need it to be, exactly like the dice
holder is as thick as its dice:

```
thickness = stack + 2 × 0.2 (pocket clearance) + 1.6 (front wall) + 1.2 (back wall)
          = stack + 3.2
```

The 0.2 mm pocket clearance is on both sides of the stack: it is a
print-tolerance fit, so the stack slides in without jamming. The old rule
(the pre-merge adapter) used 0.8 mm walls on both sides, which gave
`stack + 2.0`; the owner's 2026-12-07 decision replaces the 0.8 mm walls
with the dice holder's 1.6/1.2 mm walls, so the formula becomes
`stack + 0.4 + 1.6 + 1.2`.

The stack thickness minimum is re-derived with the grip gone. The grip needed
a minimum holder thickness of its own; the adapter now has two rules to
satisfy at once:

- **Two tenons need a whole slot between them.** The tenon span is
  `floor((thickness − 0.85) / 3) × 3`, and the two tenons must stand in two
  different slots, so the span must be at least 3 mm and the adapter at least
  `0.85 + 3 = 3.85` mm thick. With `thickness = stack + 3.2` the stack must
  be at least 0.65 mm.
- **The walls need the pocket.** The pocket floor (the riser that lifts the
  stack to the box mouth) must be at least 1.2 mm thick, and the small card
  must leave the riser plus the 1 mm stack-top margin, so
  `miniCardHeight ≤ cardHeight − 2.2`; the validation rule
  `miniCardHeight ≤ cardHeight − 3` is stricter and already covers it.

The range therefore stays at 1–60 mm with the default 9 mm (the old 30-card
stack of 30 × 0.3 mm). 1 mm is about three bare cards and gives an adapter of
4.2 mm, which still clears the 3.85 mm the tenons need.

### Decision 2: The tenon code is shared with the dice holder

The adapter locks in exactly like the dice holder: two tenons per side, 0.85
mm thick, full height, reaching into the wall slots as far as a divider plate
reaches, spaced by the largest whole multiple of the 3 mm slot pitch that
fits and centred in the holder.

The rule therefore lives in two shared places:

- the contract layer: `gameBoxHolderTenonSpan(thickness)` and
  `gameBoxHolderTenonOffset(thickness)` (the dice holder's own
  `gameBoxDiceHolderTenonSpan` / `gameBoxDiceHolderTenonOffset` delegate to
  them, so no caller changes), and
- the kernel: `src/cad-kernel/components/game-box/tenon.ts`, which builds the
  tenon plate and fuses it into the holder body. The dice holder calls the
  same function, in the same order, so its solid is bit-for-bit the same.

The adapter reuses the dice holder's body width and outer width, so one body
serves both holders.

### Decision 3: The adapter stands on the slot rack like a dice holder

The layout places the modules on the rack from front to back. A `cards`
module takes `cardDepth + 1.0` mm plus half a divider plate on each side
where a plate bounds it. A holder (dice or mini-card) takes exactly its own
thickness and stands at the first position of its region where its first
tenon lands in a slot, so the boundary behind a `cards` module is pushed to
that position.

An adapter boundary therefore behaves like a dice boundary: the boundary
residue is the negative tenon offset, and no divider plate is placed there.
A `cards` module next to an adapter leans on the adapter's wall, exactly as
it leans on a dice holder's wall.

### Decision 4: The adapter is its own divider

A divider plate — and with it a divider card — stands only between two
adjacent `cards` modules. The adapter breaks such a pair exactly like a dice
holder does, so the `dividerN` ordinals follow the rule that already exists
for dice modules:

- **Add** a `miniCard` module between two `cards` modules: the pair is broken,
  so the pair count drops by one. Every ordinal above
  `min(old pair count, new pair count)` falls back to its defaults, so the
  divider that the adapter replaced is wiped.
- **Remove** a `miniCard` module: the two `cards` modules become adjacent
  again, the pair count grows by one, and the new ordinal starts from the
  defaults — it never inherits the fields of the vanished boundary.
- **Move** a `miniCard` module: the pair count usually stays the same, so the
  surviving ordinals keep their fields even though the physical boundary they
  sit on may have moved.

### Decision 5: The stack shows about 11 mm

The adapter is as tall as the main cards. Its pocket floor sits at
`cardHeight − miniCardHeight − 1`, so the top of the small card is 1 mm below
the adapter's top. The front and back walls stop 12 mm below that top, so
`cardHeight − 1 − (cardHeight − 12) = 11` mm of the stack stands proud
between the two side walls and can be pulled out.

### Decision 6: File names stay unique per geometry

The adapter part is exported as
`game-box-mini-card-adapter-<card>×<card>-m<w>x<h>-t<stack>.step`. In the
box's module list a `miniCard` module contributes
`m<w>x<h>t<stack>`, so two adapters with the same deck but a different pile —
or a different deck — never share a file name.

### Decision 7: The adapter has no grip and no label relief

The merged main branch has no grip flap (`grip.ts` is gone) and the dice
holder's label relief was removed with it, because no divider card ever faces
a holder. The adapter is a holder, so it has neither: it is a body with a
pocket, a rim and two tenons per side.

## Risks / Trade-offs

- **The riser is solid.** The adapter carries the stack on a solid riser that
  is `cardHeight − miniCardHeight − 1` mm tall (51 mm at the default card
  size), so the part is heavy in PLA. This is the owner's accepted trade for
  holding the deck near the box mouth; the first test print decides whether
  the riser is hollowed out later.
- **The tenons need 3.85 mm of thickness.** A stack thinner than 0.65 mm
  would not fit the tenon rule; the 1 mm minimum of the range keeps a
  comfortable margin.
- **The shared tenon code touches the dice holder.** The dice holder's build
  path now calls `tenon.ts`. Its existing worker tests and the geometry
  baseline pin the output, and they pass unchanged.

## Migration Plan

None. `game-box` gains a module type; existing saved designs have no
`miniCard` module and are unaffected. The parameter key set grows from 52 to
70; a saved snapshot without the new keys is still valid (the new fields
fall back to their defaults).

## Open Questions

None: every open question of the first proposal is decided by the owner's
answers (`owner-decisions.md` items 1–3, 5 and 9) or by the merged main
branch (the tenon rule and the holder-is-its-own-divider rule).
