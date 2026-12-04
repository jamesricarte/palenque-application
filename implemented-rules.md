# Implemented Rules

- Apply the consumer home SVG reference (`Home Screen (Full Overview).svg`) across every consumer, vendor, authentication, details, checkout, and application screen. Use Poppins typography, white surfaces, pale gray section spacing, modest 8px card/input corners, green status pills, and the redesigned white bottom tabs with orange active icons.
- Keep the redesign colors in the shared theme tokens and Tailwind presets: orange `#F26A3D`, green `#3D8055`, ink `#111827`, muted `#6B7280`, surface `#F3F4F6`, and border `#E5E7EB`. Native component color props must use the same shared theme tokens.
- Keep vendor product management screens separate from consumer product details. Switching back to consumer mode must unmount the vendor tabs and remove vendor navigation history while preserving the signed-in account.
