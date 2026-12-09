import { useState } from "react";
import { initials, resolveAvatarUrl } from "../helpers/helpers";

/** Round user picture with an initials fallback. `src` may be an uploaded path or a URL. */
export default function Avatar({ src, name, className = "size-9 text-xs" }) {
  const url = src?.startsWith("blob:") ? src : resolveAvatarUrl(src);
  const [failedUrl, setFailedUrl] = useState(null);

  if (url && failedUrl !== url) {
    return (
      <img
        src={url}
        alt={name || "Avatar"}
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(url)}
        className={`shrink-0 rounded-full object-cover object-[center_20%] ring-1 ring-line ${className}`}
      />
    );
  }

  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-accent font-bold text-ink ${className}`}>
      {initials(name)}
    </span>
  );
}
