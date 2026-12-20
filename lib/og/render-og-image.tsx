import { ImageResponse } from "next/og";

type OgImageOptions = {
  eyebrow: string;
  title: string;
  description: string;
  accent?: string;
  secondary?: string;
  metrics: { label: string; value: string; note?: string }[];
  artwork?: { font?: ArrayBuffer; logo?: string; wide: boolean; image?: string };
};

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function excerpt(text: string, length: number) {
  if (text.length <= length) return text;
  return text.slice(0, length - 3).replace(/\s+\S*$/, "") + "...";
}

export function renderRockstarOgImage({
  eyebrow, title, description, accent = "#ffb600", secondary = "#ff598b", metrics, artwork
}: OgImageOptions) {
  const hasArt = !!artwork?.image;
  const font = artwork?.font;
  const heading = {
    fontFamily: font ? "Anton" : "sans-serif",
    textTransform: "uppercase" as const,
    fontWeight: font ? 400 : 700,
    lineHeight: 1.08,
    letterSpacing: font ? 1 : -1
  };
  const titleSize = font
    ? title.length > 42 ? 56 : title.length > 25 ? 76 : 90
    : title.length > 34 ? 56 : 68;
  return new ImageResponse(
    <div style={{
      width: "100%", height: "100%", display: "flex", flexDirection: "column",
      overflow: "hidden", position: "relative", background: "#0d0d10", color: "white"
    }}>
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0, height: 468, display: "flex",
        background: `linear-gradient(108deg, #0d0d10, ${secondary}40)`
      }}>
        {artwork?.image && (artwork.wide ? (
          <img alt="" src={artwork.image} width={820} height={468} style={{ position: "absolute", right: -100, top: 0, objectFit: "cover" }} />
        ) : (
          <img alt="" src={artwork.image} width={292} height={365} style={{
            position: "absolute", right: 72, top: 52, borderRadius: 12, objectFit: "cover"
          }} />
        ))}
        {artwork?.wide && (
          <div style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 468, display: "flex", background: "linear-gradient(90deg, #0d0d10 40%, #0d0d10cc 52%, #0d0d1000 76%)" }} />
        )}
      </div>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: 468, padding: "44px 64px 46px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {artwork?.logo
            ? <img alt="" src={artwork.logo} width={54} height={50} />
            : <div style={{ display: "flex", width: 9, height: 34, background: "#ffb600" }} />}
          <div style={{ ...heading, fontSize: font ? 27 : 30, letterSpacing: 1 }}>Rockstar Sales Universe</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: hasArt ? 684 : 998 }}>
          <div style={{ fontSize: 19, letterSpacing: 2, textTransform: "uppercase", color: accent }}>{eyebrow}</div>
          <div style={{ ...heading, marginTop: 17, fontSize: titleSize, width: /^Grand Theft Auto [IVX]+$/.test(title) ? 610 : "100%" }}>{title}</div>
          <div style={{
            marginTop: 18, width: hasArt ? 640 : 960, fontSize: font ? 20 : 24, lineHeight: 1.4, letterSpacing: .3, color: "#dbdbe0"
          }}>{excerpt(description, title.length > 42 ? 65 : 120)}</div>
        </div>
      </div>

      <div style={{ display: "flex", margin: "0 64px", paddingTop: 28, borderTop: "1px solid #ffffff45" }}>
        {metrics.slice(0, 4).map(({ label, value, note }, i) => (
          <div key={label + i} style={{ flex: 1, display: "flex", flexDirection: "column", paddingRight: 12 }}>
            <div style={{ fontSize: 17, letterSpacing: .5, color: "#d6d6dc" }}>{label}</div>
            <div style={{ ...heading, marginTop: 7, fontSize: 39, color: i === 0 ? accent : "#ffffff" }}>{value}</div>
            {note && <div style={{ marginTop: 9, color: "#bdbdc4", fontSize: 15, letterSpacing: .6 }}>{note}</div>}
          </div>
        ))}
      </div>
    </div>,
    font ? { ...size, fonts: [{ name: "Anton", data: font, weight: 400 }] } : size
  );
}
