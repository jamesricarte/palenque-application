# Implemented Rules

- Keep Palenque's JavaScript/TypeScript applications in the pnpm workspace under `apps/`, shared packages under `packages/`, and Supabase infrastructure at the repository root. Use Turborepo for build, typecheck, lint, test, and long-running app tasks.
- Keep the consumer/vendor mobile app and rider mobile app on compatible Expo, React, and React Native versions. Share the common native design color tokens through `@palenque/design-tokens` while each application declares its own dependencies.
- Keep the rider app's current dashboard, deliveries, earnings, and profile preview local-only. Do not add rider authentication, backend calls, or database changes until requested.
- Put cross-app types and pure utilities in focused workspace packages. Keep platform clients and UI components app-local unless their runtime behavior is genuinely shared.
- Treat `@palenque/database-types` as generated output from the active local Supabase schema. Before regenerating, verify the local migration history matches all repository migrations; generate `public,graphql_public` types from the local stack, then format the output. Do not use a linked remote schema as the source when its migration history is behind the repository.

- Apply the consumer home SVG reference (`Home Screen (Full Overview).svg`) across every consumer, vendor, authentication, details, checkout, and application screen. Use Poppins typography, white surfaces, pale gray section spacing, modest 8px card/input corners, green status pills, and the redesigned white bottom tabs with orange active icons.
- Keep the redesign colors in the shared theme tokens and Tailwind presets: orange `#F26A3D`, green `#3D8055`, ink `#111827`, muted `#6B7280`, surface `#F3F4F6`, and border `#E5E7EB`. Native component color props must use the same shared theme tokens.
- Keep vendor product management screens separate from consumer product details. Switching back to consumer mode must unmount the vendor tabs and remove vendor navigation history while preserving the signed-in account.
- Use Supabase Auth SMS OTP for phone registration and phone sign-in. Keep email authentication deferred and treat the optional profile email as contact information. Complete registration without a delivery address. Address entry after registration is a separate follow-up.
- Offer Google and Facebook on mobile login and registration through Supabase OAuth, Expo Linking, and Expo WebBrowser. Require SMS to verify the mobile number during social registration. Accept provider authorization for returning social accounts with a verified number. Pre-fill the provider email where available and collect first and last names manually. Keep the verified mobile number visible in a locked field with a green checked verification label. Keep OAuth provider credentials in the ignored root environment, with placeholder-only templates for version control.
- Keep the orange welcome logo placeholder until the logo is finalized. Use local `auth.sms.test_otp` entries while testing without an SMS provider account.
- Match auth UI sizing to the original application screens, using 26px headings, 16px body and control text, generously padded inputs and buttons, and the original screen gutters.
- Prefer shared tmux sessions named after the project folder for application logs. Restart modified projects in their existing tmux session with a fresh build/cache after testing, leaving one instance running. Stop any temporary test processes. Leave projects running outside tmux in place.
- After OTP verification, incomplete accounts from either registration or login must have Complete Profile as the only root navigation route. Remove consumer tabs and previous auth history so Back cannot reach an unfinished account's consumer profile. Reopening the app resumes Complete Profile through the existing entry flow.
- Keep the OTP resend countdown at two minutes. Use the shared cross-platform snackbar for successful login after consumer-tab entry and for logout failure. During logout, preserve profile display details until unmount, show loading only in the Logout button, and await successful Supabase sign-out before redirecting.
- Keep the custom snackbar with a compact Paper-style appearance, system typography, entrance/exit fades, no close button, and a five-second visible duration. Dim only the Resend code label while unavailable and restore its original orange styling when enabled.
- Keep the vendor approval portal in `apps/admin/` as a React app. Apply the relevant Next.js project rules to its `src/` structure, aliases, feature hooks, and service layer. Reuse the mobile design system and Supabase Auth SMS flow. Handle vendor approval through the existing Supabase Edge Functions backend.
- Use Palenque as the platform name across the applications, metadata, and documentation.
- Use `public.user_roles` as the single source of truth for role assignments, joined to `public.roles`. Verify administrator access on the backend and in database functions. Role assignments and role definitions can only be changed through trusted database administration or server operations.
- Use Supabase Realtime Postgres Changes for vendor application updates in the admin dashboard. Keep manual Refresh and preserve the current filters and pagination during live updates.
- Use selectable modal bottom sheets for vendor product category/unit fields and the vendor application Public Market field. Keep the shared fading backdrop, sliding panel, drag handle, safe-area padding, selected indicator, backdrop dismissal, and downward drag dismissal; closed public markets remain visible and cannot be selected.
- Collect stock in the selected selling unit. Allow up to three decimal places for kilogram and 500 g stock, and collect whole numbers for other units. Keep the Philippine peso symbol visible beside the product price input. Create vendor products through the authenticated `vendor-products` Edge Function so image storage and product ownership checks remain on the server.

- Keep `palenque` as the sole configured mobile custom URL scheme and use `palenque://auth/callback` for native OAuth. Match the OAuth callback to the shared authentication layout, typography, color tokens, and primary actions.

- Let vendors enable portions on kilogram and 500 g listings. Price each portion by weight, rounded to centavos. All portions of a listing share its available stock.
- Check out one vendor per order. Use cash at pickup or on delivery and charge the existing ₱50 delivery fee on delivery orders only. Delivery requires a saved address owned by the buyer.

- Keep all ordering and vendor product screens at the original mobile UI scale and use the established brand orange primary-500. Product Screen.svg and Cart Screen.svg guide layout. The additional cart inspiration image does not define the app’s colors, typography, or control sizing.

- Match Product Screen.svg explicitly for product details and cart control styling, including outlined circular quantity buttons. Keep the authored content in reference blank areas. Product details offers Add to Cart only. Show an address-required warning above Place order whenever Delivery has no selected address.

- Preserve the current product/cart UI composition and outlined quantity-button style while matching the original screen scaling from Git. Use the original text, image, spacing, and button sizes.

- Keep fulfillment, Order Summary, and Checkout on the selected vendor’s separate cart-review screen. Main cart retains vendor groups, selection circles, and View links. Opening a group selects it and opens its review.

- In the main cart, tapping a vendor selection circle opens Review order immediately, using the same action as the vendor group header.

- Manage consumer delivery addresses through Profile’s My Address screen. Checkout Add address opens that screen and reloads owned addresses on return.
- Use Google Maps on web, Android, and iOS, with debounced Places (New) search and explicit suggestion selection before recentering. Keep server geocoding credentials out of client bundles. Google Geocoding is primary, with Places Details and LocationIQ available when that service fails.

- Let consumers set or clear the default delivery address in Add and Edit address. Replacing an existing default requires a custom confirmation that identifies the previous default; cancellation preserves the unsaved form. Apply the replacement atomically on the server and confirm again if another address became the default before saving.
- Keep the consumer's chosen delivery address locally per account, including after sign-out. Home displays its barangay, city, and province, and its address sheet lets the consumer choose another saved address. Without a local choice, select the default address or the earliest added address. Show "No location" and an Add address action when none exists. Checkout initially uses this same choice for Delivery, including when it is outside the first address page. Preserve a valid manual checkout choice during refresh and recalculate the fallback when a chosen address is removed. Home's nearby and distance calculations continue to use device location with the existing fallback.

- Sort cart vendor groups by their most recently added cart item first, with cart item ID breaking timestamp ties. Preserve product order within each vendor group.

- Vendor order badges count New orders with pending status, matching the Vendor Orders New tab.

- Popular Vendors accepts a completed vendor order whose parent has status pending_payment and payment_status pending, alongside parents with completed status. Preserve this developer-required allowance until the developer explicitly requests a change. Implementing payments alone does not authorize removing or tightening it.

- For stakeholder previews, Popular Vendors currently ranks eligible completed vendor orders across all dates. The Monday–Sunday window is disabled temporarily. This will be updated later, but keep the all-time behavior until the developer explicitly requests the update.

- Match consumer Home to the December 15 Home Screen.svg at the existing app scale: 56px category thumbnails, Popular Vendors with icon-free green market labels, and Recommended Products in one column of horizontal rows. Keep market cards and their stored location labels/icons, nearby ordering, and automatic product pagination. Preserve existing ranking by completed purchase volume, completed order count, proximity, and recency. View all opens the dedicated nearby public markets screen. Product plus buttons add one unit directly or open a portion-selection modal for portion-enabled products; guests are directed to login. Keep the existing all-time vendor scope and completed/pending-payment parent allowances.

- Offer Photo gallery and Browse files in the shared bottom-sheet style wherever the mobile app lets users upload images. Use Expo's gallery and document pickers, restrict file selection to the image formats accepted by that flow, and validate image contents and existing size limits before uploading. Preserve each flow's current preview, approval, and upload behavior.

- Product images from either source must stay uncropped. Profile images from either source must offer square cropping, then require avatar preview approval before upload. Canceling or leaving My Profile resets the preview. Confirm removal and delete its stored image.

- Use Lucide icons throughout mobile screens and shared components, preserving existing icon sizing and behavior. Retain the original Ionicons cart/bag and basket icons as requested, including the 32px checkout empty-state basket, along with Google/Facebook brand assets and country flags where Lucide has no suitable equivalent. Match both bottom tab bars to the Home Screen.svg reference with 24px outline icons using a 1.5px stroke and smaller 10px Poppins Medium labels. Consumer tabs are Home, Explore, Orders, Notifications, and Profile, in that order. Use ClipboardList for the consumer Orders tab.
- Keep Explore as a UI-only discovery preview with local sample content and interactions, without backend or database connections. Match the existing consumer design system and neighboring tab screen scale.
