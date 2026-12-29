import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSiteSections } from "../hooks/useSiteSections";
import { IconMenu, IconClose } from "./icons";
import ScrollProgress from "./motion/ScrollProgress";

export default function Navbar() {
  const { isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { sections } = useSiteSections();
  const [menuOpen, setMenuOpen] = useState(false);
  // The bar tightens and darkens once the page has moved, so it holds
  // the hero lightly and the content firmly.
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu on every navigation (including clicking a link
  // inside it) instead of leaving it open over the new page.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  async function handleSignOut() {
    await signOut();
    navigate("/");
  }

  return (
    <header className={scrolled ? "navbar is-scrolled" : "navbar"}>
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          <img src="/logowhite.png" alt="Manarat Mathletes Club logo" width={80} height={54} />
          <span className="navbar-brand-text">
            Manarat
            <br />
            Mathletes Club
          </span>
        </Link>

        <button
          type="button"
          className="navbar-toggle"
          aria-expanded={menuOpen}
          aria-controls="navbar-menu"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          onClick={() => setMenuOpen((v) => !v)}
        >
          {menuOpen ? <IconClose /> : <IconMenu />}
        </button>

        <nav id="navbar-menu" className={`navbar-menu${menuOpen ? " is-open" : ""}`}>
          <ul className="navbar-links">
            <li>
              <Link to="/">Home</Link>
            </li>
            {sections.about && (
              <li>
                <Link to="/about">About</Link>
              </li>
            )}
            {sections.awards && (
              <li>
                <Link to="/awards">Awards</Link>
              </li>
            )}
            {(sections.articles || sections.resources) && (
              <li>
                <Link to="/club-publications">Club Publications</Link>
              </li>
            )}
            {sections.announcements && (
              <li>
                <Link to="/announcements">Announcements</Link>
              </li>
            )}
            {sections.fests && (
              <li>
                <Link to="/fests">Events</Link>
              </li>
            )}
            {sections.mock_olympiad && (
              <li>
                <Link to="/mock-olympiad">Mock Olympiad</Link>
              </li>
            )}
            {sections.leaderboard && (
              <li>
                <Link to="/leaderboard">Leaderboard</Link>
              </li>
            )}
            {sections.hall_of_fame && (
              <li>
                <Link to="/hall-of-fame">Hall of Fame</Link>
              </li>
            )}
          </ul>

          {isAdmin && (
            <div className="navbar-menu-actions">
              <button className="btn-ghost" onClick={handleSignOut}>
                Sign Out
              </button>
            </div>
          )}
        </nav>

        {isAdmin && (
          <div className="navbar-actions">
            <button className="btn-ghost" onClick={handleSignOut}>
              Sign Out
            </button>
          </div>
        )}
      </div>
      <ScrollProgress />
    </header>
  );
}
