import { ImageResponse } from "next/og";

export const alt =
  "LaughLoop compares one premise across two audiences and finds different winning joke mechanisms with Gemma.";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const cardStyle = {
  width: "516px",
  height: "216px",
  display: "flex",
  flexDirection: "column" as const,
  borderRadius: "24px",
  background: "#fffdf8",
  padding: "28px 24px 22px",
  boxShadow: "0 18px 40px rgba(5, 23, 16, 0.3)",
};

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          position: "relative",
          overflow: "hidden",
          background:
            "linear-gradient(135deg, #0d3327 0%, #124332 58%, #1d6548 100%)",
          color: "#fffdf8",
          padding: "38px 64px 26px",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            width: "500px",
            height: "500px",
            right: "-130px",
            top: "-250px",
            borderRadius: "250px",
            background: "rgba(216, 238, 120, 0.24)",
          }}
        />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              fontSize: "27px",
              fontWeight: 800,
              letterSpacing: "-1px",
            }}
          >
            LaughLoop
            <span
              style={{
                width: "14px",
                height: "14px",
                marginLeft: "8px",
                borderRadius: "7px",
                background: "#d8ee78",
              }}
            />
          </div>
          <div
            style={{
              display: "flex",
              border: "1px solid rgba(255,255,255,.28)",
              borderRadius: "22px",
              padding: "12px 20px",
              color: "#eef8ce",
              fontSize: "13px",
              fontWeight: 700,
              letterSpacing: ".6px",
            }}
          >
            GEMMA 4 · 26B
          </div>
        </div>

        <div
          style={{
            display: "flex",
            marginTop: "44px",
            color: "#d8ee78",
            fontSize: "14px",
            fontWeight: 800,
            letterSpacing: "2px",
          }}
        >
          ONE PREMISE · TWO ROOMS
        </div>
        <div
          style={{
            display: "flex",
            marginTop: "8px",
            fontFamily: "Georgia, serif",
            fontSize: "58px",
            letterSpacing: "-2.7px",
          }}
        >
          Write for the room.
        </div>
        <div
          style={{
            display: "flex",
            marginTop: "2px",
            color: "#d5e0d6",
            fontSize: "21px",
          }}
        >
          Different audiences reward different comedic turns.
        </div>

        <div
          style={{
            display: "flex",
            gap: "40px",
            marginTop: "26px",
            color: "#17201b",
          }}
        >
          <div style={cardStyle}>
            <div
              style={{
                display: "flex",
                color: "#1d6548",
                fontSize: "13px",
                fontWeight: 800,
                letterSpacing: "1.1px",
              }}
            >
              NYC TECH MEETUP
            </div>
            <div
              style={{
                display: "flex",
                marginTop: "20px",
                fontFamily: "Georgia, serif",
                fontSize: "23px",
                lineHeight: 1.25,
              }}
            >
              “Zero revenue, twelve charts—and I’m the one who lacks vision.”
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                marginTop: "auto",
                color: "#124332",
                fontSize: "12px",
                fontWeight: 800,
              }}
            >
              <span
                style={{
                  display: "flex",
                  borderRadius: "15px",
                  background: "#dff3e8",
                  padding: "8px 13px",
                }}
              >
                ANALOGY · LOW RISK
              </span>
              <span style={{ display: "flex", marginLeft: "14px", color: "#657069" }}>
                Strong estimated fit
              </span>
            </div>
          </div>

          <div style={cardStyle}>
            <div
              style={{
                display: "flex",
                color: "#5e7019",
                fontSize: "13px",
                fontWeight: 800,
                letterSpacing: "1.1px",
              }}
            >
              FAMILY DINNER
            </div>
            <div
              style={{
                display: "flex",
                marginTop: "20px",
                fontFamily: "Georgia, serif",
                fontSize: "23px",
                lineHeight: 1.25,
              }}
            >
              “It doesn’t recalculate; it tells the road to apologize.”
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                marginTop: "auto",
                color: "#526311",
                fontSize: "12px",
                fontWeight: 800,
              }}
            >
              <span
                style={{
                  display: "flex",
                  borderRadius: "15px",
                  background: "#f0f5ce",
                  padding: "8px 13px",
                }}
              >
                MISDIRECTION · LOW RISK
              </span>
              <span style={{ display: "flex", marginLeft: "14px", color: "#657069" }}>
                Strong estimated fit
              </span>
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: "auto",
            color: "#b8cdbd",
            fontSize: "13px",
            fontWeight: 700,
          }}
        >
          <span>Distinct directions · blinded audience panel · human-led punch-up</span>
          <span style={{ color: "#eef8ce" }}>HUMOR UNDERSTANDING</span>
        </div>
      </div>
    ),
    size,
  );
}
