"use client";
import { useState } from "react";

/** One large photo with thumbnails to switch between them. */
export function Gallery({ photos, alt }: { photos: string[]; alt: string }) {
  const [at, setAt] = useState(0);
  return (
    <div className="pgal">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="pgal-main" src={photos[at] ?? photos[0]} alt={`${alt}, ${at + 1}`} />
      {photos.length > 1 && (
        <div className="pgal-row">
          {photos.map((src, i) => (
            <button key={i} type="button" aria-pressed={i === at} aria-label={`${alt}, ${i + 1}`} onClick={() => setAt(i)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
