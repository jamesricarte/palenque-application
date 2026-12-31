# Palenque design system

The current Home reference is the designer's **Home Screen.svg**, updated December 15, 2026; the earlier **Home Screen (Full Overview).svg** establishes the shared design foundation. Use its clean, light marketplace style across consumer, vendor, authentication, checkout, product, order, profile, search, and application screens.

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
| Errors and basket badge                                      | `#FB2C36` | `danger`                   |

Native component props use the shared `themeColors` from `packages/design-tokens/`. The mobile app re-exports these tokens from `apps/mobile/src/constants/theme.ts`; NativeWind presets in each app mirror the same palette. Use named presets rather than raw color literals in screens. Orange and green tint scales support subdued backgrounds and interaction states.

## Typography

Bundle Poppins Regular, Medium, SemiBold, and Bold with the included SIL Open Font License in the mobile and rider apps. Their root layouts load these assets before showing screens. Use `font-sans` for regular body text and input text. Use `font-medium`, `font-semibold`, and `font-bold` for their corresponding Poppins faces; the Tailwind utility overrides select a real bundled face instead of synthesizing its weight.

Use bold 20–26px page headings, semibold 18–20px section headings, 14–16px body text, 12–14px metadata, and 10px tab labels. Keep body text in ink and supporting text in muted gray. Prices are orange and semibold or bold. Use sentence case for labels and clear, compact copy.

## Layout and surfaces

Use 16px screen gutters and around 16–24px between related sections. White sections sit against pale gray separators or backgrounds. Product and market imagery is prominent, with compact text beneath it. Cards have thin gray borders and 8px corners; category thumbnails and highlighted vendor cards use thin orange borders. Search fields are pale gray pills. Inputs and buttons generally use 8px corners, consistent padding, and readable touch targets. Keep circular avatars and icon controls circular.

Consumer home follows Home Screen.svg at the existing app scale. Its search pill uses a muted gray icon. The horizontal nearby market cards show a gray pin beside the market location and a green storefront beside the partnered vendor count. Popular Vendors cards have a light gray outline and place the vendor photo beside the name, category, and green market label without a leading icon. Home categories use 56px orange-bordered image buttons. Recommended Products uses one column of compact horizontal rows with an 80px product image, name, orange price, category, vendor avatar and name, a green availability pill, and an orange plus control. Rows load more automatically as shoppers scroll. Plus quick-adds one unit, while portion-enabled products open a weight-selection bottom sheet before adding. Nearby Public Markets retains its horizontal cards and adds View all, opening a dedicated nearby-ordered list with large market photos, location, partnered vendor counts, distance where available, and Show more markets. Loading, empty, unavailable, and error states share the same typography and palette.

## Icons

Use Lucide icons throughout the mobile application, preserving each existing control's icon size, color, and touch target. Use appropriate outline equivalents with the default 2px stroke, except for bottom tab icons, which use a 1.5px stroke to match Home Screen.svg. Retain the original Ionicons bag and basket icons as requested, including `bag-outline` basket navigation and `bag-add-outline` quick add and the 32px `basket-outline` checkout empty state. Keep Google and Facebook brand assets and country flags, which have no suitable Lucide equivalents.

## Explore

Explore is a UI-only discovery preview with local sample content and interactions, without backend or database connections. Use a plain 20px header, the Home-style search field, and a compact sample-content caption. Retain 48px orange-bordered image categories, a horizontal market-card strip with 96px images, and a two-column product grid with 2:1 images. Keep Poppins, 16px gutters, 14px card titles, 12px supporting text, 16px prices, white surfaces, pale gray separators, modest corners, and the shared orange and green palette. Avoid extra promotional panels or decorative icon treatments.

## Authentication

The supplied Login Screen and four Registration Screen SVGs define the phone authentication layout. Login and registration use a market photo above a rounded white sheet, with orange supporting copy, a separate country-code control, and a footer link between the two screens. Verification and profile completion use white surfaces, 16px gutters, and bottom-aligned primary actions. Registration shows two numbered steps, with six code boxes on the first step and first name, last name, and optional contact email on the second. The welcome screen centers a blank peach-orange circle as the placeholder for the future logo.

Auth sizing follows the original application screens. Use 26px bold headings, 16px supporting text, inputs, button labels, and footer links. Phone prefixes use 18px text and 20px flags. Inputs use 16px padding, primary and social buttons use 16px vertical padding, and OTP cells are 56px tall with 20px digits. Login and registration use 24px sheet gutters, while verification and profile screens retain 16px gutters. Keep 8px control corners and 16–24px spacing between form controls and actions.

Google and Facebook registration uses three steps. Start on the profile form with blank name fields for manual entry, a shaded read-only provider email when available, and the existing mobile and country-code controls. The shared OTP screen follows. After verification, return to the profile form and keep the verified mobile number in a shaded read-only field and show a green checkmark-circle beside Mobile Number Verified. Enable Save & Continue once the verified number and required names are present. Returning social users with a verified number go to Home after authorization or resume Complete Profile if onboarding is unfinished.

The OAuth callback reuses the login market photo and rounded white sheet. A pale orange circular sign-in icon introduces a 26px Poppins heading and orange supporting copy. Failures appear in a pale gray bordered notice with a red outline alert icon and readable ink text; the full-width orange Back to login action sits near the bottom with muted guidance. The pending state uses the same layout with an orange spinner and clear sign-in status.

For dashboard permission errors, center a 40px orange shield in a pale orange circle above the 26px Poppins heading and muted copy on a white safe-area surface. Use a full-width orange primary button and a muted secondary action when there are two choices. Profile logout confirmations use the existing dimmed backdrop, white dialog, bordered Cancel button, and orange primary confirmation button. The consumer dialog uses Logout to match the profile action.

## Navigation and safe areas

Both consumer and vendor bottom tab bars use a full-width white background, a subtle gray top border, square outer edges, 24px Lucide outline icons with a 1.5px stroke, and 10px Poppins Medium labels. The active icon and label are orange; inactive items are muted gray. Consumer tabs are Home, Explore, Orders, Notifications, and Profile, in that order; Orders uses Lucide ClipboardList. Vendor tabs are Home, My Products, Notifications, and My Store. The Notifications tab badge counts alerts the user has yet to see on the current installation.

The Notifications inbox uses white rows with a pale orange background and orange dot for unread alerts. Each row shows a Lucide icon, title, body, and readable timestamp. Tapping the row opens its related screen and marks the notification as read.

Android push settings use a Palenque-branded switch for the user's preference on that device. A separate status shows whether delivery is active, paused, updating, or off. When Android permission prevents delivery, the card provides an Open Android settings action.

Tab bars reserve at least 78px with a minimum of 14px bottom padding, expanded for the device's bottom safe-area inset. Keep content clear of the tab bar and gesture indicator. Detail screens remain outside the tab layouts. Use custom headers and SafeAreaView for screen content, including authentication screens.

## Rider mobile application

The Palenque Rider app uses the same Poppins faces, orange and green palette, white cards, pale gray workspace, 16px gutters, and 8–12px corners. Rider login and registration use a delivery rider photo above the rounded white auth sheet. Number verification and rider profile completion follow the mobile app’s two-step registration layout, with six OTP boxes and bottom-aligned actions.

The dashboard leads with the rider's availability switch, today's earnings/trips/rating, and one active delivery card with pickup and drop-off details. Keep status and route information easy to scan, with orange for active actions and green for ready/positive states. The bottom tabs are Home, Deliveries, and Profile, in that order. Use 24px Lucide outline icons with a 1.5px stroke, 10px Poppins Medium labels, square corners, and the same safe-area sizing as the existing mobile tabs.

## Vendor application admin

The React portal uses the mobile app's Poppins font files, market photography, and Palenque palette. It places a white top bar above a pale gray workspace, with thin borders and 8px corners on cards and controls. The application queue uses a table at desktop widths and stacked records on small screens. Use orange for primary actions, green pills for approved applications, and a dedicated detail route for the approval decision.

New vendor submissions show a compact green notice near the bottom of the admin workspace for five seconds. Background updates preserve the current queue and filters. A connection interruption shows an inline notice with a Reconnect action, and manual Refresh remains available.

## Snackbars

Custom snackbars use a compact Material-style inverse surface (`#322F35`) and light text (`#F5EFF7`), system typography at 14px with 20px line height, 4px corners, subtle elevation, and 16px horizontal padding. Keep them above the safe area and consumer tabs. Show with a 200ms fade and slight scale from 0.9 to 1, remain visible for five seconds, then fade out over 100ms before unmounting. Snackbars have no close button.

## Vendor form selectors

Vendor product category and unit fields, including editing, and the vendor application Public Market field open shared bottom sheets. Keep the field as a bordered white control with muted placeholder text and a downward chevron. The sheet uses a white surface with rounded upper corners, a centered gray drag handle, a semibold title, a close icon, and separated full-width option rows. Mark the selected row with an orange checkmark, and show closed markets with muted text and a Closed description.

Fade the dark backdrop independently while the panel slides from the bottom. Reserve bottom safe-area padding, constrain long option lists to 70% of the screen, and allow scrolling. Dismiss through the backdrop, close icon, system Back, or downward header drag; paused drags below half the sheet height return without bouncing. Dismiss the keyboard when opening.

Add Products displays a persistent Philippine peso symbol at the left of the price input and a separate Current stock field below the price/unit row. Keep the existing Poppins typography, palette, input corners, and orange Save Product action.

## Consumer ordering

Product Details uses a wide photo gallery with up to five images, smooth horizontal swiping, and page indicators. An availability pill sits alongside the name and unit price. The vendor card links to the vendor profile. Portion-enabled products show a segmented 250 g, 500 g, 1 kg, and Custom selector. Quantity controls use a gray square minus and orange square plus with 44px touch targets. The fixed footer displays the subtotal and Add to Basket.

Basket groups items in bordered cards by vendor. Each header opens the vendor profile, and each card includes quantity controls, removal, Add more items, a subtotal, and Checkout. Checkout opens directly for that vendor.

Checkout uses a segmented Pickup and Delivery selector. Pickup shows View pickup location, a date picker, and time windows. Delivery shows the saved address selector and the address-required warning when needed. Both modes show an order summary, payment method, breakdown, and a fixed footer with the total and Place order. Confirmation uses a green success indicator and a receipt with View order and Continue shopping actions.

Keep centered 20px titles, the 250px product image, 16px gutters, modest corners, Poppins, and the established primary orange.

## Delivery address management

My Address uses the established pale workspace, white 8px bordered cards, 20px header, and 16px address text. Each card shows its database-backed address type, optional default indicator, and Edit and Delete actions. Add address stays in a white bottom action tray.

Add and Edit address use a white screen with a search field, suggestions, current-location action, and a 260px map. The selected location appears beneath the map, followed by editable address details and address-type choices. Use the brand orange for selection and Save address, and reserve red for validation or deletion. Keep the loading, missing-location, and map-unavailable messages readable at the same scale as checkout.

Place Set as default address beneath the address-type choices in a white bordered card with an orange native switch, 16px semibold label, and muted supporting text. Replacing another default opens a centered white confirmation modal over the fading dark backdrop. Show the current default address on a pale surface, use a bordered Cancel action and orange Continue action, and allow dismissal through Cancel, the backdrop, or system Back before saving. Keep 8px corners, Poppins text, and 56px action targets. Errors and saving feedback remain inside the modal.

## Image-source selection

Add Products, Edit Product, and My Profile open the shared option bottom sheet when selecting an image. Use the title Choose image source with two full-width rows, Photo gallery and Browse files, and preserve the existing sheet typography, colors, drag handle, safe-area spacing, fade/slide transitions, and dismissal controls. Native system pickers open after the sheet dismisses. Add Products and Edit Product import the image without cropping from either source. My Profile opens the same square drag-and-zoom crop screen for either source, then shows the cropped avatar with compact approve and cancel buttons. Its redesigned page uses a centered avatar card and simple bordered information rows. Edit Product retains its existing approve/cancel photo-preview controls.

## My Profile

Use the established white header, pale workspace, thin border cards, Poppins typography, orange actions, and 16px gutters. Center a large circular avatar and the account name in the first card. Image selection opens the shared source sheet, then the square crop editor for either source. Show the cropped image in the avatar with compact icon buttons to approve or cancel before uploading. Offer a separate Remove action when an image exists, confirmed in a dimmed-backdrop modal. Present personal and contact details in grouped white cards with small orange icon surfaces.

## Rider deliveries and vendor orders

Use the consumer order presentation for vendor and rider orders with white bordered cards, Poppins typography, green status pills, vendor avatars, 52px product thumbnails, quantity labels, and readable delivery locations. Details open outside the tab navigator. Vendor orders waiting for a rider show three dots pulsing in sequence. Rider Home shows availability, delivery requests, and daily delivery counts.

Use the same status action styling for vendor pickup and delivery orders. Show full product rows vertically. Consumer order cards and rider cards past New request show one product by default. Vendor order cards and rider cards with New request show up to three. Use View more and View less when the card has additional products. On rider delivery cards, put the date and time near the bottom, followed by the address and status actions. Match filtered empty states and loading skeletons to consumer Orders.

Use a white bordered card for the consumer order summary, with a divider before the totals and a separate white payment card. In rider delivery details, show the order number, date and time, then status. Use matching pickup and drop-off rows with the avatar beside the name and address.

Use custom confirmation dialogs with a dimmed backdrop, a bordered Cancel action, and a brand action to confirm the change. The pickup completion dialog opens with the device's current date and time and offers a control to restore the current time. Separate scheduled pickup from actual pickup in vendor order details. Show rider assignment and delivery milestones alongside the order details.
