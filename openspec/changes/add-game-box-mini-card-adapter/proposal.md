# Proposal

## Why

`game-box` stores one kind of card in its card compartment and dice in a
dice holder, but a board game usually brings a second, smaller deck (Mini Euro
44×68, Mini American 41×63, Japanese small 59×86) that fits neither the card
compartment nor the dice holder. The owner asked for a small-card adapter that
works the same way as the dice holder: a module in the module list, an upright
insert that stands in the box, locked into the box's own divider slots, its
own part in the part selector, printed upright.

## What Changes

- A third module type `miniCard` joins the game-box module list. Each module
  group gains three flat fields: the small card width, the small card height
  and the stack thickness in millimetres (not a card count, so sleeved and
  bare stacks both work, exactly like the `cardDepth` of a cards module). The
  parameter set grows from 52 to 70 flat keys; the shared parameter
  infrastructure is unchanged.
- A new adapter part: an upright single solid with the height of the main
  cards, a top-open pocket for the small-card stack, a solid riser that lifts
  the stack near the box mouth, 0.2 mm clearance around the stack and two
  tenons on each side that lock into the box's own divider slots. The tenon
  rule is the dice holder's rule, shared as code: same 0.85 mm thickness,
  same reach, same 3 mm spacing rule, same slot grid.
- Like the dice holder, the adapter is its own divider: no divider plate and
  no divider card stands next to it, and it breaks a pair of adjacent `cards`
  modules exactly like a dice holder does.
- The adapter's front and back walls are the dice holder's walls (1.6 mm in
  front, 1.2 mm at the back); its side walls and pocket floor are at least
  1.2 mm. The front and back walls stop 12 mm below the top, so about 11 mm
  of the stack shows.
- The `miniCard` module length is derived from its contents like the dice
  holder's: the adapter is `stack + 0.4 + 1.6 + 1.2` = `stack + 3.2` mm
  thick, and it stands on the slot rack at the first position where its two
  tenons land in slots. The storage depth is rounded up to a whole multiple
  of the 3 mm slot pitch, as it is for every other module.
- The part selector gains one entry per `miniCard` module. `part=moduleN`
  keeps its meaning — "the holder of module N" — so the dice holder keeps its
  token and no saved parameter becomes invalid.
- The export file name gains a mini-card variant that carries the card size,
  the small card size and the stack thickness; the box file name gains a
  `m<width>x<height>t<thickness>` token for each `miniCard` module in its
  module list, so two different geometries never share one file name.
- Validation gains the three field ranges and two cross-field rules: the small
  card must be at least 3 mm narrower and at least 3 mm shorter than the main
  card, because the adapter needs its own walls and clearance around the
  stack. A small card larger than the main card is rejected with a
  field-level error on the offending field.
- The miniCard module item gains three size quick picks (Japanese small
  59×86, Mini American 41×63, Mini Euro 44×68) next to its fields; the model
  presets keep every module field, so they leave the adapter settings alone.
- The behaviour of the existing `cards` and `dice` modules, the box body, the
  lid, the divider, the cover and `card-box` are unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `game-box`: the module field groups, the module list operations, the card
  size presets, the part selector, the assembly preview and the export file
  names change, and new requirements describe the mini-card adapter geometry,
  the way it locks into the box, its length and its validation rules.

## Impact

- Affects the game-box contract layer
  (`src/cad-contract/units/game-box.ts`): the module type enum, three new
  per-module parameter keys and their ranges and defaults, the thickness
  derivation for the new module type, the shared holder tenon rule, the
  layout rule that puts the adapter on the slot rack, the validation rules,
  the available parts, the bounds and the export file names.
- Affects the game-box kernel
  (`src/cad-kernel/components/game-box/`): a new shared `tenon.ts` that both
  the dice holder and the adapter use, a new `mini-card-adapter.ts` builder
  and the builder wiring for the new part and the assembly.
- Affects the game-box panel
  (`src/components/cad/component-panels/game-box/`): the add-module menu, the
  per-module fields with the three size quick picks, and the part selector
  label.
- Affects the `en` and `zh-Hant` message catalogs: the new module type, the
  new fields, the new part label and the new validation messages.
- Depends on `lock-game-box-holders-in-slots` (merged): it owns the slot
  rack, the tenon rule the adapter shares and the "the holder is its own
  divider" rule the adapter follows.
- Depends on `add-game-box-cover-and-divider-cards` (merged): it owns the
  cover and the labelled divider cards, which never stand next to the adapter.
- Depends on `add-game-box-card-presets` (merged): it gives `game-box` its
  seven card size presets, and the adapter reads the main card size the user
  has.
- No new runtime dependency, backend service, database migration or public
  API change.
