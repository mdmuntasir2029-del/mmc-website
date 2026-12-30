import { Link } from "react-router-dom";
import { useSiteSections } from "../hooks/useSiteSections";
import { START_TOUR_EVENT } from "./SiteTour";

export default function Footer() {
  const { sections } = useSiteSections();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand-block">
            <div className="footer-brand">
              <img src="/logowhite.png" alt="Manarat Mathletes Club logo" width={59} height={40} />
              Manarat Mathletes Club
            </div>
            <p className="footer-desc">
              A student-run club for anyone who wants to think in numbers,
              patterns, and proofs.
            </p>
            <p className="footer-address">
              Manarat Dhaka International School &amp; College, Gulshan,
              Dhaka-1212
            </p>
            <a
              className="footer-social"
              href="https://instagram.com/manaratmath.official"
              target="_blank"
              rel="noreferrer"
            >
              @manaratmath.official
            </a>
          </div>

          <div>
            <h2 className="footer-col-title">Quick Links</h2>
            <ul className="footer-quicklinks">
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
              {sections.mock_olympiad && (
                <li>
                  <Link to="/mock-olympiad">Mock Olympiad</Link>
                </li>
              )}
              <li>
                <button
                  type="button"
                  className="footer-tour-link"
                  onClick={() => window.dispatchEvent(new Event(START_TOUR_EVENT))}
                >
                  Take the tour
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="footer-col-title">Contact Us</h2>
            <div className="footer-contact-item">
              <span className="footer-contact-label">Club In-Charge</span>
              <div className="footer-contact-name">Md. Shariful Islam</div>
              <a
                href="https://wa.me/8801921044564"
                target="_blank"
                rel="noreferrer"
                className="footer-contact-link"
                aria-label="Message Club In-Charge Md. Shariful Islam on WhatsApp at 01921044564"
              >
                01921044564
              </a>
            </div>
            <div className="footer-contact-item">
              <span className="footer-contact-label">Email</span>
              <a
                href="mailto:manaratmathletesclub@gmail.com"
                className="footer-contact-link"
                aria-label="Email Manarat Mathletes Club at manaratmathletesclub@gmail.com"
              >
                manaratmathletesclub@gmail.com
              </a>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>&copy; {new Date().getFullYear()} Manarat Mathletes Club</span>
          <span>Developed by Muntasir B28</span>
        </div>
      </div>
    </footer>
  );
}
