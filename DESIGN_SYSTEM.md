# NEXORA visual identity

Three fixed logo colors: `#0E7CC7`, `#FF8A00`, `#F2F5F8`. Independent product glyphs, flat geometry and rounded tiles. SVG sources and size-specific PNG outputs. Icon-only release; feature logic unchanged.

1.4: popup width/min-width/max-width = 430px; root max-height = 600px; vertical scrolling; no vw-based popup width constraints.

## 1.8.0 implementation

Canonical shell stylesheet: shared/popup.template.css. Tokens cover surfaces, foregrounds, actions, focus and elevation. The 430 px root and 600 px target remain in the compiled product CSS. Component-specific rules are inserted where the template marks components and overrides. The accessibility stylesheet adds keyboard focus, forced-color and reduced-motion handling for all 28 products.

Use #0E7CC7, #FF8A00 and #F2F5F8 in the product SVG masters. Generate large rasters with tools/export_icons.py. qa/toolbar-icons.png shows each shipped 16 and 32 pixel bitmap at native size. The URL glyph was revised after comparison with Links. Keep product names in their original brand form in both layout directions.

Errors and success messages use the popup status region. Destructive controls in Clean require an explicit review step. Inputs containing user text choose direction automatically unless a numeric or formula syntax requires LTR. Full WCAG 2.2 AA verification, screen-reader runs and native popup measurements remain pending.
