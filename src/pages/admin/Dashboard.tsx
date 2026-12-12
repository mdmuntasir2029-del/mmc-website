import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as db from "../../lib/db";
import { useAuth } from "../../context/AuthContext";
import type { AdminSection } from "../../lib/types";

interface StatCard {
  section: AdminSection;
  to: string;
  label: string;
  load: () => Promise<number>;
}

// Each count belongs to one admin section. The database only returns
// rows for sections this admin holds (see has_admin_section() in
// schema.sql), so a card for any other section would just read 0 —
// those cards are left out instead of fetched.
const CARDS: StatCard[] = [
  {
    section: "olympiad_registrations",
    to: "/admin/olympiad-registrations",
    label: "Olympiad Registrations",
    load: async () => (await db.getOlympiadRegistrations()).length,
  },
  {
    section: "activity_log",
    to: "/admin/activity-log",
    label: "Activity Log Entries",
    load: async () => (await db.getActivityLog()).length,
  },
  {
    section: "resources",
    to: "/admin/resources",
    label: "Resources Uploaded",
    load: async () => {
      const [pres, quizzes, questions] = await Promise.all([
        db.getResources("presentations"),
        db.getResources("quizzes"),
        db.getResources("questions"),
      ]);
      return pres.length + quizzes.length + questions.length;
    },
  },
  {
    section: "articles",
    to: "/admin/articles",
    label: "Articles Published",
    load: async () => (await db.getArticles()).length,
  },
  {
    section: "forum",
    to: "/admin/forum",
    label: "Forum Posts",
    load: async () => (await db.getForumPosts()).length,
  },
];

export default function Dashboard() {
  const { canAccess } = useAuth();
  const visible = CARDS.filter((c) => canAccess(c.section));
  const visibleKey = visible.map((c) => c.section).join(",");
  const [counts, setCounts] = useState<Partial<Record<AdminSection, number>>>({});

  useEffect(() => {
    let cancelled = false;
    const cards = CARDS.filter((c) => visibleKey.split(",").includes(c.section));
    Promise.all(cards.map(async (c) => [c.section, await c.load()] as const))
      .then((pairs) => {
        if (!cancelled) setCounts(Object.fromEntries(pairs));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [visibleKey]);

  return (
    <>
      <div className="admin-content-header">
        <div>
          <h2>Dashboard</h2>
          <p>Quick overview of the club's data.</p>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="empty-state">
          No sections have been granted to your account yet. Ask the super
          admin to grant you a section or assign you a role.
        </p>
      ) : (
        <div className="stat-grid">
          {visible.map((c) => (
            <Link to={c.to} className="stat-card" key={c.section}>
              <div className="num">{counts[c.section] ?? 0}</div>
              <div className="label">{c.label}</div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
