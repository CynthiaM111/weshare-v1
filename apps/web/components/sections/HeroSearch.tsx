"use client";

import { FormEvent, useState } from "react";

export function HeroSearch() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    // Live route search comes next; for now send people to the app download.
    document.getElementById("download")?.scrollIntoView({ behavior: "smooth" });
  }

  function swap() {
    setFrom(to);
    setTo(from);
  }

  return (
    <form
      onSubmit={onSubmit}
      className="w-full overflow-hidden rounded-2xl border border-white/15 bg-white/95 p-2 text-left shadow-2xl shadow-black/30 backdrop-blur-sm"
      aria-label="Search for a ride"
    >
      <div className="grid gap-2 sm:grid-cols-[1fr_auto_1fr_auto] sm:items-stretch">
        <label className="block rounded-xl bg-page px-4 py-3.5">
          <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-ink/45">
            From
          </span>
          <input
            type="text"
            name="from"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            placeholder="Kigali"
            autoComplete="off"
            className="mt-1 w-full bg-transparent text-base font-semibold text-ink outline-none placeholder:font-medium placeholder:text-ink/35"
          />
        </label>

        <button
          type="button"
          onClick={swap}
          aria-label="Swap from and to"
          className="mx-auto flex h-10 w-10 shrink-0 items-center justify-center self-center rounded-full border border-ink/10 bg-white text-ink/60 transition-colors hover:border-accent/40 hover:text-accent sm:mx-0"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M7 7h11M18 7l-3-3M18 7l-3 3M17 17H6M6 17l3-3M6 17l3 3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <label className="block rounded-xl bg-page px-4 py-3.5">
          <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-ink/45">
            To
          </span>
          <input
            type="text"
            name="to"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="Musanze"
            autoComplete="off"
            className="mt-1 w-full bg-transparent text-base font-semibold text-ink outline-none placeholder:font-medium placeholder:text-ink/35"
          />
        </label>

        <button
          type="submit"
          className="ws-btn-primary !rounded-xl sm:self-stretch sm:!px-5"
        >
          Find rides
        </button>
      </div>
    </form>
  );
}

export default HeroSearch;
