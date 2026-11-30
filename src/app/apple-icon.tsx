import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#080b16",
          borderRadius: "40px",
          border: "2px solid rgba(255, 255, 255, 0.12)",
        }}
      >
        <svg
          width="100"
          height="100"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M16 2C16 9.73199 9.73199 16 2 16C9.73199 16 16 22.268 16 30C16 22.268 22.268 16 30 16C22.268 16 16 9.73199 16 2Z"
            fill="url(#sparkGradApple)"
          />
          <circle cx="16" cy="16" r="3.5" fill="#ffffff" />
          <defs>
            <linearGradient
              id="sparkGradApple"
              x1="2"
              y1="2"
              x2="30"
              y2="30"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#818cf8" />
              <stop offset="0.5" stopColor="#38bdf8" />
              <stop offset="1" stopColor="#c084fc" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
