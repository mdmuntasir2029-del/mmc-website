import { useEffect, useState } from "react";
import * as db from "../lib/db";
import type { ResourceCategory, ResourceItem } from "../lib/types";
import SectionUnavailable from "../components/SectionUnavailable";
import { useSiteSections } from "../hooks/useSiteSections";
import FormattedText from "../components/FormattedText";

const CATEGORIES: { key: ResourceCategory; label: string }[] = [
  { key: "presentations", label: "Presentations" },
  { key: "quizzes", label: "Quizzes" },
  { key: "questions", label: "Questions" },
];

export default function ClubResources() {
  const { sections, loaded } = useSiteSections();
  const [items, setItems] = useState<Record<ResourceCategory, ResourceItem[]>>({
    presentations: [],
    quizzes: [],
    questions: [],
  });
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [presentations, quizzes, questions] = await Promise.all([
        db.getResources("presentations"),
        db.getResources("quizzes"),
        db.getResources("questions"),
      ]);
      setItems({ presentations, quizzes, questions });
      setLoading(false);
    })();
  }, []);

  async function handleDownload(item: ResourceItem) {
    setDownloadingId(item.id);
    try {
      const url = await db.getFileUrl(item.filePath);
      window.open(url, "_blank");
    } finally {
      setDownloadingId(null);
    }
  }

  function loadPreview(item: ResourceItem) {
    if (previewUrls[item.id] || !item.fileName.toLowerCase().endsWith(".pdf")) return;
    db.getFileUrl(item.filePath).then((url) => {
      setPreviewUrls((prev) => ({ ...prev, [item.id]: url }));
    });
  }

  if (loaded && !sections.resources) {
    return <SectionUnavailable />;
  }

  const isEmpty = !loading && CATEGORIES.every((c) => items[c.key].length === 0);

  return (
    <section className="section">
      <div className="container">
        <div className="section-heading">
          <h1>Resources</h1>
          <p>Presentations, quizzes, and question banks shared by the club.</p>
        </div>

        <aside className="resources-notice" aria-label="Copyright notice">
          <p>
            Not all materials here are owned by Manarat Mathletes Club. It is
            only re-distributed for educational purposes. Where due, credits
            and sources are mentioned. For any copyright claims or take-down
            requests, contact:{" "}
            <a href="mailto:manaratmathletesclub@gmail.com">manaratmathletesclub@gmail.com</a>
          </p>
        </aside>

        {loading ? (
          <p style={{ textAlign: "center" }}>Loading...</p>
        ) : isEmpty ? (
          <div className="empty-state">No resources uploaded yet &mdash; check back soon.</div>
        ) : (
          CATEGORIES.map(
            (c) =>
              items[c.key].length > 0 && (
                <div className="resource-category-group" key={c.key}>
                  <h2 className="resource-category-title">{c.label}</h2>
                  <div className="resource-list">
                    {items[c.key].map((item) => {
                      const isPdf = item.fileName.toLowerCase().endsWith(".pdf");
                      return (
                        <div
                          className="pub-resource-card"
                          key={item.id}
                          onMouseEnter={() => loadPreview(item)}
                          onFocus={() => loadPreview(item)}
                        >
                          <div className="pub-resource-item">
                            <div>
                              <div className="name">{item.title}</div>
                              <div className="meta">
                                {item.fileName} &middot;{" "}
                                {new Date(item.uploadedAt).toLocaleDateString()}
                              </div>
                              {item.description && (
                                <FormattedText className="desc" text={item.description} />
                              )}
                            </div>
                            <button
                              className="btn btn-primary btn-sm"
                              disabled={downloadingId === item.id}
                              onClick={() => handleDownload(item)}
                            >
                              {downloadingId === item.id ? "Preparing..." : "Download"}
                            </button>
                          </div>
                          {isPdf && (
                            <div className="pub-resource-preview" tabIndex={-1}>
                              {previewUrls[item.id] ? (
                                <iframe
                                  src={`${previewUrls[item.id]}#toolbar=0&navpanes=0&view=FitH`}
                                  title={`Preview of ${item.title}`}
                                  loading="lazy"
                                />
                              ) : (
                                <div className="pub-resource-preview-placeholder">
                                  Loading preview...
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )
          )
        )}
      </div>
    </section>
  );
}
