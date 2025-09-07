
import React, { useEffect, useState } from "react";

/**
 * NooSpace component (refactor)
 * - Ritual Orbs (3 posts/day)
 * - Partial airdrop unlock visualization
 * - Local mock of Post-to-Earn and Resonance (no API keys in repo)
 * - Simple, accessible UI suitable for a pitch/prototype
 */

const DAILY_LIMIT = 3;
const MAX_CHARS = 240;
const AIRDROP_PER_USER = 1600; // display number only
const HARVEST_CYCLE_DAYS = 9;

function Orb({ filled, index }) {
  return (
    <div className={"orb " + (filled ? "filled" : "empty")} aria-hidden>
      <div className="orb-inner" />
    </div>
  );
}

export default function Noospace({ guestMode = false }) {
  const [text, setText] = useState("");
  const [entries, setEntries] = useState([]);
  const [usedToday, setUsedToday] = useState(0);
  const [nooBalance, setNooBalance] = useState(0);
  const [mantraOn, setMantraOn] = useState(true);
  const [daysSinceStart, setDaysSinceStart] = useState(0);

  // Load from localStorage (mock persistence)
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("noospace_entries") || "[]");
      setEntries(saved);
      const used = parseInt(localStorage.getItem("noospace_usedToday") || "0", 10);
      setUsedToday(used);
      const bal = parseInt(localStorage.getItem("noo_balance") || "0", 10);
      setNooBalance(bal);
      const start = parseInt(localStorage.getItem("noospace_start") || Date.now(), 10);
      localStorage.setItem("noospace_start", String(start));
      const days = Math.floor((Date.now() - start) / (1000 * 60 * 60 * 24));
      setDaysSinceStart(days);
    } catch (e) {
      console.warn("noospace local load failed", e);
    }
    // reset usedToday at midnight local time
    const midnightMs = new Date();
    midnightMs.setHours(24, 0, 0, 0);
    const t = setTimeout(() => {
      setUsedToday(0);
      localStorage.setItem("noospace_usedToday", "0");
    }, midnightMs.getTime() - Date.now());
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    localStorage.setItem("noospace_entries", JSON.stringify(entries));
  }, [entries]);

  useEffect(() => {
    localStorage.setItem("noospace_usedToday", String(usedToday));
  }, [usedToday]);

  useEffect(() => {
    localStorage.setItem("noo_balance", String(nooBalance));
  }, [nooBalance]);

  function canPost() {
    return usedToday < DAILY_LIMIT && text.trim().length > 0 && text.length <= MAX_CHARS;
  }

  function post() {
    if (!canPost()) return;
    // simple reward logic: base 5 NOO, +mantra multiplier
    const base = 5;
    const multiplier = mantraOn ? 1.4 : 1.0; // 40% bonus for intentional mantra
    const reward = Math.round(base * multiplier);
    const entry = {
      id: Date.now(),
      text: text.trim(),
      reward,
      time: new Date().toISOString(),
      resonates: 0,
    };
    setEntries([entry, ...entries].slice(0, 200));
    setUsedToday(usedToday + 1);
    setNooBalance(nooBalance + reward);
    setText("");
  }

  function resonate(idx) {
    // simple resonance: increase resonates and grant small reward
    setEntries((prev) => {
      const next = prev.map((e, i) => {
        if (i === idx) {
          return { ...e, resonates: (e.resonates || 0) + 1 };
        }
        return e;
      });
      return next;
    });
    setNooBalance(nooBalance + 1); // tiny reward
  }

  function burnForHighlight(idx) {
    // user can burn 20 NOO to highlight a post (mock)
    if (nooBalance < 20) return alert("Not enough NOO to perform sacrifice (20 NOO).");
    setNooBalance(nooBalance - 20);
    setEntries((prev) => {
      const next = prev.map((e, i) => (i === idx ? { ...e, highlighted: true } : e));
      return next;
    });
  }

  const airdropUnlockedPercent = Math.min(100, Math.floor((usedToday / DAILY_LIMIT) * 100));

  return (
    <div className="noo-wrap">
      <header className="noo-topbar">
        <div className="brand">
          <div className="logo">NOO</div>
          <div>
            <div className="title">NooSpace — Noosphere Protocol</div>
            <div className="subtitle">Resonance · Brevity · Ritual</div>
          </div>
        </div>
        <div className="status">
          <div className="balance">NOO: <strong>{nooBalance}</strong></div>
          <div className="harvest">Harvest cycle: {HARVEST_CYCLE_DAYS}d · Day #{daysSinceStart}</div>
        </div>
      </header>

      <main className="noo-main">
        <section className="ritual">
          <div className="orbs" aria-label="Daily post orbs">
            {Array.from({ length: DAILY_LIMIT }).map((_, i) => (
              <Orb key={i} filled={i < usedToday} index={i} />
            ))}
          </div>

          <div className="composer">
            <textarea
              placeholder={guestMode ? "Guest mode — read-only preview. Connect wallet to post." : "Share a short resonant thought... (max 240 chars)"}
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, MAX_CHARS))}
              disabled={guestMode || usedToday >= DAILY_LIMIT}
              rows={3}
            />
            <div className="composer-row">
              <label className="mantra">
                <input type="checkbox" checked={mantraOn} onChange={() => setMantraOn(!mantraOn)} /> Intent mantra
              </label>
              <div className="controls">
                <div className="chars">{text.length}/{MAX_CHARS}</div>
                <button className="post-btn" onClick={post} disabled={!canPost() || guestMode}>
                  {guestMode ? "Connect Wallet" : "Post & Harvest"}
                </button>
              </div>
            </div>
            <div className="airdrop-visual">
              Airdrop: {AIRDROP_PER_USER} NOO · Unlock progress: {airdropUnlockedPercent}%
            </div>
          </div>
        </section>

        <section className="feed">
          <h3>Recent Thoughts</h3>
          {entries.length === 0 ? (
            <div className="empty">No posts yet — be the first seed.</div>
          ) : (
            <ul className="entries">
              {entries.map((e, i) => (
                <li key={e.id} className={"entry " + (e.highlighted ? "highlight" : "")}>
                  <div className="entry-text">{e.text}</div>
                  <div className="entry-meta">
                    <div>+{e.reward} NOO</div>
                    <div className="resonate">
                      <button onClick={() => resonate(i)}>Resonate ({e.resonates || 0})</button>
                      <button onClick={() => burnForHighlight(i)} className="burn">Sacrifice 20 NOO</button>
                    </div>
                    <time>{new Date(e.time).toLocaleString()}</time>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      <footer className="noo-footer">
        <div>NooSpace — Mycelial social protocol • NOO token</div>
        <div>Design: Ritual minimal · Tokenomics: Deflationary · Vision: Noosphere</div>
      </footer>
    </div>
  );
}
