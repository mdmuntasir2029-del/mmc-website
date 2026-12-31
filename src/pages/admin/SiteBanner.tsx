import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import * as db from "../../lib/db";
import FormattingTextarea from "../../components/FormattingTextarea";
import { describeError } from "../../lib/errors";

export default function AdminSiteBanner() {
  const [message, setMessage] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    db.getSiteBanner()
      .then((b) => {
        setMessage(b.message);
        setLinkUrl(b.linkUrl ?? "");
        setEnabled(b.enabled);
      })
      .catch((err) => setError(describeError(err, "Could not load the banner.")))
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaved(false);
    setSaving(true);
    try {
      await db.updateSiteBanner({ message: message.trim(), linkUrl: linkUrl.trim() || null, enabled });
      setSaved(true);
    } catch (err) {
      setError(describeError(err, "Could not save the banner."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="admin-content-header">
        <div>
          <h2>Announcement Banner</h2>
          <p>A continuously scrolling strip shown at the top of every page when enabled.</p>
        </div>
      </div>

      {error && <div className="form-msg error">{error}</div>}
      {saved && <div className="form-msg">Saved.</div>}

      <div className="panel">
        {loading ? (
          <p>Loading...</p>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-field">
              <label>
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  style={{ marginRight: 8 }}
                />
                Show the banner on the site
              </label>
            </div>
            <div className="form-field">
              <label>Message</label>
              <FormattingTextarea
                inline
                allowLinks={false}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
              />
            </div>
            <div className="form-field">
              <label>Link (optional)</label>
              <input
                type="text"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="/mock-olympiad"
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </button>
          </form>
        )}
      </div>
    </>
  );
}
