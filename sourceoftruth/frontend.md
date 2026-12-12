# Frontend Reference

Vite + React 19 + TypeScript, no server-side rendering, no meta-framework
— a plain client-rendered SPA. This document covers the pieces that span
multiple features: providers, hooks, the component inventory, the styling
system, and what happened to FRD mode. For the route table and what each page
contains, see [feature-map.md](feature-map.md).

## Bootstrapping (`src/main.tsx`)

```tsx
<StrictMode>
  <BrowserRouter>
    <AuthProvider>
      <SiteSectionsProvider>
        <App />
      </SiteSectionsProvider>
    </AuthProvider>
  </BrowserRouter>
</StrictMode>
```

`AuthProvider` and `SiteSectionsProvider` are independent of each other
and of routing.

## Contexts

| Context | File | Provides | Backing store |
|---|---|---|---|
| `AuthContext` | `context/AuthContext.tsx` | `isAdmin`, `isSuperAdmin`, `permissions`, `canAccess(section)`, `email`, `loading`, `signOut()` | Supabase Auth session + `is_admin`/`is_super_admin`/`my_admin_permissions` RPCs |
| `SiteSectionsContext` | `context/SiteSectionsContext.tsx` | `sections: Record<SectionKey, boolean>`, `loaded` | `site_sections` table, cached in `localStorage` (`mmc_site_sections_v1`) — see [data-flow.md](data-flow.md#5-site-sections-visibility-the-caching-trade-off) |

Access each via its hook: `useAuth()`, `useSiteSections()` (re-exported
from `hooks/useSiteSections.ts` to keep that import path stable for
existing call sites).

## Hooks

| Hook | File | Purpose |
|---|---|---|
| `useSiteSections()` | `hooks/useSiteSections.ts` | Re-export of the context hook above |
| `useScrollScrub(enabled, disabledValue?)` | `hooks/useScrollScrub.ts` | Drives a 0→1 progress value from scroll position through a `position: sticky` "pinned" region — powers the Home lineup's sine-wave reveal and the Hall of Fame pi-trail. Scroll-driven via sticky positioning, not scroll-event hijacking, so native scroll behavior (momentum, keyboard, a11y) is unaffected. |
| `usePinnedScrollEnabled()` | `hooks/useScrollScrub.ts` | True only when the viewport is wide enough (>900px) and the visitor hasn't requested reduced motion — gates whether the pinned-scroll treatment runs at all, read synchronously on first render to avoid a layout flash |

## `src/lib/` (framework-agnostic logic)

| File | Purpose |
|---|---|
| `supabaseClient.ts` | Creates the single `supabase` client from `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`; exports the two bucket name constants |
| `db.ts` | **Every** Supabase `from()`/`rpc()` call in the app lives here — one `getX`/`addX`/`deleteX` (and occasionally `updateX`) trio per table, plus the admin-permissions RPC wrappers. See [backend.md](backend.md) for what each maps to. |
| `auth.ts` | Sign-in, first-time account claim, sign-out, password reset/update, and the three admin-check RPC wrappers (`checkIsAdmin`, `checkIsSuperAdmin`, `checkEmailIsAdmin`) |
| `types.ts` | Every shared TypeScript interface, plus the `SectionKey`/`AdminSection` enums and their label/default maps |
| `constants.ts` | `CURRENT_SESSION_YEAR` — update each new club session |
| `validation.ts` | Shared form-input validation helpers |
| `awardInitials.ts` | Derives initials-avatar fallback text from a name when `image_path` is unset |
| `announcementReadTracking.ts` | `localStorage`-based per-browser "have I seen this announcement" tracking (`mmc_read_announcements`) — drives the unread glow on the `/announcements` calendar/week views |

## Component inventory

Grouped by what they're for rather than alphabetically:

**Layout / chrome** — `Navbar.tsx`, `Footer.tsx`, `DigitalRain.tsx`
(background canvas, mounted once in `App.tsx`), `Modal.tsx` (generic
modal shell), `ReportIssueButton.tsx` (sitewide floating button).

**Route guards** — `ProtectedAdminRoute.tsx` (redirects signed-out
visitors away from `/admin`), `RequireAdminSection.tsx` (hides an admin
page unless `canAccess(section)`), `RequireSuperAdmin.tsx`.

**Visual effects** — `SineWave.tsx`, `CurvedPiTrail.tsx`,
`RevealOnScroll.tsx` — all driven
by the scroll-scrub hooks above or plain CSS/SVG animation, no external
animation library in the default theme.

**Content panels (public)** — `AwardsPanel.tsx` + `AwardDetailModal.tsx`,
`AnnouncementsPanel.tsx` + `AnnouncementDetailModal.tsx`,
`LeaderboardSection.tsx`, `TestimonialsPanel.tsx`, `CurrentLineup.tsx`,
`ActivitySlideshow.tsx`, `HeroSlideshow.tsx`, `SectionUnavailable.tsx`
(shown in place of any section whose `SectionKey` is off).

**Home modules** — `ProblemOfTheDay.tsx` (KaTeX problem, hints, answer
check) and `Competitions.tsx` (countdown, rankings, past papers). These
were part of FRD mode before it was retired; see "FRD mode (retired)"
below.

**Icons** — `icons.tsx`, a single file exporting every inline SVG icon
component used across the app (no icon library dependency).

## Styling system

Everything lives in one file, `src/styles/global.css`, themed entirely
through CSS custom properties defined once on `:root`:

- **Palette tokens**: `--green-*`, `--cream`, `--white`, `--ink*`,
  `--page-bg`, `--text-on-dark*` — raw colors.
- **Semantic tokens**: `--color-accent*`, `--color-surface`,
  `--color-text*` — what components actually reference. `--color-accent`
  is the one interaction/emphasis color (links, focus states, buttons,
  the cursive "mathematics" word) — if the brand accent ever changes
  again, this is the only place that needs to.
- **Font tokens**: `--font-heading`/`--font-body` (STIX Two Text, serif —
  used for the protected "math-identity" elements like the pi-trail
  digits, which deliberately stay serif since Bebas Neue has no Greek
  coverage), `--font-heading-modern`/`--font-body-modern` (both Barlow,
  unified — see the token comment in `global.css` for why Bebas Neue was
  retired), `--font-cursive` (Dancing Script — the one deliberate
  emphasis face, e.g. "mathematics" on the landing page).
- Fonts are **self-hosted** under `public/fonts/` with their SIL Open
  Font License text alongside each family, not loaded from Google Fonts
  at runtime.

## FRD mode (retired)

FRD mode used to be a separate, per-browser preview design, switched on
from the admin sidebar. It has been folded into the main design:

- **Removed**: the FRD theme and fonts, the WebGL pre-loader, the
  golden-ratio loading overlays, the FRD hero and parametric-curve
  canvas, the separate FRD homepage, and the admin preview switch. The
  pre-paint script in `index.html` clears the old `mmc_frd_mode`
  `localStorage` key.
- **Kept, in the main design**: Problem of the Day
  (`components/ProblemOfTheDay.tsx`) and Competitions
  (`components/Competitions.tsx`: next-contest countdown, top of the
  first leaderboard, past-paper archive) on the home page, each behind
  its own `SectionKey` (`problem_of_the_day`, `competitions`) and hidden
  while it has no content. The Executive Board's extra details
  (`favorite_constant`, `research_area`) now show on About's Current
  Year Lineup cards instead of a second roster.
- **Kept as-is**: the admin section keys `frd_problem_of_the_day` and
  `frd_competitions`, because grants, roles and RLS policies in the
  database refer to them by name.

## Build tooling

- **Vite** (`vite.config.ts`) — `@vitejs/plugin-react`, default config
  otherwise.
- **TypeScript**, project-referenced (`tsconfig.json` →
  `tsconfig.app.json` / `tsconfig.node.json`). `npm run build` runs
  `tsc -b` before `vite build`, so type errors fail the build.
- **oxlint** (`.oxlintrc.json`) — fast Rust-based linter, not ESLint.
  `npm run lint` runs it directly. Configured rules:
  `react/rules-of-hooks` (error), `react/only-export-components` (warn).
- **No test runner is configured.** Verification in this project is
  type-checking + build + manual/Playwright-driven visual checks, not an
  automated test suite — be aware of this when judging "is this safe to
  ship," especially for anything touching RLS-sensitive logic.
