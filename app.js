import React, { useEffect, useState } from "https://esm.sh/react@18.3.1";
import { createRoot } from "https://esm.sh/react-dom@18.3.1/client";
import htm from "https://esm.sh/htm@3.1.1";
import { lookupWasteItem } from "./wasteApi.js";

const html = htm.bind(React.createElement);

const quickSearches = [
  "plastic bottle",
  "battery",
  "banana peel",
  "paint can",
  "old clothes",
  "used cooking oil"
];

const insightCards = [
  {
    title: "Reduce First",
    text: "The cleanest waste is the waste we never create. Choosing refillable and durable products is the strongest RRR move."
  },
  {
    title: "Reuse Smartly",
    text: "Many items can stay useful longer through refill, repair, donation, or upcycling before they become waste."
  },
  {
    title: "Recycle Right",
    text: "Recycling only works when materials are sorted correctly, kept reasonably clean, and sent through the right stream."
  }
];

function PriorityBadge({ level }) {
  const labels = {
    critical: "Handle Carefully",
    high: "High Impact",
    medium: "Good to Sort"
  };

  return html`<span className=${`priority-badge priority-${level}`}>${labels[level] || "Guidance"}</span>`;
}

function ResultPanel({ result, query, onQuickSearch }) {
  if (!result) {
    return html`
      <section className="result-panel empty-state">
        <p className="eyebrow">Ready to sort</p>
        <h2>Type any common waste item to get the right disposal path.</h2>
        <p>
          Try everyday items like batteries, food scraps, paper, glass, packaging, or old clothes. The guide
          explains where it goes, what to avoid, and how it supports RRR.
        </p>
        <div className="chip-row">
          ${quickSearches.map(
            (item) =>
              html`<button key=${item} className="chip" onClick=${() => onQuickSearch(item)}>${item}</button>`
          )}
        </div>
      </section>
    `;
  }

  if (!result.match) {
    return html`
      <section className="result-panel not-found">
        <p className="eyebrow">No exact guide yet</p>
        <h2>We could not confidently match "${query}".</h2>
        <p>Try a simpler name, like "bottle", "paper", "battery", or pick one of these close matches.</p>
        <div className="chip-row">
          ${result.suggestions.map(
            (item) =>
              html`<button key=${item.id} className="chip" onClick=${() => onQuickSearch(item.name)}>
                ${item.name}
              </button>`
          )}
        </div>
      </section>
    `;
  }

  const { match } = result;

  return html`
    <section className="result-panel">
      <div className="result-header">
        <div>
          <p className="eyebrow">Disposal guidance</p>
          <h2>${match.name}</h2>
        </div>
        <${PriorityBadge} level=${match.priority} />
      </div>

      ${
        result.source === "openai"
          ? html`<p className="source-note">
              AI guidance was used for "${query}". Local disposal rules may vary, especially for hazardous items.
            </p>`
          : null
      }

      <div className="hero-grid">
        <article className="hero-card route-card">
          <span className="section-label">Best destination</span>
          <strong>${match.bin}</strong>
          <p>${match.condition}</p>
        </article>
        <article className="hero-card category-card">
          <span className="section-label">Waste type</span>
          <strong>${match.category}</strong>
          <p>${match.impact}</p>
        </article>
      </div>

      <div className="content-grid">
        <article className="info-card">
          <h3>How to dispose correctly</h3>
          <ol className="steps-list">
            ${match.steps.map((step) => html`<li key=${step}>${step}</li>`)}
          </ol>
        </article>

        <article className="info-card caution-card">
          <h3>Avoid this</h3>
          <p>${match.avoid}</p>
        </article>

        <article className="info-card full-width">
          <h3>Support RRR with this item</h3>
          <div className="rrr-grid">
            <div>
              <span>Reduce</span>
              <p>${match.rrr.reduce}</p>
            </div>
            <div>
              <span>Reuse</span>
              <p>${match.rrr.reuse}</p>
            </div>
            <div>
              <span>Recycle</span>
              <p>${match.rrr.recycle}</p>
            </div>
          </div>
        </article>
      </div>
    </section>
  `;
}

function App() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("idle");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [knownItems, setKnownItems] = useState([]);

  useEffect(() => {
    const boot = async () => {
      try {
        setStatus("loading");
        const initial = await lookupWasteItem("battery");
        setKnownItems(initial.allItems);
        setResult(initial);
        setQuery("battery");
        setStatus("ready");
      } catch (loadError) {
        setError(loadError.message);
        setStatus("error");
      }
    };

    boot();
  }, []);

  const handleSearch = async (event) => {
    event.preventDefault();

    if (!query.trim()) {
      return;
    }

    try {
      setStatus("searching");
      setError("");
      const nextResult = await lookupWasteItem(query);
      setKnownItems(nextResult.allItems);
      setResult(nextResult);
      setStatus("ready");
    } catch (searchError) {
      setError(searchError.message);
      setStatus("error");
    }
  };

  const runQuickSearch = async (item) => {
    setQuery(item);
    try {
      setStatus("searching");
      const nextResult = await lookupWasteItem(item);
      setKnownItems(nextResult.allItems);
      setResult(nextResult);
      setStatus("ready");
    } catch (searchError) {
      setError(searchError.message);
      setStatus("error");
    }
  };

  return html`
    <main className="app-shell">
      <div className="ambient ambient-left" aria-hidden="true"></div>
      <div className="ambient ambient-right" aria-hidden="true"></div>

      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow">WasteWise</p>
          <h1>Cleaner disposal decisions for a healthier city.</h1>
          <p className="lead">
            Enter any common waste item and get a clear answer on where it belongs, what mistakes to avoid, and
            how your action supports Reduce, Reuse, Recycle.
          </p>

          <form className="search-panel" onSubmit=${handleSearch}>
            <label htmlFor="waste-query" className="sr-only">Type a waste item</label>
            <input
              id="waste-query"
              name="waste-query"
              type="text"
              value=${query}
              onInput=${(event) => setQuery(event.target.value)}
              placeholder="Try: plastic bottle, battery, old clothes..."
              autoComplete="off"
            />
            <button type="submit" disabled=${status === "loading" || status === "searching"}>
              ${status === "searching" ? "Checking..." : "Find disposal method"}
            </button>
          </form>

          <div className="chip-row">
            ${quickSearches.map(
              (item) =>
                html`<button key=${item} className="chip" onClick=${() => runQuickSearch(item)}>${item}</button>`
            )}
          </div>
          <p className="helper-note">
            Natural phrases work too, like "where do I throw a broken mug" or "how to dispose old charger".
          </p>

          <div className="stats-strip">
            <div>
              <strong>${knownItems.length || 12}</strong>
              <span>common items covered</span>
            </div>
            <div>
              <strong>RRR</strong>
              <span>reduce, reuse, recycle focus</span>
            </div>
            <div>
              <strong>Fast</strong>
              <span>practical guidance in seconds</span>
            </div>
          </div>
        </div>

        <div className="insight-stack">
          ${insightCards.map(
            (card) => html`<article key=${card.title} className="insight-card">
              <span>${card.title}</span>
              <p>${card.text}</p>
            </article>`
          )}
        </div>
      </section>

      ${
        error
          ? html`<section className="result-panel error-state">
              <p className="eyebrow">Something went wrong</p>
              <h2>${error}</h2>
              <p>Please refresh the page and try again.</p>
            </section>`
          : html`<${ResultPanel} result=${result} query=${query} onQuickSearch=${runQuickSearch} />`
      }

      <section className="bottom-banner">
        <div>
          <p className="eyebrow">Why this matters</p>
          <h2>Cleaner streets start with better sorting at the source.</h2>
        </div>
        <p>
          When waste is separated correctly, recyclable materials stay useful, hazardous items stay out of the
          environment, and neighborhoods become safer, cleaner, and easier to maintain.
        </p>
      </section>
    </main>
  `;
}

createRoot(document.getElementById("root")).render(html`<${App} />`);
