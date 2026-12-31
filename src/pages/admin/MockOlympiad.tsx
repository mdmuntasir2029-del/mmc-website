import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import * as db from "../../lib/db";
import type { MockOlympiad, FestStatus, CustomFieldDef, CustomFieldType } from "../../lib/types";
import FormattingTextarea from "../../components/FormattingTextarea";
import { describeError, isDuplicateError } from "../../lib/errors";
import { formatDhakaTime } from "../../lib/mockOlympiadStatus";
import { toLocalInput } from "../../lib/datetimeInput";

/** Form-editing shape for one particulars field row — mirrors the same
 *  pattern used for event custom fields in FestHubDashboard.tsx. */
interface FieldFormRow {
  label: string;
  type: CustomFieldType;
  required: boolean;
  optionsText: string;
  /** At most one row may set this — see CustomFieldDef.unique. */
  unique: boolean;
}

const EMPTY_FIELD: FieldFormRow = { label: "", type: "text", required: false, optionsText: "", unique: false };

const EMPTY_FORM = {
  slug: "",
  name: "",
  numQuestions: "10",
  instructions: "",
  startsAt: "",
  durationMinutes: "60",
  status: "draft" as FestStatus,
  unlisted: false,
  fields: [] as FieldFormRow[],
};

function toSlug(s: string): string {
  return s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function toFieldDefs(rows: FieldFormRow[]): CustomFieldDef[] {
  const seen = new Map<string, number>();
  return rows
    .filter((r) => r.label.trim())
    .map((r) => {
      let key = toSlug(r.label) || "field";
      const count = seen.get(key) ?? 0;
      seen.set(key, count + 1);
      if (count > 0) key = `${key}-${count + 1}`;
      return {
        key,
        label: r.label.trim(),
        type: r.type,
        required: r.required,
        options: r.type === "select" ? r.optionsText.split(",").map((o) => o.trim()).filter(Boolean) : null,
        unique: r.unique,
      };
    });
}

function fromFieldDefs(defs: CustomFieldDef[]): FieldFormRow[] {
  return defs.map((d) => ({
    label: d.label,
    type: d.type,
    required: d.required,
    optionsText: (d.options ?? []).join(", "),
    unique: d.unique ?? false,
  }));
}

export default function AdminMockOlympiad() {
  const [olympiads, setOlympiads] = useState<MockOlympiad[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    setOlympiads(await db.getMockOlympiads());
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  function startAdd() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setPdfFile(null);
    setFileInputKey((k) => k + 1);
    setError("");
  }

  function startEdit(o: MockOlympiad) {
    setEditingId(o.id);
    setForm({
      slug: o.slug,
      name: o.name,
      numQuestions: String(o.numQuestions),
      instructions: o.instructions,
      startsAt: toLocalInput(o.startsAt),
      durationMinutes: String(o.durationMinutes),
      status: o.status,
      unlisted: o.unlisted,
      fields: fromFieldDefs(o.fields),
    });
    setPdfFile(null);
    setFileInputKey((k) => k + 1);
    setError("");
  }

  function addFieldRow() {
    setForm((f) => ({ ...f, fields: [...f.fields, { ...EMPTY_FIELD }] }));
  }
  function updateFieldRow(index: number, patch: Partial<FieldFormRow>) {
    setForm((f) => ({ ...f, fields: f.fields.map((row, i) => (i === index ? { ...row, ...patch } : row)) }));
  }
  function removeFieldRow(index: number) {
    setForm((f) => ({ ...f, fields: f.fields.filter((_, i) => i !== index) }));
  }
  // At most one field can be the uniqueness key — checking one unchecks
  // any other, rather than allowing an ambiguous multi-field selection.
  function setUniqueFieldRow(index: number, value: boolean) {
    setForm((f) => ({
      ...f,
      fields: f.fields.map((row, i) => ({ ...row, unique: value && i === index })),
    }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const numQuestions = parseInt(form.numQuestions, 10);
    const durationMinutes = parseInt(form.durationMinutes, 10);
    if (!form.name.trim() || !form.startsAt || !numQuestions || numQuestions < 1 || !durationMinutes) {
      setError("Name, start time, a positive question count, and a positive duration are all required.");
      return;
    }
    const slug = toSlug(form.slug || form.name);
    if (!slug) {
      setError("Could not derive a URL slug from that name — set one explicitly.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        numQuestions,
        instructions: form.instructions.trim(),
        fields: toFieldDefs(form.fields),
        startsAt: new Date(form.startsAt).toISOString(),
        durationMinutes,
        status: form.status,
        unlisted: form.unlisted,
      };
      let id = editingId;
      if (id) {
        await db.updateMockOlympiad(id, payload);
      } else {
        const row = await db.addMockOlympiad({ ...payload, slug });
        id = row.id;
      }
      if (pdfFile) {
        await db.uploadMockOlympiadPdf(id, pdfFile);
      }
      startAdd();
      setFileInputKey((k) => k + 1);
      load();
    } catch (err) {
      setError(
        isDuplicateError(err)
          ? `Another category already uses the URL slug "${slug}". Edit that category instead (its Edit button is in the list below), or type a different URL slug.`
          : describeError(err, "Could not save this category.")
      );
    } finally {
      setSaving(false);
    }
  }

  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

  // A draft copy with every setting and its own copy of the paper, named
  // "<name> (copy)" on the first free slug; it then opens in the form so
  // the admin can rename it and change the time before publishing.
  async function handleDuplicate(o: MockOlympiad) {
    setError("");
    const taken = new Set(olympiads.map((x) => x.slug));
    let slug = `${o.slug}-copy`;
    for (let n = 2; taken.has(slug); n++) slug = `${o.slug}-copy-${n}`;
    setDuplicatingId(o.id);
    try {
      const copy = await db.duplicateMockOlympiad(o, slug, `${o.name} (copy)`);
      await load();
      startEdit(copy);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      await load();
      setError(describeError(err, "Could not duplicate this category."));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setDuplicatingId(null);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this category and ALL its submissions? This cannot be undone.")) return;
    await db.deleteMockOlympiad(id);
    load();
  }

  return (
    <>
      <div className="admin-content-header">
        <div>
          <h2>Mock Olympiad</h2>
          <p>
            Each category (Primary, Junior, ...) gets its own question
            paper, schedule, and answer sheet. The exam is hard-locked
            until "Starts at", stays open for "Duration" minutes, and
            closes automatically after that — both the paper and new
            answers.
          </p>
        </div>
      </div>

      {error && <div className="form-msg error">{error}</div>}

      <div className="panel">
        <div className="panel-title-row">
          <h3 style={{ margin: 0 }}>{editingId ? "Edit category" : "Add a category"}</h3>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>
                Name <span className="required">*</span>
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Primary Category"
              />
            </div>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>URL slug (blank = auto from name)</label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="primary"
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>
                Number of questions <span className="required">*</span>
              </label>
              <input
                type="number"
                min={1}
                value={form.numQuestions}
                onChange={(e) => setForm({ ...form, numQuestions: e.target.value })}
              />
            </div>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>
                Duration (minutes) <span className="required">*</span>
              </label>
              <input
                type="number"
                min={1}
                value={form.durationMinutes}
                onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>
                Starts at <span className="required">*</span>
              </label>
              <input
                type="datetime-local"
                value={form.startsAt}
                onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
              />
              {form.startsAt && !Number.isNaN(new Date(form.startsAt).getTime()) && (
                <p style={{ fontSize: "0.85rem", color: "var(--ink-soft)", margin: "6px 0 0" }}>
                  Students see: {formatDhakaTime(new Date(form.startsAt).toISOString())}
                </p>
              )}
            </div>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as FestStatus })}
              >
                <option value="draft">Draft (hidden from visitors)</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
              <label style={{ display: "flex", alignItems: "flex-start", gap: 8, marginTop: 10, fontWeight: 400 }}>
                <input
                  type="checkbox"
                  checked={form.unlisted}
                  onChange={(e) => setForm({ ...form, unlisted: e.target.checked })}
                  style={{ width: "auto", marginTop: 3 }}
                />
                <span>
                  Unlisted: only people with the link can find it. It stays off the
                  public Mock Olympiad page and never changes the site banner. Use
                  this for test runs.
                </span>
              </label>
            </div>
          </div>

          <div className="form-field">
            <label>Instructions for participants</label>
            <p style={{ fontSize: "0.85rem", color: "var(--ink-soft)", marginTop: -4, marginBottom: 10 }}>
              Shown to every participant before they can start, with a
              required "I have read and understood this" checkbox.
            </p>
            <FormattingTextarea
              rows={5}
              value={form.instructions}
              onChange={(e) => setForm({ ...form, instructions: e.target.value })}
              placeholder="e.g. You have 60 minutes. No calculators. Answer every question in the boxes on the right..."
            />
          </div>

          <div className="form-field">
            <label>Question paper (PDF)</label>
            <div className="form-file">
              <input
                key={`pdf-${fileInputKey}`}
                type="file"
                accept="application/pdf"
                onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
              />
            </div>
            {/* A file picker can't be pre-filled, so say which paper is
                already saved; leaving the picker empty keeps it. */}
            {editingId && (() => {
              const current = olympiads.find((o) => o.id === editingId);
              return (
                <p style={{ fontSize: "0.85rem", color: "var(--ink-soft)", margin: "6px 0 0" }}>
                  {pdfFile
                    ? `"${pdfFile.name}" will replace ${current?.pdfFileName ? `"${current.pdfFileName}"` : "the current paper"} when you press Update category.`
                    : current?.pdfPath
                      ? `Current paper: "${current.pdfFileName ?? "question paper.pdf"}". Leave this empty to keep it, or choose a file to replace it.`
                      : "No question paper uploaded yet."}
                </p>
              );
            })()}
          </div>

          <div className="form-field">
            <label>Particulars to collect</label>
            <p style={{ fontSize: "0.85rem", color: "var(--ink-soft)", marginTop: -4, marginBottom: 10 }}>
              What to ask each visitor for before they can see the paper —
              e.g. Name, Class, Section, Student Code, Phone Number.
            </p>
            {form.fields.map((row, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 8,
                  alignItems: "center",
                  marginBottom: 8,
                  padding: 10,
                  border: "1.5px solid #d3ead4",
                  borderRadius: 8,
                }}
              >
                <input
                  type="text"
                  placeholder="Field label, e.g. Student Code"
                  value={row.label}
                  onChange={(e) => updateFieldRow(i, { label: e.target.value })}
                  style={{ flex: 2, minWidth: 160, padding: "8px 10px", borderRadius: 6, border: "1.5px solid #d3ead4" }}
                />
                <select
                  value={row.type}
                  onChange={(e) => updateFieldRow(i, { type: e.target.value as CustomFieldType })}
                  style={{ flex: 1, minWidth: 110 }}
                >
                  <option value="text">Short text</option>
                  <option value="textarea">Paragraph</option>
                  <option value="select">Dropdown</option>
                </select>
                {row.type === "select" && (
                  <input
                    type="text"
                    placeholder="Options, comma-separated"
                    value={row.optionsText}
                    onChange={(e) => updateFieldRow(i, { optionsText: e.target.value })}
                    style={{ flex: 2, minWidth: 160, padding: "8px 10px", borderRadius: 6, border: "1.5px solid #d3ead4" }}
                  />
                )}
                <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: "0.85rem" }}>
                  <input
                    type="checkbox"
                    checked={row.required}
                    onChange={(e) => updateFieldRow(i, { required: e.target.checked })}
                  />
                  Required
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: "0.85rem" }}>
                  <input
                    type="checkbox"
                    checked={row.unique}
                    onChange={(e) => setUniqueFieldRow(i, e.target.checked)}
                  />
                  Must be unique
                </label>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => removeFieldRow(i)}>
                  Remove
                </button>
              </div>
            ))}
            <button type="button" className="btn btn-secondary btn-sm" onClick={addFieldRow}>
              + Add field
            </button>
            <p style={{ fontSize: "0.85rem", color: "var(--ink-soft)", marginTop: 8 }}>
              At most one field can be marked "Must be unique" — e.g. Student
              Code or Phone Number. A second submission can't reuse the same
              value (not case-sensitive), so the same person can't get
              around it just by typing a different name. Leave it off any
              field a student could plausibly share with a sibling/friend.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? "Saving..." : editingId ? "Update category" : "Add category"}
            </button>
            {editingId && (
              <button type="button" className="btn btn-secondary" onClick={startAdd}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="panel">
        {loading ? (
          <p>Loading...</p>
        ) : olympiads.length === 0 ? (
          <div className="empty-state">No categories yet.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Questions</th>
                <th>Starts at</th>
                <th>Duration</th>
                <th>Status</th>
                <th>Paper</th>
                <th style={{ width: 300 }} />
              </tr>
            </thead>
            <tbody>
              {olympiads.map((o) => (
                <tr key={o.id}>
                  <td>{o.name}</td>
                  <td>{o.numQuestions}</td>
                  <td>{formatDhakaTime(o.startsAt)}</td>
                  <td>{o.durationMinutes} min</td>
                  <td>{o.status}{o.unlisted ? " (unlisted)" : ""}</td>
                  <td>{o.pdfFileName ?? "—"}</td>
                  <td style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <Link className="btn btn-secondary btn-sm" to={`/admin/mock-olympiad/${o.id}/submissions`}>
                      Submissions
                    </Link>
                    <button className="btn btn-secondary btn-sm" onClick={() => startEdit(o)}>
                      Edit
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleDuplicate(o)}
                      disabled={duplicatingId !== null}
                      title="Make a draft copy with the same settings, fields, instructions and paper"
                    >
                      {duplicatingId === o.id ? "Duplicating..." : "Duplicate"}
                    </button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(o.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
