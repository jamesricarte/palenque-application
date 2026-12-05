# PalenqueMart design system

The visual reference is the designer's **Home Screen (Full Overview).svg**. Use its clean, light marketplace style across consumer, vendor, authentication, checkout, product, order, profile, search, and application screens.

## Colors

| Role                                                       | Color     | Preset                     |
| ---------------------------------------------------------- | --------- | -------------------------- |
| Brand orange, primary actions, selected navigation, prices | `#F26A3D` | `primary-500`              |
| Market green, availability, positive status                | `#3D8055` | `secondary-500`, `success` |
| Main text                                                  | `#111827` | `ink`, `brandBlack-500`    |
| Supporting text and inactive navigation                    | `#6B7280` | `muted`, `white-700`       |
| Subtle surface and section separators                      | `#F3F4F6` | `surface`, `brandBlack-50` |
| Borders and loading placeholders                           | `#E5E7EB` | `border`, `white-600`      |
| Cards and primary screen surfaces                          | `#FFFFFF` | `white`                    |
| Errors and cart badge                                      | `#FB2C36` | `danger`                   |

Native component props use `themeColors` from `mobile/src/constants/theme.ts`. NativeWind color presets in `mobile/tailwind.config.js` match these colors; use named presets rather than raw color literals in screens. Orange and green tint scales support subdued backgrounds and interaction states.

## Typography

Bundle Poppins Regular, Medium, SemiBold, and Bold under `mobile/src/assets/fonts/`, with the included SIL Open Font License. The root layout loads these assets before showing screens. Use `font-sans` for regular body text and input text. Use `font-medium`, `font-semibold`, and `font-bold` for their corresponding Poppins faces; the Tailwind utility overrides select a real bundled face instead of synthesizing its weight.

Use bold 20–26px page headings, semibold 18–20px section headings, 14–16px body text, 12–14px metadata, and 11px tab labels. Keep body text in ink and supporting text in muted gray. Prices are orange and semibold or bold. Use sentence case for labels and clear, compact copy.

## Layout and surfaces

Use 16px screen gutters and around 16–24px between related sections. White sections sit against pale gray separators or backgrounds. Product and market imagery is prominent, with compact text beneath it. Cards have thin gray borders and 8px corners; category thumbnails and highlighted vendor cards use thin orange borders. Search fields are pale gray pills with an orange search icon. Inputs and buttons generally use 8px corners, consistent padding, and readable touch targets. Keep circular avatars and icon controls circular.

Consumer home shows a delivery-location header, search, square category images, horizontal nearby market cards, compact horizontal weekly vendor cards, and a two-column product grid. Display real content, availability, and location states rather than the reference's example names or figures. Loading, empty, unavailable, and error states share the same typography and palette.

## Authentication

The supplied Login Screen and four Registration Screen SVGs define the phone authentication layout. Login and registration use a market photo above a rounded white sheet, with orange supporting copy, a separate country-code control, and a footer link between the two screens. Verification and profile completion use white surfaces, 16px gutters, and bottom-aligned primary actions. Registration shows two numbered steps, with six code boxes on the first step and first name, last name, and optional contact email on the second. The welcome screen centers a blank peach-orange circle as the placeholder for the future logo.

Auth sizing follows the original application screens. Use 26px bold headings, 16px supporting text, inputs, button labels, and footer links. Phone prefixes use 18px text and 20px flags. Inputs use 16px padding, primary and social buttons use 16px vertical padding, and OTP cells are 56px tall with 20px digits. Login and registration use 24px sheet gutters, while verification and profile screens retain 16px gutters. Keep 8px control corners and 16–24px spacing between form controls and actions.

## Navigation and safe areas

Both consumer and vendor bottom tab bars use a full-width white background, a subtle gray top border, square outer edges, outline icons, and Poppins Medium labels. The active icon and label are orange; inactive items are muted gray. Consumer tabs are Home, My Orders, Notifications, and Profile. Vendor tabs are Home, My Products, and My Store.

Tab bars reserve at least 78px with a minimum of 14px bottom padding, expanded for the device's bottom safe-area inset. Keep content clear of the tab bar and gesture indicator. Detail screens remain outside the tab layouts. Use custom headers and SafeAreaView for screen content, including authentication screens.

## Snackbars

Custom snackbars use a compact Material-style inverse surface (`#322F35`) and light text (`#F5EFF7`), system typography at 14px with 20px line height, 4px corners, subtle elevation, and 16px horizontal padding. Keep them above the safe area and consumer tabs. Show with a 200ms fade and slight scale from 0.9 to 1, remain visible for five seconds, then fade out over 100ms before unmounting. Snackbars have no close button.
