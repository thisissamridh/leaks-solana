import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon: the Leaks drop on the app canvas. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#08090a" }}>
        <svg width="132" height="132" viewBox="0 0 22 22">
          <circle cx="11" cy="11" r="10.5" fill="#e6e6e6" />
          <path d="M11 5.2c2.4 3.2 3.7 5.2 3.7 6.9a3.7 3.7 0 1 1-7.4 0c0-1.7 1.3-3.7 3.7-6.9Z" fill="#08090a" />
        </svg>
      </div>
    ),
    size,
  );
}
