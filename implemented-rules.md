# Implemented Rules

- Keep Palenque's JavaScript/TypeScript applications in the pnpm workspace under `apps/`, shared packages under `packages/`, and Supabase infrastructure at the repository root. Use Turborepo for build, typecheck, lint, test, and long-running app tasks.
- Keep the consumer/vendor mobile app and rider mobile app on compatible Expo, React, and React Native versions. Share the common native design color tokens through `@palenque/design-tokens` while each application declares its own dependencies.
- The rider application uses phone OTP authentication and the rider role. Its dashboard, deliveries, and profile use the shared Supabase backend. Delivery offers are available to all online riders until one accepts. Refresh on demand and screen focus without Realtime or nearest-rider matching.
- Put cross-app types and pure utilities in focused workspace packages. Keep platform clients and UI components app-local unless their runtime behavior is genuinely shared.
- Treat `@palenque/database-types` as generated output from the active local Supabase schema. Before regenerating, verify the local migration history matches all repository migrations; generate `public,graphql_public` types from the local stack, then format the output. Do not use a linked remote schema as the source when its migration history is behind the repository.

- Apply the consumer home SVG reference (`Home Screen (Full Overview).svg`) across every consumer, vendor, authentication, details, checkout, and application screen. Use Poppins typography, white surfaces, pale gray section spacing, modest 8px card/input corners, green status pills, and the redesigned white bottom tabs with orange active icons.
- Keep the redesign colors in the shared theme tokens and Tailwind presets: orange `#F26A3D`, green `#3D8055`, ink `#111827`, muted `#6B7280`, surface `#F3F4F6`, and border `#E5E7EB`. Native component color props must use the same shared theme tokens.
- Keep vendor product management screens separate from consumer product details. Switching back to consumer mode must unmount the vendor tabs and remove vendor navigation history while preserving the signed-in account.
- Keep `(vendor-tabs)` and `(consumer-tabs)` as siblings under `app/(app)`. Place standalone vendor dashboard screens in `(vendor-screens)`. Keep shared profile and consumer-facing vendor discovery and application screens in their existing routes.
- Use Supabase Auth SMS OTP for phone registration and phone sign-in. Keep email authentication deferred and treat the optional profile email as contact information. Complete registration without a delivery address. Address entry after registration is a separate follow-up.
- Offer Google and Facebook on mobile login and registration through Supabase OAuth, Expo Linking, and Expo WebBrowser. Require SMS to verify the mobile number during social registration. Accept provider authorization for returning social accounts with a verified number. Pre-fill the provider email where available and collect first and last names manually. Keep the verified mobile number visible in a locked field with a green checked verification label. Keep OAuth provider credentials in the ignored root environment, with placeholder-only templates for version control.
- Keep the orange welcome logo placeholder until the logo is finalized. Use local `auth.sms.test_otp` entries while testing without an SMS provider account.
- Match auth UI sizing to the original application screens, using 26px headings, 16px body and control text, generously padded inputs and buttons, and the original screen gutters.
- Prefer shared tmux sessions named after the project folder for application logs. Restart modified projects in their existing tmux session with a fresh build/cache after testing, leaving one instance running. Stop any temporary test processes. Leave projects running outside tmux in place.
- Prefer command- and script-based verification after implementation. Use an existing running app for visual smoke tests when the change affects the UI or when investigating a reported issue that requires looking at the app.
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

- Match the Transaction Cycle design at the existing mobile UI scale. Use Poppins, 16px gutters, the established primary orange, and the shared color tokens.
- Product Details supports up to five uncropped product photos with swipe navigation and page indicators. Use square orange plus and gray minus quantity buttons with at least 44px touch targets. Product Details offers Add to Basket.
- Basket groups products by vendor. The vendor chevron opens the vendor profile, and each group has its own Checkout action that opens Checkout directly. Remove the intermediate Review order screen and selection controls.
- Checkout offers Pickup and Delivery. Pickup records the chosen date and time window and shows a coming soon alert for View pickup location. Delivery requires a saved address. Keep the address-required warning above Place order when no delivery address is selected.
- Order confirmation uses a green success indicator and a receipt with order details, View order, and Continue shopping actions.

- Manage consumer delivery addresses through Profile’s My Address screen. Checkout Add address opens that screen and reloads owned addresses on return.
- Use Google Maps on web, Android, and iOS, with debounced Places (New) search and explicit suggestion selection before recentering. Keep server geocoding credentials out of client bundles. Google Geocoding is primary, with Places Details and LocationIQ available when that service fails.

- Let consumers set or clear the default delivery address in Add and Edit address. Replacing an existing default requires a custom confirmation that identifies the previous default; cancellation preserves the unsaved form. Apply the replacement atomically on the server and confirm again if another address became the default before saving.
- Keep the consumer's chosen delivery address locally per account, including after sign-out. Home displays its barangay, city, and province, and its address sheet lets the consumer choose another saved address. Without a local choice, select the default address or the earliest added address. Show "No location" and an Add address action when none exists. Checkout initially uses this same choice for Delivery, including when it is outside the first address page. Preserve a valid manual checkout choice during refresh and recalculate the fallback when a chosen address is removed. Home's nearby and distance calculations continue to use device location with the existing fallback.

- Sort basket vendor groups by their most recently added basket item first, with basket item ID breaking timestamp ties. Preserve product order within each vendor group.

- Vendor order badges count New orders with pending status, matching the Vendor Orders New tab.

- Popular Vendors accepts a completed vendor order whose parent has status pending_payment and payment_status pending, alongside parents with completed status. Preserve this developer-required allowance until the developer explicitly requests a change. Implementing payments alone does not authorize removing or tightening it.

- For stakeholder previews, Popular Vendors currently ranks eligible completed vendor orders across all dates. The Monday–Sunday window is disabled temporarily. This will be updated later, but keep the all-time behavior until the developer explicitly requests the update.

- Match consumer Home to the December 15 Home Screen.svg at the existing app scale: 56px category thumbnails, Popular Vendors with icon-free green market labels, and Recommended Products in one column of horizontal rows. Keep market cards and their stored location labels/icons, nearby ordering, and automatic product pagination. Preserve existing ranking by completed purchase volume, completed order count, proximity, and recency. View all opens the dedicated nearby public markets screen. Product plus buttons add one unit directly or open a portion-selection modal for portion-enabled products; guests are directed to login. Keep the existing all-time vendor scope and completed/pending-payment parent allowances.

- Offer Photo gallery and Browse files in the shared bottom-sheet style wherever the mobile app lets users upload images. Use Expo's gallery and document pickers, restrict file selection to the image formats accepted by that flow, and validate image contents and existing size limits before uploading. Preserve each flow's current preview, approval, and upload behavior.

- Product images from either source must stay uncropped. Profile images from either source must offer square cropping, then require avatar preview approval before upload. Canceling or leaving My Profile resets the preview. Confirm removal and delete its stored image.

- Use Lucide icons throughout mobile screens and shared components, preserving existing icon sizing and behavior. Retain the original Ionicons bag and basket icons as requested, including the 32px checkout empty-state basket, along with Google/Facebook brand assets and country flags where Lucide has no suitable equivalent. Match both bottom tab bars to the Home Screen.svg reference with 24px outline icons using a 1.5px stroke and smaller 10px Poppins Medium labels. Consumer tabs are Home, Explore, Orders, Notifications, and Profile, in that order. Use ClipboardList for the consumer Orders tab.
- Keep Explore as a UI-only discovery preview with local sample content and interactions, without backend or database connections. Match the existing consumer design system and neighboring tab screen scale.

- Keep local server environment files such as `apps/server/.env` ignored and out of version control. Use placeholder-only environment examples; never put Supabase service-role or secret keys in app bundles, committed environment files, or client-side configuration.
- Edge Functions may use the Supabase runtime-injected secret key for trusted operations. Ensure it is sent as the API key and not exposed as a user bearer token. Use a dedicated signing secret for retry tokens when appropriate, and preserve a controlled previous-secret verification window when rotating signing keys.
- Every new or changed public Supabase table, sequence, function, and policy must use least-privilege grants and row-level security. Profile reads must expose only approved public columns; private profile fields must be fetched through an authenticated owner-scoped path. Public catalog reads must filter to active products and approved vendors, while retaining explicitly required owner/cart/order access.
- Enforce security-critical state transitions in the database as well as the UI. Allowed vendor-order transitions are pending -> confirmed, pending -> cancelled, confirmed -> preparing, preparing -> ready, and ready -> completed. Trusted service operations may perform administrative changes.
- Apply and deploy `20261218000000_harden_public_profile_catalog_and_order_transitions.sql` to each Supabase environment before depending on its profile, catalog, default-privilege, and order-transition protections. Do not assume repository migrations match hosted database state; verify migration history and live policies.
- A credential removed from the current tree can still be exposed in prior Git commits. Rotate or revoke leaked credentials first; history rewriting is separate cleanup that requires coordinated ref updates and collaborator handling.

- Vendors can record cash payment and complete pickup orders only after the order reaches ready and the customer has collected and paid for it. Delivery orders stop at ready for vendor actions. The assigned rider records pickup, payment, and completion through trusted server operations. Acceptance must be atomic and report an already accepted delivery to competing riders.
- Use custom confirmations for vendor order and rider delivery actions. At pickup completion, record the vendor's selected actual pickup date and time separately from the customer's pickup schedule. Deliveries and order fulfillment use database enums.
- Show one product row on consumer Orders and up to three on vendor orders. Show up to three on rider cards with New request and one for other delivery statuses. Render full rows vertically and offer View more and View less when additional products exist. Use an initial skeleton for newly selected status filters and show an empty state after the selected query succeeds.
- Set rider availability to online after a successful explicit sign-in if the rider was offline. Preserve the rider's chosen availability during session restoration and token refresh.

- Keep rider phone login, registration, number verification, and profile completion in separate routes. Use the consumer authentication layout with rider content and keep OTP verification in the verify screen.
- Gate private mobile dashboards by database role, and require an approved store for vendor entry. Let eligible users enroll their current accounts in a missing consumer or rider role. Administrator accounts get only a different-account action in mobile permission screens. Keep dashboard role checks in backend and database access paths.
- Reuse the signed-in account’s loaded vendor role and approved store across dashboard screens. If an approved store needs to be loaded on direct entry, use the destination screen’s initial loading state. Show the vendor permission screen when access is denied.
- Confirm consumer and rider profile sign-out with the app’s custom confirmation style before starting sign-out or changing rider availability.

- Use the orange primary action for both profile logout confirmations. Use Logout terminology in the consumer dialog.
- Show successful role enrollment on the destination dashboard and successful profile logout after returning to the signed-out screen, using the existing snackbar style.
- Validate stored Supabase sessions with Auth before evaluating dashboard permissions. Send rejected credentials to login and offer a retry for temporary validation failures.

- For database-backed status filters, keep TanStack Query caches scoped to the account or store and filter criteria. Request fresh data on every status change, display the skeleton during a filter's initial load, and retain cached rows and successful empty states during background updates. Page data on the server and invalidate related lists after successful mutations. Defer new Supabase Realtime integrations until the dedicated Realtime work.

- Apply the same caching, refresh, and pagination behavior to the My Products category filters. Keep listing status as a product badge and availability control.

- For the four native order, product, and delivery filter screens, use the shared horizontal panel transition and automatic chip scrolling. Keep the header, chip styling, and floating actions in place while the panel moves.

- Recognize filter navigation only after a clear horizontal drag begins in the list pane. Keep scrolling, pull-to-refresh, taps, and child controls available. Select and refresh a neighbor on an accepted release, and preserve the existing tap animation and chip recentering.

- Keep consumer account, order, and vendor-application notifications in the consumer inbox. Place new orders and accepted or completed deliveries in the vendor inbox. Show new delivery requests in-app to eligible online riders and retain rider history in the database.
- Use private Supabase Broadcast channels to refresh server-backed notifications. Keep the seen badge local to the account and installation, and persist the read state in the database.
- Provide remote push through Expo and FCM for Android. Keep Firebase sending credentials in EAS and runtime secrets in Supabase. Use the existing development builds and local stack when verifying device delivery.

- Reuse the shared Expo launcher for mobile app run scripts. Resolve each app’s own local environment and Expo CLI from its package directory. Provide a Rider Android workspace command.

- Use the local Supabase startup command to recreate push worker Vault entries after clean database resets. Keep the worker secret in the ignored Edge Function environment file and out of migrations and seeds.

- Use PostgreSQL enums for notification columns with a fixed set of values. Use text for open-ended values such as custom messages and provider errors.

- Use private database Broadcast for marketplace refresh signals scoped to the affected role and account. Refresh only affected details during live operation, then catch up on reconnect and foreground.
- Show new Rider requests in an app-wide modal with photos and direct accept, decline, and minimize actions. Minimize the modal after ten seconds and keep eligible requests available on Rider Home.
- Keep Rider modal dismissal local to the installation and account. Identify each offer by its notification ID and creation time so fresh local databases can reuse IDs.
- Ask the rider to confirm Accept and Decline from the global request modal using the same confirmation as the delivery screens.
