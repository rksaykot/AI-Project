import { ImageResponse } from "next/og";

export const size = {
  width: 64,
  height: 64,
};
export const contentType = "image/png";

export default function Icon() {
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
          borderRadius: "16px",
          border: "1.5px solid rgba(255, 255, 255, 0.12)",
        }}
      >
        {/* Single clean minimalist AI spark icon - no nested rings */}
        <svg
          width="36"
          height="36"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Smooth 4-point AI Nexus Spark */}
          <path
            d="M16 2C16 9.73199 9.73199 16 2 16C9.73199 16 16 22.268 16 30C16 22.268 22.268 16 30 16C22.268 16 16 9.73199 16 2Z"
            fill="url(#sparkGrad)"
          />
          <circle cx="16" cy="16" r="3.5" fill="#ffffff" />
          <defs>
            <linearGradient
              id="sparkGrad"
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
