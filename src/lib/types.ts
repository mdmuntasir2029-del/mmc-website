/** A submission to the (unlinked, URL-only) intra math olympiad
 *  registration form — see OlympiadRegister.tsx. */
export interface OlympiadRegistration {
  id: string;
  fullName: string;
  school: string;
  className: string;
  gender: string;
  phone: string;
  email: string | null;
  createdAt: string;
}

export interface ActivityLogEntry {
  id: string;
  date: string;
  title: string;
  what: string;
  where: string;
  how: string;
  fileName: string | null;
  filePath: string | null;
  createdAt: string;
}

export type ResourceCategory = "presentations" | "quizzes" | "questions";

export interface ResourceItem {
  id: string;
  title: string;
  /** Optional free-text note about this resource. */
  description: string;
  fileName: string;
  filePath: string;
  uploadedAt: string;
}

export interface ForumPost {
  id: string;
  author: string;
  message: string;
  createdAt: string;
}

export interface Article {
  id: string;
  title: string;
  author: string;
  abstract: string;
  publishedDate: string;
  fileName: string | null;
  filePath: string | null;
  link: string | null;
  createdAt: string;
}

export interface SessionPhoto {
  id: string;
  sessionLabel: string;
  sessionDate: string;
  /** "video" slides play in the home hero; everything else is a photo. */
  mediaType: "image" | "video";
  imagePath: string;
  /** For a video, the plain public URL of the video file. */
  imageUrl: string;
  /** srcset value covering several widths, for responsive <img> sizing. */
  imageSrcSet: string;
  caption: string | null;
  createdAt: string;
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  score: number | null;
}

export interface Leaderboard {
  id: string;
  game: string;
  playedOn: string;
  createdAt: string;
  entries: LeaderboardEntry[];
}

export interface Award {
  id: string;
  name: string;
  achievement: string;
  initials: string | null;
  imagePath: string | null;
  imageUrl: string | null;
  /** srcset value covering several widths, for responsive <img> sizing. */
  imageSrcSet: string | null;
  createdAt: string;
}

/** A photo in the About page's activity slideshow — its own set,
 *  independent of the homepage's Session Photos, also organized by week. */
export interface ActivitySlideshowPhoto {
  id: string;
  weekLabel: string;
  photoDate: string;
  imagePath: string;
  imageUrl: string;
  /** srcset value covering several widths, for responsive <img> sizing. */
  imageSrcSet: string;
  caption: string | null;
  createdAt: string;
}

/** A Hall of Fame roster entry — a member/personnel photo tagged by
 *  session year. The About page's "Current Year Lineup" pulls the
 *  current year's rows from this same set (see CURRENT_SESSION_YEAR). */
export interface HallOfFameEntry {
  id: string;
  name: string;
  roleTitle: string;
  sessionYear: string;
  imagePath: string | null;
  imageUrl: string | null;
  /** srcset value covering several widths, for responsive <img> sizing. */
  imageSrcSet: string | null;
  displayOrder: number;
  /** Optional extras, shown on the About page's Current Year Lineup cards. */
  favoriteConstant: string | null;
  researchArea: string | null;
  createdAt: string;
}

/** A "what people say about the club" testimonial from club personnel. */
export interface Testimonial {
  id: string;
  quote: string;
  personName: string;
  personRole: string;
  createdAt: string;
}

/** A bug report or suggestion submitted via the sitewide "Report an
 *  issue" button — visible only to the super admin. */
export interface IssueReport {
  id: string;
  kind: "bug" | "suggestion";
  message: string;
  reporterEmail: string | null;
  createdAt: string;
}

/** A club announcement — an image post shown on the Home page. */
export interface Announcement {
  id: string;
  imagePath: string;
  imageUrl: string;
  /** srcset value covering several widths, for responsive <img> sizing. */
  imageSrcSet: string;
  /** The upload's real pixel dimensions — used for CLS-safe width/height
   *  attributes without forcing a crop (announcements vary in shape). */
  imageWidth: number | null;
  imageHeight: number | null;
  caption: string | null;
  /** Longer blog-post-style body shown in the detail popup. */
  description: string | null;
  /** Optional "learn more" link. */
  embedUrl: string | null;
  likesCount: number;
  createdAt: string;
}

/** An open comment on an announcement — no visitor-account system on
 *  this site, so just a display name + message, like the Olympiad
 *  registration / issue-report forms. */
export interface AnnouncementComment {
  id: string;
  announcementId: string;
  authorName: string;
  message: string;
  createdAt: string;
}

/** A "Problems of the Day" entry for the home page — all rows sharing
 *  the most recent date are shown together, one per category, so every
 *  category (Primary, Junior, ...) gets covered on the same day. */
export interface ProblemOfTheDay {
  id: string;
  problemDate: string;
  /** e.g. "Primary", "Junior" — free text, same convention as Mock
   *  Olympiad category names. */
  category: string;
  /** Provenance for a problem sourced from a real past olympiad, e.g.
   *  round "Regional", region "Khulna", year 2017 — all optional, free
   *  text (year free-entry too, stored numeric). */
  round: string;
  region: string;
  year: number | null;
  latexProblem: string;
  hints: string[];
  answerText: string;
  solutionText: string;
  createdAt: string;
}

/** An upcoming competition, for the home page Competitions countdown. */
export interface UpcomingCompetition {
  id: string;
  name: string;
  eventDate: string;
  /** "HH:MM", Bangladesh time; null means the start of eventDate. */
  eventTime: string | null;
  createdAt: string;
}

/** A past contest's paper + (optional) solution key, for the home page
 *  Competitions archive. Files are downloaded via signed URL from
 *  the private mmc-files bucket, same as Articles/Resources. */
export interface CompetitionArchiveEntry {
  id: string;
  contestName: string;
  contestYear: string;
  paperPath: string;
  solutionPath: string | null;
  createdAt: string;
}

export type FestStatus = "draft" | "published" | "archived";

/** A fest (festival) — the top level of Organization -> Fest -> Event ->
 *  Registration. See sourceoftruth/fest-hub.md. */
export interface Fest {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  coverPath: string | null;
  coverUrl: string | null;
  coverSrcSet: string | null;
  startsOn: string;
  endsOn: string;
  venue: string | null;
  status: FestStatus;
  createdAt: string;
}

export type EventCategory = "Competition" | "Workshop" | "Quiz" | "Session" | "Social";

export const EVENT_CATEGORIES: EventCategory[] = [
  "Competition",
  "Workshop",
  "Quiz",
  "Session",
  "Social",
];

export type CustomFieldType = "text" | "textarea" | "select";

/** One organizer-defined extra question on an event's registration form
 *  (e.g. a team name, or teammate names for a team event). */
export interface CustomFieldDef {
  /** Stable key used in CustomFieldValues — not shown to visitors. */
  key: string;
  label: string;
  type: CustomFieldType;
  required: boolean;
  /** Only used when type === "select". */
  options: string[] | null;
  /** Mock Olympiad only, so far: at most one field per category may set
   *  this — a second submission can't reuse the same value (trimmed,
   *  case-insensitive) as an existing one, so the same person can't get
   *  around it just by typing a different name. Optional/omitted
   *  everywhere else this type is used (event custom fields). */
  unique?: boolean;
}

export type CustomFieldValues = Record<string, string>;

/** One event within a fest — the thing a visitor actually registers for. */
export interface FestEvent {
  id: string;
  festId: string;
  slug: string;
  name: string;
  category: EventCategory;
  summary: string | null;
  description: string | null;
  startsAt: string;
  endsAt: string | null;
  venue: string | null;
  eligibility: string | null;
  registrationOpensAt: string;
  registrationDeadline: string;
  /** null = unlimited capacity. */
  capacity: number | null;
  waitlistEnabled: boolean;
  coverPath: string | null;
  coverUrl: string | null;
  coverSrcSet: string | null;
  status: FestStatus;
  createdAt: string;
  customFields: CustomFieldDef[];
}

export type RegistrationStatus =
  | "pending"
  | "confirmed"
  | "waitlisted"
  | "cancelled"
  | "rejected"
  | "attended";

/** A registration for one event — looked up by the visitor via email +
 *  ticket code (there's no visitor-account system on this site). */
export interface EventRegistration {
  id: string;
  eventId: string;
  ticketCode: string;
  fullName: string;
  email: string;
  phone: string;
  school: string | null;
  className: string | null;
  status: RegistrationStatus;
  checkedInAt: string | null;
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
  customFieldValues: CustomFieldValues;
}

/**
 * Admin-panel areas that can be granted to individual admins by the
 * super admin (see AdminRoles.tsx / grant_admin_section in schema.sql).
 * Distinct from SectionKey below — that controls what VISITORS see;
 * this controls what a given ADMIN can reach in /admin. The super admin
 * always has every section regardless of what's granted here. Dashboard
 * isn't listed since every admin can see it.
 */
export type AdminSection =
  | "activity_log"
  | "resources"
  | "articles"
  | "session_photos"
  | "activity_slideshow"
  | "leaderboards"
  | "awards"
  | "olympiad_registrations"
  | "forum"
  | "site_sections"
  | "hall_of_fame_entries"
  | "testimonials"
  | "announcements"
  // The two `frd_` keys are stored in the database (grants, roles and
  // RLS policies); they predate FRD mode being folded into the main
  // design and are kept so existing permissions keep matching.
  | "frd_problem_of_the_day"
  | "frd_competitions"
  | "fests_events"
  | "event_registrations"
  | "mock_olympiad"
  | "site_banner";

export const ADMIN_SECTION_LABELS: Record<AdminSection, string> = {
  activity_log: "Club Activity Log",
  resources: "Resources",
  articles: "Articles",
  session_photos: "Session Photos (Home hero)",
  activity_slideshow: "Activity Slideshow (About)",
  leaderboards: "Leaderboards",
  awards: "Awards",
  olympiad_registrations: "Olympiad Registrations",
  forum: "Executive Forum",
  site_sections: "Site Sections",
  hall_of_fame_entries: "Hall of Fame Roster",
  testimonials: "Testimonials (About)",
  announcements: "Announcements (Home)",
  frd_problem_of_the_day: "Problems of the Day",
  frd_competitions: "Competitions & Archive",
  fests_events: "Fests & Events",
  event_registrations: "Event Participants",
  mock_olympiad: "Mock Olympiad",
  site_banner: "Announcement Banner",
};

/** Major site sections/pages the admin can show or hide. */
export type SectionKey =
  | "about"
  | "session_photos"
  | "lineup"
  | "problem_of_the_day"
  | "competitions"
  | "activity_slideshow"
  | "awards"
  | "articles"
  | "leaderboard"
  | "hall_of_fame"
  | "current_lineup"
  | "testimonials"
  | "announcements"
  | "resources"
  | "fests"
  | "mock_olympiad";

export const SECTION_KEYS: SectionKey[] = [
  "about",
  "session_photos",
  "lineup",
  "problem_of_the_day",
  "competitions",
  "activity_slideshow",
  "awards",
  "articles",
  "resources",
  "leaderboard",
  "hall_of_fame",
  "current_lineup",
  "testimonials",
  "announcements",
  "fests",
  "mock_olympiad",
];

export const SECTION_LABELS: Record<SectionKey, { title: string; desc: string }> = {
  about: { title: "About Page", desc: "The /about page and its navbar/footer link — the whole page, including the sub-sections below." },
  session_photos: { title: "Hero Photo Slideshow", desc: "Home page — the latest session's photos, running behind the hero text." },
  lineup: { title: "How We Meet & Compete", desc: "Home page — the weekly sessions / contests cards." },
  problem_of_the_day: { title: "Problems of the Day", desc: "Home page — every problem dated the most recent day (one per category), each with hints and an answer check. Hidden automatically while none are posted." },
  competitions: { title: "Competitions", desc: "Home page — the next contest's countdown, the top of the first leaderboard and the past-paper archive. Hidden automatically while all three are empty." },
  activity_slideshow: { title: "Activity Slideshow", desc: "About page — the admin-managed photo slideshow, organized by week." },
  awards: { title: "Awards Page", desc: "The /awards page and its navbar/footer link." },
  articles: { title: "Club Publications — Articles", desc: "The /club-publications/articles tab, and the \"Read some of our articles\" link on Home." },
  resources: { title: "Club Publications — Resources", desc: "The /club-publications/resources tab, and the \"Browse resources\" link on Home." },
  leaderboard: { title: "Leaderboard Page", desc: "The /leaderboard page and its navbar/footer link." },
  hall_of_fame: { title: "Hall of Fame Page", desc: "The /hall-of-fame page and its navbar/footer link — hosts the pi-wave and the full roster." },
  current_lineup: { title: "Current Year Lineup", desc: "About page — this session's Hall of Fame entries, shown as cards." },
  testimonials: { title: "What People Say", desc: "About page — testimonials from club personnel." },
  announcements: { title: "Announcements", desc: "Home page — admin-posted announcement images, and the hero's \"See Upcoming Events\" button target." },
  fests: { title: "Fests & Events", desc: "The /fests directory and event registration system — off by default; the contest/Fest Hub deployment's database seeds this to true, the real club database never does." },
  mock_olympiad: { title: "Mock Olympiad", desc: "The /mock-olympiad landing page and its timed, anonymous practice-exam categories." },
};

/**
 * Client-side fallback used before the DB responds (and for any key the
 * DB has no row for yet, e.g. schema.sql hasn't been re-run). Note this
 * fallback only applies before schema.sql's seed row exists for a key
 * (or before the DB responds) — once a `site_sections` row exists for
 * `hall_of_fame` (seeded `false` back when the page was a placeholder),
 * the admin needs to flip it on themselves from the Site Sections page
 * now that it has real content; changing this default alone won't do it.
 */
export const SECTION_DEFAULT_VISIBLE: Record<SectionKey, boolean> = {
  about: true,
  session_photos: true,
  lineup: true,
  problem_of_the_day: true,
  competitions: true,
  activity_slideshow: true,
  awards: true,
  articles: true,
  resources: true,
  leaderboard: true,
  hall_of_fame: true,
  current_lineup: true,
  testimonials: true,
  announcements: true,
  // Deliberately false — see the SECTION_LABELS entry above. The real
  // manaratmath.club database never gets a `fests` site_sections row,
  // so this default is what keeps it hidden there permanently; the
  // Fest Hub contest database's seed.sql inserts ('fests', true).
  fests: false,
  mock_olympiad: true,
};

/** One category of the Mock Olympiad (e.g. "Primary", "Junior") — its own
 *  question paper, schedule, particulars to collect, and answer sheet. */
export interface MockOlympiad {
  id: string;
  slug: string;
  name: string;
  numQuestions: number;
  pdfPath: string | null;
  pdfFileName: string | null;
  /** Shown to every participant, with a required "I have read and
   *  understood this" checkbox, before they can start the exam. */
  instructions: string;
  fields: CustomFieldDef[];
  startsAt: string;
  durationMinutes: number;
  status: FestStatus;
  /** Published but left off the public list and the site banner: only
   *  people with the link find it. For organiser test runs. */
  unlisted: boolean;
  createdAt: string;
}

/** A visitor's answer sheet for one Mock Olympiad category — looked up
 *  and resaved by accessCode, no visitor-account system (same "no
 *  login" shape as EventRegistration above). */
export interface MockOlympiadSubmission {
  id: string;
  accessCode: string;
  particulars: CustomFieldValues;
  /** Keyed by question number as a string, e.g. {"1": "42"}. */
  answers: Record<string, string>;
  updatedAt: string;
}

/** The single sitewide scrolling announcement strip. */
export interface SiteBannerSettings {
  message: string;
  linkUrl: string | null;
  enabled: boolean;
  updatedAt: string;
}
