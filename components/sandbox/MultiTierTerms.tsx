"use client";

import { useState } from "react";

const BASE_PRICE = 100;
const TERM_OPTIONS = [
  { days: 30, discount: 0, label: "30 Days" },
  { days: 45, discount: 3, label: "45 Days" },
  { days: 60, discount: 5, label: "60 Days" },
  { days: 90, discount: 8, label: "90 Days" },
];

export function MultiTierTerms() {
  const [termIndex, setTermIndex] = useState(1);
  const [volume, setVolume] = useState(500);

  const term = TERM_OPTIONS[termIndex];
  const discount = term.discount;
  const volumeDiscount = volume >= 1000 ? 2 : volume >= 500 ? 1 : 0;
  const totalDiscount = discount + volumeDiscount;
  const adjustedPrice = BASE_PRICE * (1 - totalDiscount / 100);
  const totalCost = adjustedPrice * volume;

  return (
    <div>
      <p className="bento-label mb-3">MULTI-TIER TERMS MATRIX</p>
      <p className="text-[var(--hv-text-secondary)] text-xs font-light mb-4">
        Term Selection Slider
      </p>

      <div className="flex gap-1.5 mb-4">
        {TERM_OPTIONS.map((opt, i) => (
          <button
            key={opt.days}
            onClick={() => setTermIndex(i)}
            className={`flex-1 py-2 text-xs rounded-md transition-all ${
              termIndex === i
                ? "bg-[var(--hv-text-secondary)] text-[var(--hv-text-secondary)]"
                : "bg-[var(--hv-text-secondary)] text-[var(--hv-text-secondary)] border border-[var(--hv-text-secondary)]"
            }`}
            style={{ fontWeight: 500 }}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="mb-4">
        <p className="text-[var(--hv-text-secondary)] text-xs font-light mb-1">
          Volume: {volume} units
        </p>
        <input
          type="range"
          min={100}
          max={5000}
          step={100}
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
          style={{ background: "var(--hv-surface)", accentColor: "var(--hv-text-secondary)" }}
        />
      </div>

      <div
        className="rounded-lg p-3 space-y-1.5"
        style={{ background: "var(--hv-surface)", border: "1px solid var(--hv-text-primary)" }}
      >
        <div className="flex justify-between text-xs">
          <span className="text-[var(--hv-text-secondary)] font-light">Base unit price</span>
          <span className="text-[var(--hv-text-primary)] font-medium">EGP {BASE_PRICE.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-[var(--hv-text-secondary)] font-light">Term discount ({term.days}d)</span>
          <span className="text-[var(--hv-text-secondary)] font-medium">-{discount}%</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-[var(--hv-text-secondary)] font-light">Volume discount</span>
          <span className="text-[var(--hv-text-secondary)] font-medium">-{volumeDiscount}%</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-[var(--hv-text-secondary)] font-light">Total discount</span>
          <span className="text-[var(--hv-text-secondary)] font-medium">{totalDiscount}%</span>
        </div>
        <div className="border-t pt-1.5 mt-1.5 space-y-1" style={{ borderColor: "var(--hv-text-primary)" }}>
          <div className="flex justify-between text-xs">
            <span className="text-[var(--hv-text-primary)] font-medium">Adjusted unit price</span>
            <span className="text-[var(--hv-text-primary)] font-medium">EGP {adjustedPrice.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-[var(--hv-text-primary)] font-medium">Total cost ({volume} units)</span>
            <span className="text-[var(--hv-text-secondary)] font-medium">EGP {totalCost.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
