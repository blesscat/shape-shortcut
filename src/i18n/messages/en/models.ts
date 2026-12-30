// English messages. Keys must mirror zh-Hant; parity is enforced in ./index.ts via the mapped type.
// Domain: models

export const messages = {
  'models.model.opengrid-openconnect-tissue-box.name':
    'OpenGrid OpenConnect Tissue Box',
  'models.model.opengrid-openconnect-tissue-box.selection':
    'OpenConnect Tissue Box',
  'models.model.opengrid-openconnect-tissue-box.description':
    'Opens on top, tissues come out below. Inner size, tilt, corner radius — all adjustable.',
  'models.model.opengrid-openconnect-tissue-box.alt':
    'OpenGrid upward-tilted OpenConnect wall tissue holder',
  'models.title': 'Pick one you like, take it home to print',
  'models.description':
    'Browser CAD models from the OpenGrid series and standalone models: pick one, tweak it, download and print.',
  'models.series': 'Model shelf',
  'models.adjustableSettingsMultiple': 'Adjustable settings (multiple)',
  'models.details': 'Details',
  'models.close': 'Close',
  'models.parameters': 'Adjustable parameters and ranges',
  'models.parameterRange': '{label}: {min}–{max} {unit}',
  'models.fixedParameters': 'Fixed geometry with no adjustable parameters.',
  'models.exportFormats': 'Export formats',
  'models.exportFormatsLine': '{label}: {value}',
  'models.exportFormatLine.stlOnly': 'STL',
  'models.exportFormatLine.stlWithThreeMf': 'STL + dual-color 3MF',
  'models.exportFormatLine.stlWithConditionalThreeMf':
    'STL (adds dual-color 3MF when the dual-color rim is enabled)',
  'models.exportFormatLine.threeMfOnly':
    'dual-color 3MF (no STL for this model)',
  'models.previewUnavailable': 'Preview image is temporarily unavailable',
  'models.edit': 'Customize model',
  'models.editAria': 'Customize model {name}',
  'models.family.opengrid': 'OpenGrid series',
  'models.family.other': 'Other models',
  'models.context.desk': 'Desk System',
  'models.context.wall': 'Wall System',
  'models.category.base': 'Base',
  'models.category.container': 'Container',
  'models.category.accessory': 'Accessory',
  'models.category.tool': 'Tool',
  'models.category.test': 'Test piece',
  'models.zone.base': 'Base parts',
  'models.zone.containers': 'Containers',
  'models.zone.tools': 'Tools & accessories',
  'models.switcher.label': 'Pick a system',
  'models.switcher.other': 'Other',
  'models.panel.title': 'Start with a container',
  'models.panel.hint': 'Tools are waiting below',
  'models.zone.containersHint': 'The ones that actually hold things',
  'models.zone.toolsHint': 'Little helpers — they hold nothing',
  'models.zone.toolsTeaser':
    'Assembly tools and accessories live here — expand when you need them.',
  'models.zone.expand': 'Expand',
  'models.zone.collapse': 'Collapse',
  'models.model.box.name': 'Box',
  'models.model.box.description':
    'A basic box with adjustable width, depth, and height.',
  'models.model.box.alt': 'Box preview',
  'models.model.modular-grid-base.name': 'Modular Grid Base',
  'models.model.modular-grid-base.description':
    'A base made from 20 mm grid cells with adjustable rows and columns.',
  'models.model.modular-grid-base.alt': 'Modular grid base preview',
  'models.model.hsw-cell.name': 'HSW Hexagonal Honeycomb',
  'models.model.hsw-cell.selection': 'Hexagonal Honeycomb',
  'models.model.hsw-cell.description':
    'The fixed-size hexagon unit of the HSW honeycomb; stagger them and go.',
  'models.model.hsw-cell.alt': 'HSW hexagonal honeycomb preview',
  'models.model.hexagonal-column.name': 'Adjustable Hexagonal Column',
  'models.model.hexagonal-column.description':
    'Hexagonal columns with adjustable length, count, gap, and orientation.',
  'models.model.hexagonal-column.alt': 'Adjustable hexagonal column preview',
  'models.model.game-box.name': 'Game Box',
  'models.model.game-box.description':
    'A storage box whose depth follows the modules you stack: card compartments and dice trays in a sliding-lid box.',
  'models.model.game-box.alt': 'Game box preview',
  'models.model.opengrid.name': 'OpenGrid Board',
  'models.model.opengrid.selection': 'Board',
  'models.model.opengrid.description':
    'One versatile base plate — pick from four plate types: Full, Lite, Heavy or Hybrid.',
  'models.model.opengrid.staticParameters':
    'Board profile (Full/Lite/Heavy/Hybrid), X/Y cell counts, half-cell directions, chamfers, connector holes, screw-hole mode, and screw dimensions.',
  'models.model.opengrid.parameterDetails':
    'Profile: Lite 4 mm, Full 6.8 mm, Heavy 13.8 mm (double-sided), Hybrid 13.8 mm (Heavy perimeter / Full inside); X/Y counts are each 1–10 cells, with up to 10.5 displayed cells when a half-cell direction is selected (28 mm grid pitch); chamfers can be none, corners, or everywhere; connector holes can be enabled or disabled with side selection; screw-hole modes are none, corners, everywhere, or by row and column, with row/column intervals of 1–10 plus a center-hole option (the center hole requires at least a 2×2 grid); custom screw dimensions require a through-hole diameter > 0, a head diameter no larger than 28 mm and no smaller than the through-hole, an inset from 0 up to the board thickness, and a countersink angle strictly between 0° and 180°.',
  'models.model.opengrid.alt': 'OpenGrid board preview',
  'models.model.opengrid-snap.name': 'OpenGrid Snap',
  'models.model.opengrid-snap.selection': 'Snap',
  'models.model.opengrid-snap.description':
    'The little connector between box and Board: Lite/Full, Standard/Directional — take your pick; footprint supports Full/Half/Quarter (Half/Quarter ship a fixed STEP), with optional magnet holes.',
  'models.model.opengrid-snap.alt': 'OpenGrid Snap preview',
  'models.model.opengrid-wall-cover.name': 'OpenGrid Wall Cover',
  'models.model.opengrid-wall-cover.selection': 'Wall Cover',
  'models.model.opengrid-wall-cover.description':
    'A dual-color faceplate for the wall — hides the busy bits nicely.',
  'models.model.opengrid-wall-cover.alt': 'OpenGrid Wall Cover preview',
  'models.model.opengrid-pillar.name': 'OpenGrid Locating Post',
  'models.model.opengrid-pillar.selection': 'Locating Post',
  'models.model.opengrid-pillar.description':
    'A small post that keeps things where you put them; doubles as a locking corner.',
  'models.model.opengrid-pillar.alt':
    'OpenGrid locking corner seat and locating post preview',
  'models.model.opengrid-divider.name': 'OpenGrid Divider',
  'models.model.opengrid-divider.selection': 'Divider',
  'models.model.opengrid-divider.description':
    'Divide a box however you like. Bottom post defaults to Ø4.9 mm with a 0.2 mm base chamfer.',
  'models.model.opengrid-divider.alt': 'OpenGrid divider preview',
  'models.model.opengrid-organizer-box.name': 'OpenGrid Organizer Box',
  'models.model.opengrid-organizer-box.selection': 'Organizer Box',
  'models.model.opengrid-organizer-box.description':
    'Cut round or polygon slots on top — batteries and bits finally get a seat.',
  'models.model.opengrid-organizer-box.alt': 'OpenGrid organizer box preview',
  'models.model.opengrid-stackable-box.name': 'OpenGrid Grid Box',
  'models.model.opengrid-stackable-box.selection': 'Grid Box',
  'models.model.opengrid-stackable-box.description':
    'The recommended first box. Grid count, height, opening and locating mode — all adjustable, stackable too.',
  'models.model.opengrid-stackable-box.alt': 'Grid Box preview',
  'models.model.opengrid-stackable-cylinder.name': 'OpenGrid Round Box',
  'models.model.opengrid-stackable-cylinder.selection': 'Round Box',
  'models.model.opengrid-stackable-cylinder.description':
    'The round sibling, equally stackable. Inner diameter, height and opening all listen to you.',
  'models.model.opengrid-stackable-cylinder.alt': 'Round Box preview',
  'models.model.opengrid-snap-remover.name': 'OpenGrid Snap Remover',
  'models.model.opengrid-snap-remover.selection': 'Snap Remover',
  'models.model.opengrid-snap-remover.description':
    'A tiny helper for popping Snaps out. Fixed shape, nothing to tweak — print one and keep it handy.',
  'models.model.opengrid-snap-remover.staticParameters':
    'Fixed model preview with no adjustable parameters.',
  'models.model.opengrid-snap-remover.alt': 'OpenGrid Snap Remover preview',
  'models.model.opengrid-open-shelf.name': 'OpenGrid Open Shelf',
  'models.model.opengrid-open-shelf.selection': 'Open Shelf',
  'models.model.opengrid-open-shelf.description':
    'Front opening, tilted slightly up — you can see everything at a glance.',
  'models.model.opengrid-open-shelf.alt': 'OpenGrid Open Shelf preview',
  'models.model.opengrid-openconnect-shelf.name': 'OpenGrid OpenConnect Shelf',
  'models.model.opengrid-openconnect-shelf.selection': 'OpenConnect Shelf',
  'models.model.opengrid-openconnect-shelf.description':
    'A wall shelf with adjustable tilt (14° by default) hanging from vertical locking holes.',
  'models.model.opengrid-openconnect-shelf.alt':
    'OpenGrid OpenConnect wall shelf preview',
  'models.model.opengrid-openconnect-organizer.name':
    'OpenGrid OpenConnect Organizer',
  'models.model.opengrid-openconnect-organizer.selection':
    'OpenConnect Organizer',
  'models.model.opengrid-openconnect-organizer.description':
    'Hangs straight onto the wall via its back sockets: hole count, spacing, hole shape and tilt are yours to set.',
  'models.model.opengrid-openconnect-organizer.alt':
    'OpenGrid OpenConnect forward-tilted wall organizer preview',
  'models.model.opengrid-openconnect-tilt-bin.name':
    'OpenGrid OpenConnect Tilt Bin',
  'models.model.opengrid-openconnect-tilt-bin.selection':
    'OpenConnect Tilt Bin',
  'models.model.opengrid-openconnect-tilt-bin.description':
    'A wall bin that slides out and tilts toward you: a backplate locked to the wall, a dovetailed housing with an optional OpenGrid Lite top, and a pull-out bin.',
  'models.model.opengrid-openconnect-tilt-bin.alt':
    'OpenGrid OpenConnect slide-and-tilt wall bin preview',
  'models.model.opengrid-label-slot-test.name': 'OpenGrid Label Slot Test',
  'models.model.opengrid-label-slot-test.selection': 'Label Slot Test',
  'models.model.opengrid-label-slot-test.description':
    'Print one small slot first and check the label fit — saves filament.',
  'models.model.opengrid-label-slot-test.alt':
    'OpenGrid Label Slot Test preview',
  'models.model.opengrid-label-ledge-test.name': 'OpenGrid Label Ledge Test',
  'models.model.opengrid-label-ledge-test.selection': 'Label Ledge Test',
  'models.model.opengrid-label-ledge-test.description':
    'Print one small ledge first to tune card width and snap tightness for the box label.',
  'models.model.opengrid-label-ledge-test.alt':
    'OpenGrid Label Ledge Test preview',
  'models.model.opengrid-label-card.name': 'OpenGrid Label Card',
  'models.model.opengrid-label-card.selection': 'Label Card',
  'models.model.opengrid-label-card.description':
    'Swap-in dual-color labels on a 10 mm pitch. Text height 2–7 mm, raised or flush, icon left or right.',
  'models.model.opengrid-label-card.alt': 'OpenGrid Label Card preview',
  'models.family.opengridDescription':
    'Official OpenGrid grid models and compatible custom accessories.',
  'models.family.otherDescription': 'Other independent CAD components.',
  'models.lede':
    'The OpenGrid series and standalone models live here, and new stuff keeps arriving. Found one? Open the details, or head straight to the CAD workspace.',
}
