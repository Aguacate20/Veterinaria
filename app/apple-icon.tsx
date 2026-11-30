import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Icono para "Añadir a pantalla de inicio" en iOS/Android. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#1f6c50" }}>
        <svg viewBox="0 0 24 24" width="120" height="120" fill="#fbf8f3">
          <circle cx="6" cy="9.5" r="2.3" />
          <circle cx="10" cy="5.3" r="2.3" />
          <circle cx="14.5" cy="5.3" r="2.3" />
          <circle cx="18.5" cy="9.5" r="2.3" />
          <path d="M12.2 10.5c-3.2 0-6.5 3.3-6.5 6.2 0 1.7 1.2 2.8 2.9 2.8 1.3 0 2.1-.6 3.6-.6s2.3.6 3.6.6c1.7 0 2.9-1.1 2.9-2.8 0-2.9-3.3-6.2-6.5-6.2z" />
        </svg>
      </div>
    ),
    size,
  );
}
