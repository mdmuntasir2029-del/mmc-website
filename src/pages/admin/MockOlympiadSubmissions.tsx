import { Fragment, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import * as db from "../../lib/db";
import type { MockOlympiad, MockOlympiadSubmission } from "../../lib/types";

// Spreadsheet apps run a cell that starts with = + - or @ as a formula,
// so a participant could type one into a free-text particulars field
// and have it run when the organiser opens the export (C8 in the
// dry-run plan). Such cells get a leading apostrophe, which shows the
// text as typed. Plain numbers like -7 are left alone.
function neutraliseFormula(cell: string): string {
  if (/^[=+\-@\t\r]/.test(cell) && !/^-?\d+(\.\d+)?$/.test(cell)) return "'" + cell;
  return cell;
}

export default function AdminMockOlympiadSubmissions() {
  const { id } = useParams<{ id: string }>();
  const [olympiad, setOlympiad] = useState<MockOlympiad | null>(null);
  const [submissions, setSubmissions] = useState<MockOlympiadSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  async function load() {
    if (!id) return;
    setLoading(true);
    const [all, subs] = await Promise.all([db.getMockOlympiads(), db.getMockOlympiadSubmissions(id)]);
    setOlympiad(all.find((o) => o.id === id) ?? null);
    setSubmissions(subs);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function exportCsv() {
    if (!olympiad) return;
    const header = [
      "Access Code",
      ...olympiad.fields.map((f) => f.label),
      ...Array.from({ length: olympiad.numQuestions }, (_, i) => `Q${i + 1}`),
      "Last Saved",
    ];
    const rows = submissions.map((s) => [
      s.accessCode,
      ...olympiad.fields.map((f) => s.particulars[f.key] ?? ""),
      ...Array.from({ length: olympiad.numQuestions }, (_, i) => s.answers[String(i + 1)] ?? ""),
      new Date(s.updatedAt).toLocaleString(),
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${neutraliseFormula(String(cell)).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mmc-mock-olympiad-${olympiad.slug}-submissions.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return <p>Loading...</p>;
  }

  if (!olympiad) {
    return (
      <>
        <p className="empty-state">Category not found.</p>
        <Link to="/admin/mock-olympiad" className="text-link">&larr; Back to Mock Olympiad</Link>
      </>
    );
  }

  return (
    <>
      <div className="admin-content-header">
        <div>
          <h2>{olympiad.name} — Submissions</h2>
          <p>
            <Link to="/admin/mock-olympiad" className="text-link">&larr; Back to Mock Olympiad</Link>
          </p>
        </div>
        <button className="btn btn-secondary" onClick={exportCsv} disabled={submissions.length === 0}>
          Export CSV
        </button>
      </div>

      <div className="panel">
        {submissions.length === 0 ? (
          <div className="empty-state">No submissions yet.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Access Code</th>
                {olympiad.fields.map((f) => (
                  <th key={f.key}>{f.label}</th>
                ))}
                <th>Answered</th>
                <th>Last saved</th>
                <th style={{ width: 90 }} />
              </tr>
            </thead>
            <tbody>
              {submissions.map((s) => (
                <Fragment key={s.id}>
                  <tr>
                    <td>{s.accessCode}</td>
                    {olympiad.fields.map((f) => (
                      <td key={f.key}>{s.particulars[f.key] ?? "—"}</td>
                    ))}
                    <td>
                      {Object.keys(s.answers).length} / {olympiad.numQuestions}
                    </td>
                    <td>{new Date(s.updatedAt).toLocaleString()}</td>
                    <td>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setExpandedId(expandedId === s.id ? null : s.id)}
                      >
                        {expandedId === s.id ? "Hide" : "View"}
                      </button>
                    </td>
                  </tr>
                  {expandedId === s.id && (
                    <tr>
                      <td colSpan={olympiad.fields.length + 4}>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, padding: "6px 0" }}>
                          {Array.from({ length: olympiad.numQuestions }, (_, i) => (
                            <div
                              key={i}
                              style={{
                                minWidth: 120,
                                padding: 8,
                                border: "1.5px solid #d3ead4",
                                borderRadius: 6,
                              }}
                            >
                              <strong>Q{i + 1}</strong>
                              <div>{s.answers[String(i + 1)] ?? <em>blank</em>}</div>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
