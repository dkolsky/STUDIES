FONT PROJECT — FOLDER STRUCTURE
================================

font-project/
  template.svg          ← Open this in Inkscape/Illustrator. Draw on the Glyph layer.
  glyph-list.txt        ← Full list of filenames to produce
  kerning.json          ← (create this when ready) kerning pairs
  masters/
    light/              ← Drop Light weight outlined SVGs here
    bold/               ← Drop Bold weight outlined SVGs here
  output/               ← Build script writes OTF, TTF, WOFF, WOFF2 here

DRAWING WORKFLOW (per glyph)
-----------------------------
1. Open template.svg
2. Draw skeleton strokes in the Glyph layer (round caps, round joins)
3. Save source file with strokes intact (e.g. source/A_source.svg)
4. For LIGHT master:
   a. Set stroke width to your light value (e.g. 60)
   b. Expand/Outline strokes
   c. Clean up junctions (unite overlapping shapes)
   d. Set SVG width = advance width of this glyph
   e. Delete Guides layer
   f. Save as masters/light/A.svg
5. For BOLD master:
   a. Same but stroke width = bold value (e.g. 110)
   b. Save as masters/bold/A.svg

KEY RULE: Light and Bold versions of the same glyph MUST have
the same number of path points in the same order.
If you outline the same skeleton at different widths, this is automatic.

ADVANCE WIDTH (SVG width attribute)
-------------------------------------
  Set the SVG width to the character's advance width.
  The right edge of the SVG = where the next character begins.
  Typical values:
    Narrow (i, l, f, r)   →  300–380
    Medium (n, o, p, etc) →  480–560
    Wide (m, w, M, W)     →  680–780
    Space                 →  220–280
  All glyphs across light/ and bold/ should use the SAME width values.

KERNING (optional)
-------------------
  Create kerning.json with pairs and adjustments in font units:
  {
    "AV": -60,
    "VA": -60,
    "To": -40,
    "Ty": -40,
    "WA": -50
  }
  Negative = tighter. Values are in font units (out of 1000).
