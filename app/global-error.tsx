"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          background: "linear-gradient(to bottom, #030b22, #02040a)",
          color: "#ffffff",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div
          style={{
            maxWidth: "460px",
            width: "100%",
            textAlign: "center",
            padding: "32px",
            borderRadius: "20px",
            border: "1px solid rgba(255, 255, 255, 0.12)",
            backgroundColor: "rgba(11, 19, 43, 0.85)",
          }}
        >
          <h1 style={{ margin: "0 0 12px", fontSize: "24px" }}>
            IEEE SVU SB encountered an error
          </h1>
          <p
            style={{
              margin: "0 0 24px",
              fontSize: "14px",
              lineHeight: 1.6,
              color: "rgba(255, 255, 255, 0.72)",
            }}
          >
            An unexpected error interrupted this page. Please reload to continue.
          </p>
          {error.digest && (
            <p
              style={{
                margin: "0 0 20px",
                fontSize: "12px",
                color: "rgba(255, 255, 255, 0.5)",
              }}
            >
              Reference ID: {error.digest}
            </p>
          )}
          <button
            type="button"
            onClick={reset}
            style={{
              cursor: "pointer",
              border: 0,
              borderRadius: "9999px",
              padding: "10px 24px",
              fontSize: "14px",
              fontWeight: 600,
              color: "#ffffff",
              background: "linear-gradient(to right, #1c4ed8, #012dc5)",
            }}
          >
            Reload Page
          </button>
        </div>
      </body>
    </html>
  );
}

