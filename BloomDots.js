import React, { useEffect, useMemo, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import BloomDots from "./BloomDots";
import TYPO_HTML from "./TypoHtml";

// So'z guli: 9000 ta so'z (WebGL) gul, sayyora, yurak va galaktikaga aylanadi.
// Yangi build'da WebView bor; eski build'da yo'q bo'lsa, nuqtali variant ko'rsatiladi.
let WV = null;
try {
  WV = require("react-native-webview").WebView;
} catch (e) {
  WV = null;
}

const PALS = [
  ["#ff2a55", "#ff8fb0", "#ff2bd6"],
  ["#22d3ee", "#a5f3fc", "#6d5dfc"],
  ["#ffc233", "#fff1a8", "#ff6a1a"],
  ["#a855f7", "#f0abfc", "#6366f1"],
  ["#22c55e", "#bbf7d0", "#22d3ee"],
];
function hash(s) {
  let h = 2166136261;
  const str = String(s ?? "");
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

class Guard extends React.Component {
  state = { bad: false };
  static getDerivedStateFromError() {
    return { bad: true };
  }
  componentDidCatch() {}
  render() {
    return this.state.bad ? this.props.fallback : this.props.children;
  }
}

function Web({ w, h, active, dim, seed, label }) {
  const ref = useRef(null);
  const sd = useMemo(() => hash(seed ?? "demo"), [seed]);
  const cfg = useMemo(
    () => ({ n: 9000, seed: (sd % 100000) + 1, bpm: 84 + (sd % 60), label: label ? String(label).slice(0, 26) : "", pal: seed == null ? PALS[0] : PALS[sd % PALS.length], active: !!active }),
    // eslint-disable-next-line
    []
  );
  const send = (o) => ref.current?.injectJavaScript(`window.__set&&window.__set(${JSON.stringify(o)});true;`);
  useEffect(() => {
    send({ seed: (sd % 100000) + 1, bpm: 84 + (sd % 60), label: label ? String(label).slice(0, 26) : "", pal: seed == null ? PALS[0] : PALS[sd % PALS.length] });
    // eslint-disable-next-line
  }, [sd, label]);
  useEffect(() => {
    send({ active: !!active });
    // eslint-disable-next-line
  }, [active]);
  const pal = seed == null ? PALS[0] : PALS[sd % PALS.length];
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "#04020a" }]} />
      <View style={{ position: "absolute", left: -w * 0.1, top: h * 0.44 - w * 0.6, width: w * 1.2, height: w * 1.2, borderRadius: w, backgroundColor: pal[0], opacity: 0.07 }} />
      {dim ? <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "#02010a", opacity: dim }]} /> : null}
      <WV
        ref={ref}
        source={{ html: TYPO_HTML }}
        originWhitelist={["*"]}
        javaScriptEnabled
        scrollEnabled={false}
        overScrollMode="never"
        androidLayerType="hardware"
        injectedJavaScriptBeforeContentLoaded={`window.__cfg=${JSON.stringify(cfg)};true;`}
        style={{ flex: 1, backgroundColor: "transparent" }}
        containerStyle={{ backgroundColor: "transparent" }}
        pointerEvents="none"
      />
    </View>
  );
}

export default function Bloom(props) {
  const fb = <BloomDots {...props} />;
  if (!WV || props.compact || !props.w) return fb;
  return (
    <Guard fallback={fb}>
      <Web {...props} />
    </Guard>
  );
}
