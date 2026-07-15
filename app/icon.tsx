import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          alignItems: "center",
          background: "linear-gradient(155deg, #164d59 0%, #031820 76%)",
          border: "1px solid rgba(201, 235, 226, .38)",
          borderRadius: "50%",
          color: "#d8eee8",
          display: "flex",
          fontFamily: "serif",
          fontSize: 23,
          height: "100%",
          justifyContent: "center",
          lineHeight: 1,
          paddingBottom: 7,
          width: "100%",
        }}
      >
        ~
      </div>
    ),
    size,
  );
}
