import { useState } from "react";
import { PixelCharacter } from "./pixel-character";

export function Avatar({ src, name, username, size = 40, large = false }: {
  src?: string | null;
  name?: string | null;
  username?: string | null;
  size?: number;
  large?: boolean;
}) {
  const [broken, setBroken] = useState<string | null>(null);
  const className = `avatar${large ? " large" : ""}${size <= 30 ? " small" : ""}`;
  const label = name || username || "مستخدم";
  if (!src || broken === src) {
    return (
      <span className={`${className} avatar-pixel`} role="img" aria-label={label}>
        <PixelCharacter seed={username || name || "guest"} size={large ? 80 : size} />
      </span>
    );
  }
  return <img className={className} src={src} alt={label} loading="lazy" onError={() => setBroken(src)} />;
}
