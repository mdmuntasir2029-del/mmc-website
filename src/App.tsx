import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import DigitalRain from "./components/DigitalRain";
import SiteBanner from "./components/SiteBanner";
import SiteTour from "./components/SiteTour";
import ScrollToTop from "./components/ScrollToTop";
import ReportIssueButton from "./components/ReportIssueButton";
import ProtectedAdminRoute from "./components/ProtectedAdminRoute";
import RequireAdminSection from "./components/RequireAdminSection";
import RequireSuperAdmin from "./components/RequireSuperAdmin";
import Home from "./pages/Home";
import About from "./pages/About";
import Awards from "./pages/Awards";
import ClubPublications from "./pages/ClubPublications";
import Articles from "./pages/Articles";
import ClubResources from "./pages/ClubResources";
import AnnouncementsPage from "./pages/AnnouncementsPage";
import FestsDirectory from "./pages/FestsDirectory";
import FestPage from "./pages/FestPage";
import EventPage from "./pages/EventPage";
import RegistrationConfirmation from "./pages/RegistrationConfirmation";
import MyRegistrations from "./pages/MyRegistrations";
import Leaderboard from "./pages/Leaderboard";
import HallOfFame from "./pages/HallOfFame";
import Access from "./pages/Access";
import OlympiadRegister from "./pages/OlympiadRegister";
import ResetPassword from "./pages/ResetPassword";
import AdminLayout from "./pages/admin/AdminLayout";
import Dashboard from "./pages/admin/Dashboard";
import ActivityLog from "./pages/admin/ActivityLog";
import Resources from "./pages/admin/Resources";
import AdminOlympiadRegistrations from "./pages/admin/OlympiadRegistrations";
import Forum from "./pages/admin/Forum";
import AdminArticles from "./pages/admin/Articles";
import AdminSessionPhotos from "./pages/admin/SessionPhotos";
import AdminActivitySlideshow from "./pages/admin/ActivitySlideshow";
import AdminLeaderboards from "./pages/admin/Leaderboards";
import AdminAwards from "./pages/admin/Awards";
import AdminSiteSections from "./pages/admin/SiteSections";
import AdminRoles from "./pages/admin/AdminRoles";
import AdminHallOfFame from "./pages/admin/HallOfFame";
import AdminTestimonials from "./pages/admin/Testimonials";
import AdminAnnouncements from "./pages/admin/Announcements";
import AdminIssueReports from "./pages/admin/IssueReports";
import AdminProblemOfTheDay from "./pages/admin/ProblemOfTheDay";
import AdminCompetitions from "./pages/admin/Competitions";
import FestHubDashboard from "./pages/admin/FestHubDashboard";
import EventParticipants from "./pages/admin/EventParticipants";
import MockOlympiadLanding from "./pages/MockOlympiadLanding";
import MockOlympiadExam from "./pages/MockOlympiadExam";
import AdminMockOlympiad from "./pages/admin/MockOlympiad";
import AdminMockOlympiadSubmissions from "./pages/admin/MockOlympiadSubmissions";
import AdminSiteBanner from "./pages/admin/SiteBanner";

/**
 * The 2026 rebrand (src/styles/rebrand.css) is scoped to
 * html[data-brand], set on every public route, so the admin panel keeps
 * its own light theme.
 */
function useBrandScope() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (pathname.startsWith("/admin")) document.documentElement.removeAttribute("data-brand");
    else document.documentElement.setAttribute("data-brand", "mmc");
  }, [pathname]);
}

function App() {
  useBrandScope();
  return (
    <>
      <DigitalRain />
      <SiteBanner />
      <Navbar />
      <SiteTour />
      <ScrollToTop />
      <main className="page-main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/awards" element={<Awards />} />
          {/* Articles moved under Club Publications — old links keep working. */}
          <Route path="/articles" element={<Navigate to="/club-publications/articles" replace />} />
          <Route path="/club-publications" element={<ClubPublications />}>
            <Route index element={<Navigate to="articles" replace />} />
            <Route path="articles" element={<Articles />} />
            <Route path="resources" element={<ClubResources />} />
          </Route>
          <Route path="/announcements" element={<AnnouncementsPage />} />
          <Route path="/fests" element={<FestsDirectory />} />
          <Route path="/fests/:festSlug" element={<FestPage />} />
          <Route path="/events/:eventSlug" element={<EventPage />} />
          <Route path="/registration/:ticketCode" element={<RegistrationConfirmation />} />
          <Route path="/my-registrations" element={<MyRegistrations />} />
          <Route path="/mock-olympiad" element={<MockOlympiadLanding />} />
          <Route path="/mock-olympiad/:slug" element={<MockOlympiadExam />} />
          <Route path="/mock-olympiad/:slug/:accessCode" element={<MockOlympiadExam />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/hall-of-fame" element={<HallOfFame />} />
          <Route path="/signin" element={<Access />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          {/* Intra Math Olympiad registration — not linked from anywhere
              in the UI, reachable only by this exact URL. */}
          <Route path="/intra-olympiad-registration-2027" element={<OlympiadRegister />} />
          <Route
            path="/admin"
            element={
              <ProtectedAdminRoute>
                <AdminLayout />
              </ProtectedAdminRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route
              path="activity-log"
              element={
                <RequireAdminSection section="activity_log">
                  <ActivityLog />
                </RequireAdminSection>
              }
            />
            <Route
              path="resources"
              element={
                <RequireAdminSection section="resources">
                  <Resources />
                </RequireAdminSection>
              }
            />
            <Route
              path="articles"
              element={
                <RequireAdminSection section="articles">
                  <AdminArticles />
                </RequireAdminSection>
              }
            />
            <Route
              path="session-photos"
              element={
                <RequireAdminSection section="session_photos">
                  <AdminSessionPhotos />
                </RequireAdminSection>
              }
            />
            <Route
              path="activity-slideshow"
              element={
                <RequireAdminSection section="activity_slideshow">
                  <AdminActivitySlideshow />
                </RequireAdminSection>
              }
            />
            <Route
              path="leaderboards"
              element={
                <RequireAdminSection section="leaderboards">
                  <AdminLeaderboards />
                </RequireAdminSection>
              }
            />
            <Route
              path="awards"
              element={
                <RequireAdminSection section="awards">
                  <AdminAwards />
                </RequireAdminSection>
              }
            />
            <Route
              path="olympiad-registrations"
              element={
                <RequireAdminSection section="olympiad_registrations">
                  <AdminOlympiadRegistrations />
                </RequireAdminSection>
              }
            />
            <Route
              path="forum"
              element={
                <RequireAdminSection section="forum">
                  <Forum />
                </RequireAdminSection>
              }
            />
            <Route
              path="site-sections"
              element={
                <RequireAdminSection section="site_sections">
                  <AdminSiteSections />
                </RequireAdminSection>
              }
            />
            <Route
              path="hall-of-fame"
              element={
                <RequireAdminSection section="hall_of_fame_entries">
                  <AdminHallOfFame />
                </RequireAdminSection>
              }
            />
            <Route
              path="testimonials"
              element={
                <RequireAdminSection section="testimonials">
                  <AdminTestimonials />
                </RequireAdminSection>
              }
            />
            <Route
              path="announcements"
              element={
                <RequireAdminSection section="announcements">
                  <AdminAnnouncements />
                </RequireAdminSection>
              }
            />
            <Route
              path="problem-of-the-day"
              element={
                <RequireAdminSection section="frd_problem_of_the_day">
                  <AdminProblemOfTheDay />
                </RequireAdminSection>
              }
            />
            <Route
              path="competitions"
              element={
                <RequireAdminSection section="frd_competitions">
                  <AdminCompetitions />
                </RequireAdminSection>
              }
            />
            {/* Old address from when this lived under "FRD Mode". */}
            <Route path="frd-competitions" element={<Navigate to="/admin/competitions" replace />} />
            <Route
              path="events"
              element={
                <RequireAdminSection section="fests_events">
                  <FestHubDashboard />
                </RequireAdminSection>
              }
            />
            <Route
              path="events/:eventId/participants"
              element={
                <RequireAdminSection section="event_registrations">
                  <EventParticipants />
                </RequireAdminSection>
              }
            />
            <Route
              path="mock-olympiad"
              element={
                <RequireAdminSection section="mock_olympiad">
                  <AdminMockOlympiad />
                </RequireAdminSection>
              }
            />
            <Route
              path="mock-olympiad/:id/submissions"
              element={
                <RequireAdminSection section="mock_olympiad">
                  <AdminMockOlympiadSubmissions />
                </RequireAdminSection>
              }
            />
            <Route
              path="site-banner"
              element={
                <RequireAdminSection section="site_banner">
                  <AdminSiteBanner />
                </RequireAdminSection>
              }
            />
            <Route
              path="roles"
              element={
                <RequireSuperAdmin>
                  <AdminRoles />
                </RequireSuperAdmin>
              }
            />
            <Route
              path="issue-reports"
              element={
                <RequireSuperAdmin>
                  <AdminIssueReports />
                </RequireSuperAdmin>
              }
            />
          </Route>
        </Routes>
      </main>
      <Footer />
      <ReportIssueButton />
    </>
  );
}

export default App;
