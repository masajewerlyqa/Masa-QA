# Masa iOS App Review Information Notes (Guideline 2.1 reply)

Bundle ID: com.masajewelry.app. Drafted against the code in `masa-mobile/` and the Next.js backend at the repo root. Everything below was checked in code; items that need a person at Masa are written as placeholders in angle brackets.

## Before you paste (team checklist)

1. Create two demo accounts on production, both with confirmed email: one buyer, one approved seller with a store, a few active products, and one order in the seller queue. Put the credentials in the four placeholders only in App Store Connect (never in git; `REVIEW_ACCOUNTS.md` is already git-ignored).
2. Give the demo buyer at least one non-cancelled order that contains a product with several approved reviews written by other users. Reasons: only customers with a non-cancelled order of that product can write a review (`masa-mobile/src/services/reviewService.ts:76`), and the reviewer needs foreign reviews on screen to try Report and Block.
3. Ship branch `app-review-ugc-report-block` first: apply migration `supabase/migrations/058_content_reports_and_user_blocks.sql` to the production Supabase project, run `supabase/tests/058_content_reports_verify.sql` in the SQL editor (it rolls back and must print ALL CHECKS PASSED), deploy the web app, then file one report from a device and resolve it in `/admin/reports`.
3a. Set `APPLE_TEAM_ID`, `APPLE_KEY_ID` and `APPLE_PRIVATE_KEY` (a Sign in with Apple key from developer.apple.com, contents of the .p8 file) on Vercel. Optional `APPLE_CLIENT_ID` defaults to `com.masajewelry.app`. Without them, deleting an Apple-linked account still works but Apple tokens are not revoked (5.1.1(v)).
3b. Build a new iOS binary from that branch. The current build in review has none of these fixes.
4. Fill the company placeholders in section 6.
5. Confirm the two statements marked CONFIRM in the paste block (seller fee handling, report response time).
6. Use a physical iPhone, a fresh install, English language, and record in one take or in clearly labeled clips.
7. App Store Connect also needs: Privacy Policy URL `https://masajewelry.com/privacy` (already set in `masa-mobile/app.json` extra), a support URL, and a working support contact. See open risks.

## Paste block for App Store Connect > App Review Information > Notes

Plain text, about 3,900 characters. Paste everything between the two lines.

----- BEGIN PASTE -----
Masa is a marketplace for jewelry and gold from verified jewelers in Qatar. Buyers browse and order physical jewelry. Sellers apply, are approved by our team, then list products and manage orders. A guest can browse without an account.

DEMO ACCOUNTS (both already email-verified, no code or link needed)
Buyer: <BUYER_EMAIL> / <BUYER_PASSWORD>
Approved seller: <SELLER_EMAIL> / <SELLER_PASSWORD>
New email sign-ups must open a confirmation link we send by email. There is no SMS or one-time code. Continue with Apple and Continue with Google need no email step.

WHAT EACH ROLE SEES
Guest: Home, Discover, product pages, store pages, gold prices, Zakat, Sell gold, AI Advisor. Cart, checkout, wishlist, orders and reviews ask the user to sign in.
Buyer: everything above plus cart, checkout, orders, wishlist, notifications, saved addresses, reviews, Settings.
Seller: a Dashboard card on the Profile tab with products, orders, reviews, store hours, policies and settings.

SCREEN RECORDING
Attached, recorded on a physical iPhone from launch. It shows browsing, product, cart and checkout up to the payment method step, registration (email and Sign in with Apple), login, account deletion, reviews with Report and Block, the seller application, and how payment works.

ACCOUNT DELETION
Profile tab > Settings > Delete account > Delete my account > type DELETE > Permanently delete.

USER-GENERATED CONTENT
Buyers can review a product only after ordering it. New reviews are held as Pending until an admin approves them. Every review has a More actions menu with Report review and Block. Block hides that reviewer's reviews for the viewer and also files a report. Products and stores can be reported too. Reports go to an admin queue at /admin/reports in our web admin. Our terms prohibit abusive content. [CONFIRM] We act on reports within 24 hours.

PAYMENTS AND IN-APP PURCHASE
The app has no in-app purchases and no payment SDK. Buyers pay for physical goods delivered in Qatar, by Cash on Delivery or Card on Delivery (courier card terminal) when the order arrives. Nothing is charged in the app (Guideline 3.1.3(e)). The iOS build shows no seller plan price and no payment instructions or payment links. [CONFIRM] Any one-time merchant onboarding fee is arranged directly between Masa and the business outside the app, and no app feature or digital content is unlocked by paying it.

EXTERNAL SERVICES
Supabase (sign-in, database, file storage). Sign in with Apple. Google Sign-In. Our API on Vercel (orders, account deletion, market prices). Resend (transactional email such as order and application emails). OpenStreetMap tiles for the delivery map (MapLibre). Public gold price sources, read by our server, for the gold price screen. The AI Advisor is rule-based on our own catalog and calls no third-party AI service. No push notifications, no ads, no analytics SDK.

REGIONAL DIFFERENCES
Masa serves Qatar. Delivery country is fixed to Qatar. Prices show in USD or QAR (menu currency selector). The app is in English and Arabic with right-to-left layout. Gold prices are shown in QAR per gram. On iOS only, seller plan fees are not shown.

REGULATED INDUSTRY
Jewelry and precious metals retail in Qatar. Operator: <COMPANY_LEGAL_NAME>, Commercial Registration <CR_NUMBER>, <MOCI_LICENSE_REFERENCE>, address <REGISTERED_ADDRESS>. Sellers must upload a trade license or certificate in their application, and our team reviews it before approval. Documents are available on request: <CONTACT_EMAIL>.

Contact for review questions: <CONTACT_NAME>, <CONTACT_EMAIL>, <CONTACT_PHONE>.
----- END PASTE -----

## Reply-to-Apple version, longer (answers the 2.1 questions in Apple's order)

### 1. Screen recording shot list

Record on a physical iPhone, portrait, English. Use a fresh install so the welcome flow shows. Labels are from `masa-mobile/src/i18n/en.ts` and `masa-mobile/src/i18n/mobileOverrides.ts`. Use throwaway accounts for registration, deletion and the seller application so the two demo accounts stay intact.

Part A: launch, browse, product

1. Cold launch. Welcome screen shows "Luxury jewelry, in the palm of your hand" with trust items "Secure payments", "Verified sellers", "Authentic pieces". Tap "Browse as a guest".
2. Home tab ("Home"). Slowly scroll past "Categories", "Best sellers", "Offers for you", "New arrivals", "Stores". Show the tool tiles "AI Advisor", "Gold prices", "Zakat", "Sell gold". Tap "Gold prices", show the QAR gold price screen, go back.
3. Tap the "Discover" tab, search "ring" in the search field ("Search products, brands, categories"), open a result.
4. Product details screen: swipe the images, show the price. Tap the tabs "Description", "Specifications", "Reviews", "Delivery" in turn.
5. Tap the store name to open the store profile (name, rating, products, location map). Go back.
6. Tap "Add to Cart" while signed out. Show that sign in is requested only at this point (Cart tab shows the "Sign in" button). This proves browsing needs no login.

Part B: registration (two methods)

7. Profile tab. Guest card "Your MASA account". Tap "Create an account".
8. Registration screen (title "Create account", subtitle "Join MASA"). Show both social buttons "Continue with Apple" and "Continue with Google" and the buyer path button "Continue as buyer".
9. Sign in with Apple: tap "Continue with Apple", complete the system sheet with Face ID, return to the app signed in. Open Profile tab to show the signed-in state, then Profile > "Sign out".
10. Email registration: Profile > "Create an account", type a fresh email and password (at least 8 characters, letters and numbers), tap "Create Account". Show the message "Check your inbox to verify your email, then sign in." Switch to Mail, tap the confirmation link, return to the app.

Part C: login

11. Profile > "Sign in". Screen title "Welcome back". Enter <BUYER_EMAIL> and <BUYER_PASSWORD>, tap "Sign In". Land on the Profile tab showing the buyer card and the "My account" menu: "Orders", "Wishlist", "Notifications", "Saved addresses", "Settings".

Part D: cart, checkout, payment step

12. Discover > open a product > tap "Add to Cart". Open the "Cart" tab ("Shopping Cart"). Change quantity once. Tap "Proceed to Checkout".
13. "Secure Checkout" screen: show "Order Summary" with "Subtotal", "Delivery", "Total". Fill "Full Name", "Phone Number", "City / Area", "Building Type". In "Exact Delivery Location" tap the map or the locate button. iOS shows the location permission prompt (text: used only while the app is open to pin the delivery address). Allow While Using the App.
14. Scroll to "Payment Method". Show the two options "Cash on Delivery" and "Card on Delivery" and the banner that no payment is taken now. Say in a voiceover or caption: "No card details are entered in the app. The buyer pays the courier on delivery."
15. Stop on this screen. Do not tap "Place Secure Order" unless you want a real test order in the seller queue (the demo seller shows an order already).

Part E: user-generated content, Report and Block

16. Open a product that has reviews. Tap the "Reviews" tab. Show reviews with the "Verified purchase" line.
17. Scroll to "Write a review". With the demo buyer (has an order) show "Your rating", "Title (optional)", "Comment (optional)". Tap 5 stars, type a short comment, tap "Submit review". The review appears with a "Pending" badge, and the text says it awaits moderation. This shows reviews are pre-moderated.
18. Open "More actions" on another user's review. Show "Report review" and the block action ("Block <name>"). Tap "Report review". Sheet "Why are you reporting this?" lists "Spam or advertising", "Offensive or abusive", "Misleading or fraudulent", "Something else". Choose one, optionally add details, tap "Send report". Show "Thanks for reporting".
19. On the same review tap "More actions" > block action. Dialog "Block this reviewer?" with "Block" and "Cancel". Tap "Block". Show "Reviewer blocked" and that the reviews by that user disappear from the list.
20. On the product details screen show the "Report listing" action. On the store profile screen show "Report store". Tap one and show the same report sheet. (Names from the new moderation labels. Adjust to the final UI.)
21. Signed-out check: sign out, open the same review menu, tap Report. Show "Sign in to report content".
22. Optional 15 seconds on a laptop screen, not the phone: web admin `/admin/reports` listing the report just sent, and `/admin/reviews` showing a Pending review with approve and reject. State this in a caption.

Part F: account deletion

23. Sign in with a throwaway account. Profile tab > "Settings" row under "My account" (or the gear icon in the top bar). The "Settings" screen opens.
24. Scroll to the bottom red card "Delete account" ("Permanently delete your MASA account and personal data."). Tap "Delete my account".
25. Warning "This action cannot be undone." appears. Type DELETE into the field ("Type DELETE to confirm"). Show that "Permanently delete" is disabled until the word matches, then tap it.
26. App returns to Home signed out. Try signing in with the deleted account to show it no longer works.

Part G: seller application

27. Sign in with a throwaway account (not the demo ones). Profile tab > card "Become a seller" ("Open your storefront and reach verified buyers.").
28. "Choose your plan" screen: show the "Basic" and "Premium" cards with product limit and commission rows. On iOS no registration fee row appears. Tap "Select Plan".
29. "Seller application" screen: fill "Brand / store name", "Contact person", "Email", "Phone", "Store location", "Store description". Tap "Upload license / certificate *" and pick a file from Photos or Files. Tap "Submit application".
30. "Application submitted" screen with "Your selected plan" and the review note. Tap "Go to my account". Reopen the Become a seller card to show the status "Under review" and the line saying next steps were emailed.
31. Sign out. Sign in as <SELLER_EMAIL>. Profile tab shows the "Dashboard" card ("Manage your store, products and orders."). Open it, show "Total Revenue", "Total Orders", "Products Listed", then the "Products" tab with "Add Product", then "Recent Orders".

Part H: how paid content is handled

32. Show one more time the checkout "Payment Method" step (Cash on Delivery or Card on Delivery) and the order detail under Profile > "Orders" with the chosen method.
33. End on the Profile tab. Caption: "Masa sells physical jewelry only. There are no in-app purchases, subscriptions, coins or digital goods."

### 2. Purpose and target audience

Masa is a jewelry and gold marketplace for the Qatar market. Sources: `masa-mobile/src/constants/infoPages.ts` (About: "a trusted intelligent jewelry marketplace connecting buyers with verified sellers across Qatar and beyond"), the About page `app/(site)/about/page.tsx`, and the welcome text in `masa-mobile/src/i18n/mobileOverrides.ts`.

Problem: buying jewelry and gold online is hard to trust (authenticity, price transparency, real reviews). Value: verified sellers (each seller's trade license is checked by Masa staff before approval), clear prices, purchase-gated and moderated reviews, live gold prices in QAR, and small tools (Zakat calculator, sell-gold estimator, style advisor).

Audience: adults in Qatar who buy jewelry and gold, and licensed jewelers who want a digital storefront. Not directed at children.

### 3. Setup and access

Demo accounts: `<BUYER_EMAIL>` / `<BUYER_PASSWORD>` and `<SELLER_EMAIL>` / `<SELLER_PASSWORD>`.

What each role sees:
- Guest: browse everything public. Cart, checkout, wishlist, orders, reviews need sign in (`CartScreen.tsx`, `CheckoutScreen.tsx` show a Sign in button).
- Buyer: orders, wishlist, notifications, saved addresses, Settings, reviews on products they ordered.
- Seller (approved): same as buyer plus the Dashboard card. A seller who is pending sees "Continue seller application" instead.
- Admin: not provided to Apple. Admin tools exist in the web admin and in an admin area of the app.

Verification steps a reviewer could hit:
- Email sign-up: Supabase sends a confirmation link (`signUpWithEmail` in `masa-mobile/src/services/authService.ts`, `needsEmailConfirmation`; `AuthScreen.tsx` then shows "Check your inbox to verify your email, then sign in."). There is no OTP code and no SMS step in the code. The phone hint text says SMS or WhatsApp checks "may" be added in the future.
- The demo accounts avoid this because they are created already confirmed (confirm them in Supabase before submitting). Sign in with Apple and Google create a confirmed session without an email step.
- Password reset: "Forgot password?" on the sign-in screen sends an email.

### 4. External services (each verified in code)

- Supabase: auth, Postgres, storage buckets. `@supabase/supabase-js` in `masa-mobile/package.json`, `masa-mobile/src/services/supabase.ts`.
- Sign in with Apple: `expo-apple-authentication`, `signInWithApple` in `authService.ts`, `usesAppleSignIn: true` in `app.json`.
- Google Sign-In: `@react-native-google-signin/google-signin`, `googleAuthService.ts`, plus Supabase Google OAuth.
- Masa API on Vercel (Next.js, `vercel.json`): `resolveSiteUrl()` in `masa-mobile/src/config/env.ts` defaults to `https://www.masajewelry.com`. Used for order creation (`/api/orders/create`), account deletion (`/api/account/delete`), contact form, market prices (`/api/market-prices`, `/api/gold-prices`), seller and admin actions.
- Email: Resend (`lib/email/send-email.ts`, webhook `app/api/webhooks/resend`, `svix`). Used for confirmations, order and seller application emails.
- Maps: MapLibre (`@maplibre/maplibre-react-native`) with OpenStreetMap raster tiles `https://tile.openstreetmap.org` (`masa-mobile/src/constants/osmMapStyle.ts`). Device location via `expo-location`, foreground only.
- Gold price data: the server scrapes public pages (`lib/gold-scraper`, parsers for livepriceofgold and goldprice.org Qatar), keeps a Supabase cache, and `lib/goldapi.ts` can call goldapi.io and gold-api.com. The app only calls Masa's own `/api/gold-prices` and `/api/market-prices`. Refresh runs on a Vercel cron every 10 minutes.
- WhatsApp: a floating button opens `https://wa.me/97472233141` for customer chat (Home and Profile).
- Not present in code: push notifications (no `expo-notifications`; notifications are rows in Supabase shown in-app), analytics or ad SDKs, any AI provider (the Advisor in `masa-mobile/src/services/advisorService.ts` scores products from Supabase in the app, no network AI call), any payment SDK in the mobile app.
- Stripe: the web package has `stripe` and `@stripe/stripe-js`, and `docs/STRIPE_PRODUCTION.md` describes a Stripe flow, but there is no import of either package in `app/`, `lib/`, `components/` and no `/api/webhooks/stripe` route (only `app/api/webhooks/resend`). The mobile app never uses it. Do not list Stripe as a service in the App Store notes. See open risks.

### 5. Regional differences

- Market: Qatar. Checkout sets `country: 'Qatar'` fixed (`CheckoutScreen.tsx:125`). Address form is free text for city or area with zone, street, building numbers and a map pin. There is no code-enforced delivery area list or distance limit. Each seller arranges delivery (`infoPages.ts`, `legal.ts`).
- Real name note at checkout asks for the legal name as on QID or government ID.
- Currency: product prices are stored in USD and shown as USD or QAR using a fixed 3.64 rate (`masa-mobile/src/utils/currency.ts`). Default is USD. A currency selector is in the menu drawer (`components/ui/CurrencyDropdown.tsx`). Gold prices are sourced in QAR.
- Language: English and Arabic, right-to-left layout through `I18nManager`. Language switch is on the Welcome screen and in the menu. Info plist has `CFBundleAllowMixedLocalizations` and `locales.ar`.
- Timezone: seller availability uses Asia/Qatar. Support hours text: Sunday to Thursday, 9:00 to 18:00 Qatar time.
- iOS only: seller plan price is hidden. In `SellerPlansScreen.tsx:81` the "One-time registration" row (1,000 QAR) renders only when `Platform.OS !== 'ios'`. In `SellerApplicationScreen.tsx:152` on iOS, statuses that need payment (`pending_payment`, `rejected`) show the neutral label "Under review" and the text "Your application is under review. We've emailed you the next steps.", and the "Complete payment" button that opens `/apply/payment` on the website is not shown. Android is unchanged. Commits 4a106ef and a267858.
- Apple Sign In is iOS only by design. Google is on both.

### 6. Regulated industry

Masa lists jewelry and precious metals for sale in Qatar. The team must supply (placeholders, do not invent):
- Legal entity name: `<COMPANY_LEGAL_NAME>`
- Commercial Registration number and issue date: `<CR_NUMBER>`, `<CR_ISSUE_DATE>`
- MOCI trade license or e-commerce registration if it applies: `<MOCI_LICENSE_REFERENCE>`
- Precious metals dealer or hallmarking authorization if the business needs one: `<PRECIOUS_METALS_LICENSE_REFERENCE>`
- Registered address and contact: `<REGISTERED_ADDRESS>`, `<CONTACT_EMAIL>`, `<CONTACT_PHONE>`
- Attach PDFs when Apple asks (keep them out of git).

Facts from code that support the answer: sellers must upload a license or certificate to apply (`SellerApplicationScreen.tsx`, field "Upload license / certificate *"), admins review it (`app/api/admin/applications`, `AdminApplicationDetailScreen.tsx`), and seller listing access is only granted after approval. Gold prices and estimators are informational and the app does not sell or trade bullion by itself. Do not claim Masa holds a license unless the documents above exist.

### 7. In-App Purchase

Verdict: none. A search of the whole repo (excluding `node_modules`) for `expo-in-app-purchases`, `react-native-iap`, StoreKit, RevenueCat and `react-native-purchases` found nothing, and none is in `masa-mobile/package.json` or `app.json` plugins.

- Buyers: pay for physical goods delivered outside the app. The mobile checkout only offers `cash_on_delivery` and `card_on_delivery` (`masa-mobile/src/services/orderService.ts:12`). No card number is collected in the app and no online charge is made. This falls under 3.1.3(e) (goods and services consumed outside the app) and in practice no payment happens in the app at all.
- Sellers: the seller plan has a one-time registration fee of 1,000 QAR (`masa-mobile/src/constants/sellerPlans.ts`) plus a commission per order (15 percent Basic, 20 percent Premium). On web and Android the fee is paid by bank transfer with proof upload. On iOS the fee row, the bank transfer wording for statuses that need payment, and the "Complete payment" link are hidden. Payment is never taken inside the iOS app. The fee is collected outside the app.
- Honest gaps in what iOS still shows: see risks 3 and 4 below. These are text mentions of a fee or payment, not a way to pay in the app. No iOS screen contains a button or link that pays for a digital service.
- Position to state to Apple: no digital content, subscription or feature in the app is unlocked by a purchase made in or through the app. The seller fee is a business onboarding charge arranged outside the app. If Apple disagrees, the fallback is to make seller onboarding fully offline for iOS (email only) and delete the iOS text mentions listed below.

## Open risks

Fixed in branch `app-review-ugc-report-block`: placeholder Support contacts and the dead Live Chat row (now WhatsApp, email and phone that open), Report and Block for reviews plus Report for products and stores with an admin queue, terms agreement on the sign-in screen and a zero-tolerance clause in the in-app Terms, Sign in with Apple token revocation on account deletion, remaining iOS seller-fee wording (plans subtitle, "proof submitted" and "approved" statuses), the FAQ payment claim, and the unused "Demo only" checkout strings.

Still open, decisions for the Masa team:

1. Medium: the seller fee itself. Approval depends on a paid fee (web and Android flow, emails sent by the backend with bank details). If Apple treats the fee as payment for a digital service (store access), 3.1.1 applies even though the iOS UI hides it. Options: keep it as a B2B onboarding fee arranged outside the app and say so in the notes (current draft), or make the iOS seller application a lead form with no fee mention, including in emails sent after an iOS submission.
2. Medium: "AI" wording. The home hero says "powered by AI" and tiles say "AI Jewelry Advisor", but the advisor is a local scoring function. Either reword or keep the notes line that explains it is rule-based (2.3.1).
3. Low: "Secure payments" and "processed through secure partners" in the welcome trust labels and Terms, while payment is cash or card on delivery. Consider rewording.
4. Low: Stripe docs and the `stripe` dependency with no implementation. Do not mention Stripe to Apple.
5. Low: default currency is USD for a Qatar-only market (fixed 3.64 rate). A reviewer may ask why.
6. Low: make sure the recording shows the location prompt, and that denying location still allows manual address entry.
