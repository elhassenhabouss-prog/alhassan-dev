/* Original product illustrations, referenced by `visual` in data/products.js.
   Static, trusted markup only: never build these strings from outside data.
   Shapes use currentColor and are decorative (the caption carries the meaning). */
AD.visuals = {
  /* A scale at rest. One 72×72 block (5184 units²) on one side, four bars
     totalling the same area on the other. */
  balance:
    '<svg class="balance" viewBox="20 100 560 340" aria-hidden="true" focusable="false" fill="currentColor">' +
      '<path d="M300 130 348 418H252Z"/><path d="M196 416H404V426H196Z"/>' +
      '<g class="balance__beam"><path d="M104 125H496V135H104Z"/></g>' +
      '<circle cx="300" cy="130" r="17"/>' +
      '<g class="balance__pan balance__pan--a">' +
        '<path d="M110 130 40 300M110 130 180 300" fill="none" stroke="currentColor" stroke-width="2.5"/>' +
        '<path d="M74 226H146V298H74Z"/><path d="M38 302H182A72 72 0 0 1 38 302Z"/>' +
      '</g>' +
      '<g class="balance__pan balance__pan--b">' +
        '<path d="M490 130 420 300M490 130 560 300" fill="none" stroke="currentColor" stroke-width="2.5"/>' +
        '<path d="M435 284H545V298H435ZM442 266H538V280H442ZM448 248H532V262H448ZM450 230H530V244H450Z"/>' +
        '<path d="M418 302H562A72 72 0 0 1 418 302Z"/>' +
      '</g>' +
    '</svg>'
};
