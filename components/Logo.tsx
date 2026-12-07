"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";

// Falls back to the app's first letter when the favicon is missing or fails to load.
export default function Logo({ src, name, size = 44 }: { src?: string; name: string; size?: number }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className="grid shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-white" style={{ width: size, height: size }}>
      {src && !broken
        ? <img src={src} alt={`${name} logo`} style={{ width: size * 0.58, height: size * 0.58 }} className="object-contain" onError={() => setBroken(true)} onLoad={(e) => { if (e.currentTarget.naturalWidth <= 1) setBroken(true); }} />
        : <span className="font-semibold text-neutral-700" style={{ fontSize: size * 0.42 }}>{name[0]?.toUpperCase()}</span>}
    </span>
  );
}
