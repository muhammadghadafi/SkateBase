import { useState } from "react";
import { spotImageFor } from "../helpers/spotImages";
import { LogoMark } from "./Logo";

/** Spot photo (bundled image → imageUrl) with a branded placeholder when neither loads. */
export default function SpotImage({ spot, className = "" }) {
  const src = spotImageFor(spot.name) || spot.imageUrl;
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={spot.name}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`flex h-full w-full items-center justify-center bg-panel-2 ${className}`}
      style={{
        backgroundImage:
          "repeating-linear-gradient(135deg, transparent 0 14px, rgba(255,255,255,0.025) 14px 28px)",
      }}
    >
      <LogoMark className="size-12 opacity-30 grayscale" />
    </div>
  );
}
