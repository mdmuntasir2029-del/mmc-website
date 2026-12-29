# Changelog

All commits to the `main` branch, newest first. Generated from `git log`; one entry per commit (merge commits included).

## 2026-12-29
- `d62b920` Replace developer's WhatsApp contact with a mailto link in the footer

## 2026-12-12
- `0a459fe` Merge pull request #23 from mdmuntasir2029-del/feat/merge-frd-mode
- `cbe498b` Fold FRD mode into the main design
- `8480a46` Merge pull request #22 from mdmuntasir2029-del/chore/supabase-cli
- `7b22735` Add the Supabase CLI as a dev dependency
- `97db845` Merge pull request #20 from mdmuntasir2029-del/dependabot/github_actions/github-actions-9b61906d8b
- `82241c1` Merge pull request #21 from mdmuntasir2029-del/dependabot/npm_and_yarn/npm-dependencies-202260307a
- `ccd58fd` Bump the npm-dependencies group with 14 updates
- `0f4dfcc` Merge pull request #19 from mdmuntasir2029-del/rebrand/luxe
- `5211696` Merge pull request #18 from mdmuntasir2029-del/fix/section-permissions
- `0bf93b2` Bump the github-actions group with 2 updates
- `f2ed980` Merge pull request #17 from mdmuntasir2029-del/chore/dependabot-grouping
- `42c932f` Rebrand the public site with a display serif and scroll animations
- `416b14d` Enforce admin section permissions in the database
- `0cd34e0` Group Dependabot updates into one weekly PR per ecosystem

## 2026-10-10
- `2f54072` Fix the same font flash on the rest of the hero headline (Barlow 700)
- `8fc5527` Fix homepage hero font flash ("mathematics" briefly shows a fallback cursive font)

## 2026-10-09
- `e242aee` Merge branch 'contest/fest-hub'
- `e7c44a8` Add docs/ORGANIZER_GUIDE.md and clarify the two-deployment split up front
- `cd8f6fe` Merge branch 'contest/fest-hub'
- `d36708b` Hide site chrome when printing (navbar, footer, report-issue button)
- `2183ad0` Merge branch 'contest/fest-hub'
- `9120985` Critical fix: every registration was failing (gen_random_bytes not found)
- `5ea6371` Merge Fest Hub: Organization -> Fest -> Event -> Registration (#16)
- `eff12df` Merge branch 'main' into contest/fest-hub
- `68c81d8` Fix stale JUDGING_GUIDE.md claim: confirmation email is now implemented
- `400a38b` Make SITE_URL configurable per-deployment via VITE_SITE_URL
- `aa6cffa` Merge main: password-reset OTP fix + make SITE_URL per-deployment
- `a93d33c` Merge branch 'main' into contest/fest-hub
- `452c577` Switch password reset from a magic link to a 6-digit code
- `d298a96` Fix password reset emails always linking to whatever origin triggered them
- `ce33a3e` Fest Hub: PDF participant-details panel attached to the confirmation email
- `d5691b6` Fest Hub: registration confirmation email (built, not yet activated)
- `60b773a` Fest Hub: custom per-event registration fields (covers team registration)
- `17b8ad2` Add contest submission screenshots from the live deployment
- `89f30a4` Fest Hub: fix white form inputs clashing with the dark theme
- `f54321a` Fest Hub is live: fill in deployment URL and real demo credentials
- `48305ad` Trigger Vercel deployment for contest/fest-hub

## 2026-10-08
- `4b658d5` Fix two critical ambiguous-column bugs in register_for_event/get_my_registrations
- `8716841` Fest Hub P1 bonus: QR ticket, auto waitlist promotion, .ics export
- `eb4998c` Fest Hub Block 5 (partial): README rewrite, docs, sourceoftruth updates
- `9e4aa5f` Add supabase/seed.sql: mock fests/events/~220 registrations for judging
- `5d1e628` Fix form contrast and unstyled inputs found during Fest Hub verification
- `4b63603` Fest Hub Blocks 2+3: public directory/registration + organizer dashboard
- `cb5bcc3` Fest Hub Block 1: schema, types, data layer (fests/events/registrations)

## 2026-10-03
- `4a04421` Enlarge pi-wave cards, fix curve overlap, add visible slide-in motion
- `a6c560a` Close the gap between pi-wave cards and the curve
- `490c418` Also enlarge the About page's Current Year Lineup avatar to 140px
- `9c6e427` Add sourceoftruth/image-resolutions.md: what size photo to upload where
- `72ef318` Enlarge Legacy Contributors avatar; stop truncating scrapbook card text
- `58f1f29` Move "At the club this year" cards onto the pi-wave itself (desktop)
- `0257466` Split Hall of Fame into "At the club this year" and "Legacy contributors"
- `f248c57` Fix announcement modal stacking under the footer; restyle the calendar/week views

## 2026-10-02
- `e520795` Add sourceoftruth/: the deep technical reference for this repo
- `69b7f0f` Unify display headings on Barlow instead of Bebas Neue
- `36f08fe` Remove the home stats strip; swap About's Contest Formats fact for member count
- `4151ec8` Move the hero photo slideshow below the landing text as a slideable carousel

## 2026-09-30
- `508796b` FRD mode Stage F8: golden-ratio continuous buffering overlay
- `dcf1084` FRD mode Stage F7: full WebGL2 immersive pre-loader
- `7a34cdd` Professionalize the GitHub repo: license, community docs, CI, templates
- `31fc008` Add announcement embed links, social detail modal, and a full calendar/week-view page

## 2026-09-29
- `19abc4f` FRD mode Stage 6: Executive Board & Leadership module
- `7037141` FRD mode Stage 5: Competition Archive & Leaderboard Bento
- `756cabb` Fix announcement images being force-cropped into a 4:3 landscape box
- `9e6471a` FRD mode Stage 4: Problem of the Day terminal (KaTeX)
- `5630bfc` FRD mode Stage 3: bespoke hero with an interactive parametric curve
- `fb35150` FRD mode Stage 2: Navbar/Footer restyle, scope the toggle away from /admin
- `6027390` FRD mode Stage 1: color/type tokens, fonts, and a personal preview toggle
- `493724c` Add Club Publications (Articles + a new public Resources page)
- `5bbe448` Run the lineup's sine wave vertically on mobile instead of horizontally

## 2026-09-22
- `c77a8d3` Add reusable named roles to the Admin Roles page
- `3bfa241` Make the logo slightly bigger in the navbar and footer

## 2026-09-21
- `54010db` Left-align the hero text, drop the boxed panel, cursive "excellence"
- `2f822f5` Give the homepage more room: a stats strip and an upcoming-event teaser
- `9e24d59` Add a sitewide "Report an issue" button and super-admin issue inbox
- `58a0572` Add a club announcements section to the Home page
- `c1d542f` Add Hall of Fame roster, About's Current Year Lineup, and testimonials
- `e63d978` Redesign Awards: winner photos + a scroll-revealed serpentine track
- `770b420` Add a super-admin-only role/permission system for the admin panel
- `13f1a25` Purge member registration; add a hidden Intra Math Olympiad registration
- `c10ac9d` Rebuild the homepage hero and move the pi-wave to Hall of Fame
- `4546023` Move "How We Meet & Compete" from About back to the Home page
- `8ce4130` Remove all visible admin-panel entry points from the public site
- `bd418da` Fix admin panel content overflow at higher browser zoom
- `e075cc8` Make the Modern (Bebas Neue/Barlow) theme the site's permanent design
- `e94071c` Add a personal "Modern" design preview toggle in the admin panel
- `efd79cd` Extend the pi wave with a third crest so it doesn't trail off blank
- `d544991` Change every purple accent to light green

## 2026-09-20
- `91b974f` Fix photos rendering at a fixed 600px height regardless of width
- `d614b56` Preconnect to Supabase to shave connection setup off the LCP delay
- `6c8228c` Fix the LCP regression the site_sections gate introduced
- `5d679ce` Fix what a real Lighthouse run against production actually found
- `3fe3096` Fix 6: give purple a rule (Option A — interaction/accent only)
- `b6abc6c` Fix 5: remove the dead footer link, audit anchors for descriptive text
- `0736a34` Fix 4: correct heading order site-wide, not just on Home
- `cd8e3bd` Fix 3: responsive srcset + explicit dimensions for every image
- `80a66d1` Fix 2: give mobile a working header nav (it had none)
- `e066e68` Fix 1: self-host STIX Two Text instead of relying on unshipped Cambria
- `edf98c6` Make the matrix rain purely mathematical
- `90a681b` Fix the fifth photo looking cut off in the mobile photo grid
- `b2c5749` Fix the real pi-wave load shift, and stop hidden sections flashing on reload

## 2026-09-19
- `cc233b9` Split About into its own page; add Activity Slideshow and Hall of Fame
- `243e287` Pause registration site-wide, rename the pi-wave photos, fix a load-time shift

## 2026-09-17
- `842f9a1` Fix "Week N" label getting cut off behind the sticky navbar

## 2026-09-12
- `ceb69e4` Surface real errors instead of silently reverting section toggles

## 2026-09-11
- `3b62381` Let admins hide site sections and add awards winners
- `b767605` Enlarge session photos beside the (now-reverted) pi wave
- `794b406` Revert the crest/trough sine-wave pi wave rewrite
- `fa88333` Fix stretched pi-digit text and enlarge session photos
- `33d6077` Calm the pi wave down to a proper sine-wave proportion
- `82cdaed` Balance the pi wave's crests/troughs and place photos exactly beside them
- `74107fe` Bigger session photos with one-by-one reveal; Leaderboard becomes its own top-nav page
- `d0e7112` Fix the phone view: solid opaque footer + surfaces, unconditional lineup cards

## 2026-09-10
- `be5169f` Always show the "Photos From Last Session" label by the pi wave; make the pi wave + sine wave visible on mobile
- `dc22fc6` Add Session Photos and Leaderboard features; hide sign-in behind the footer Admin link
- `a4c6275` Add public/logowhite.png (referenced by navbar/footer), drop unused public/logo2.png
- `85b6c96` Use public/logowhite.png for the navbar and footer logo
- `6a0992e` Vertical pi wave; rain shows across the whole site; rain uses only digits + letters
- `0b9ec76` Digital-rain canvas as the site background; flatten the pi wave to horizontal
- `e8797c3` Pin the pi trail and lineup as scroll-scrubbed animations
- `de63a77` Reveal the "How We Meet & Compete" cards on a sine wave as they scroll in
- `3970943` Give the glass footer a dark textured backdrop so it reads as transparent
- `e59c371` Match the footer glass effect to the old navbar's exact formula
- `74b760c` Make the footer a translucent blurred glass panel
- `b9a9b8a` Restructure the site layout to follow the MMUNC sister site, keep MMC colors
- `65994ef` change developer phone number on homepage.

## 2026-09-04
- `710c7b7` Extend the pi digit pool and cap so the counter reaches the end of the curve
- `ead9fed` Make the pi trail an accumulating counter instead of a sliding window
- `69802ba` Fix the real cause of the page jumping: scroll-anchoring vs. the pi-trail's mutating SVG text
- `cf12de8` Throttle pi-trail scroll updates to ~12/sec and paint-contain the SVG
- `0094fec` Fix continuous scroll flicker: shine-sweep animation was forcing layout every frame
- `08dcc33` Fix mobile scroll jump caused by 100vh recalculating on address-bar show/hide
- `11ba57b` Fix scroll jank from the curved pi trail's unthrottled textPath relayout

## 2026-09-02
- `e190e80` Redesign the site with a formal solid palette and a curved pi trail

## 2026-08-30
- `84bf321` Restore the full continuous gradient through About and Contact Us
- `564ffaf` Make the About section flat green too, matching Contact Us
- `d46f458` Give Contact Us its own flat green background, no gradient shading
- `39952ae` Remove the bright border-top line between the page and the footer
- `a0e33cd` Keep Contact Us in the normal light-green flow, not a solid dark block
- `0db0ebb` Make the Contact Us / footer zone flat solid, not gradiented
- `a0cc0cc` Restore hero copy, tuck admin sign-in away, add a visible Contact Us section
- `eac60db` Set Cambria Math as the site-wide default font, trim the hero copy
- `c1d1389` Revert the glassmorphic navbar, nudge the gradient transition instead
- `764107b` Smooth out the navbar-to-page seam, deepen the purple beneath the header

## 2026-08-29
- `21708dd` Use Cambria Math for background equations, tint the white cards, transparent footer logo
- `1af8e32` Allow editing Club Activity Log entries, not just add/delete

## 2026-08-28
- `354385a` Stop first-time setup from creating an account for non-admin emails

## 2026-08-24
- `48904c2` Fix horizontal overflow on mobile causing the "black band" and cut-off footer

## 2026-08-23
- `4f52133` Deepen the header's purple instead of washing it out white
- `71acaba` Make header glassmorphic instead of fully invisible
- `95cbb81` Replace emoji with minimalist SVG icons, fix mobile layout, transparent header
- `8219c3f` Update footer Instagram link text to @manaratmath.official
- `67b710e` homepage updated
- `83a4fc7` footer updated
- `5f2e550` Rebuild the favicon from the known-good logo, bump cache-bust version
- `6aec55f` Show the real reason first-time admin setup fails, not a guess
- `8f88374` Add forgot-password flow, adapt setup to Brevo-backed email confirmation
- `e48cb07` Add self-serve first-time password setup for admins
- `fd1f082` Cache-bust the favicon so Chrome picks up the corrected orientation
- `1cb146b` fixed website chrome tab preview

## 2026-08-21
- `eb02cc5` Add multi-admin support and a public Articles section

## 2026-08-19
- `eeba46f` Move pi counter into the background, make it larger
- `5d05519` Rework pi effect into a single scroll-linked counter, split Awards into its own page
- `58cc22b` Migrate to Supabase backend, add awards panel and homepage decor

## 2026-08-17
- `4e18041` Initial commit: Manarat Mathletes Club website
