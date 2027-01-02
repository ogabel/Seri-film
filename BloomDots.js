import React, { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { SHAPES } from "./TypoShapes";

// So'z guli: turli tillardagi so'zlar markazga tortilib, nuqta bulutidan gul / yurak / galaktika / sharga aylanadi.
// Shakl almashishi va urishlar qo'shiq tempiga (BPM) mos.
const PALS = [
  ["#ff2a55", "#ff8fb0", "#ff2bd6"],
  ["#22d3ee", "#a5f3fc", "#6d5dfc"],
  ["#ffc233", "#fff1a8", "#ff6a1a"],
  ["#a855f7", "#f0abfc", "#6366f1"],
  ["#22c55e", "#bbf7d0", "#22d3ee"],
];
const WORDS = ["until we meet again", "до новой встречи", "다시 만날 때까지", "また会う日まで", "hasta que nos volvamos a ver", "à bientôt", "bis bald", "حتى نلتقي مجددا", "tekrar görüşene kadar", "ko'rishguncha", "直到再见", "até nos vermos de novo", "fino a presto", "फिर मिलेंगे", "Seri Music"];

function hash(s) {
  let h = 2166136261;
  const str = String(s ?? "");
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}
const rnd = (a, b) => a + Math.random() * (b - a);

// Urish (takt: kuchli, yengil, o'rta, yengil)
function useBeat(active, ms) {
  const beat = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) {
      beat.setValue(0);
      return;
    }
    const hit = (amp) => [
      Animated.timing(beat, { toValue: amp, duration: 70, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(beat, { toValue: 0, duration: ms - 70, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ];
    const l = Animated.loop(Animated.sequence([...hit(1), ...hit(0.4), ...hit(0.75), ...hit(0.4)]));
    l.start();
    return () => l.stop();
  }, [active, ms, beat]);
  return beat;
}

// Morf: m = 0..4 (4 shakl). Har shaklda ushlab turadi, so'ng zarralar yangi shaklga oqib o'tadi.
const IN = (j) => [0, 0.62 + j, 0.92 + j, 1, 1.62 + j, 1.92 + j, 2, 2.62 + j, 2.92 + j, 3, 3.62 + j, 3.92 + j, 4];
const SEQ = [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 0, 0];
function Dot({ m, pts, cx, cy, S, s, c, op, j }) {
  const inp = IN(j);
  return (
    <Animated.View
      style={{
        position: "absolute", left: -s / 2, top: -s / 2, width: s, height: s, borderRadius: s, backgroundColor: c, opacity: op,
        transform: [
          { translateX: m.interpolate({ inputRange: inp, outputRange: SEQ.map((k) => cx + pts[k].x * S) }) },
          { translateY: m.interpolate({ inputRange: inp, outputRange: SEQ.map((k) => cy + pts[k].y * S) }) },
        ],
      }}
    />
  );
}

function Word({ m, text, w, h, cx, cy, color, sway }) {
  const P = useMemo(() => {
    const a = Math.random() * Math.PI * 2;
    const rr = rnd(0.3, 0.98);
    return { sx: w / 2 + Math.cos(a) * rr * w * 0.5, sy: cy + Math.sin(a) * rr * h * 0.4, fs: Math.round(rnd(11, 21)), sw: rnd(8, 22), tx: cx + rnd(-30, 30), ty: cy + rnd(-30, 30) };
  }, [w, h, cx, cy]);
  const inp = [0, 0.5, 0.8, 0.85, 1, 1.5, 1.8, 1.85, 2, 2.5, 2.8, 2.85, 3, 3.5, 3.8, 3.85, 4];
  const rep = (a, b, c, d, e) => [a, b, c, d, e, b, c, d, e, b, c, d, e, b, c, d, e];
  return (
    <Animated.View
      style={{
        position: "absolute", left: 0, top: 0,
        opacity: m.interpolate({ inputRange: inp, outputRange: rep(0.8, 0.8, 0, 0, 0.8) }),
        transform: [
          { translateX: m.interpolate({ inputRange: inp, outputRange: rep(P.sx, P.sx, P.tx, P.sx, P.sx) }) },
          { translateY: m.interpolate({ inputRange: inp, outputRange: rep(P.sy, P.sy, P.ty, P.sy, P.sy) }) },
          { scale: m.interpolate({ inputRange: inp, outputRange: rep(1, 1, 0.25, 1, 1) }) },
        ],
      }}
    >
      <Animated.Text
        style={{
          color, fontSize: P.fs, fontWeight: "600", textShadowColor: color, textShadowRadius: 8, textAlign: "center", width: 200, marginLeft: -100,
          transform: [{ translateY: sway.interpolate({ inputRange: [0, 1], outputRange: [-P.sw, P.sw] }) }],
        }}
      >
        {text}
      </Animated.Text>
    </Animated.View>
  );
}

export default function BloomDots({ w, h, active, compact, dim, seed, label }) {
  const sd = useMemo(() => hash(seed ?? "demo"), [seed]);
  const pal = useMemo(() => (seed == null ? PALS[0] : PALS[sd % PALS.length]), [sd, seed]);
  const bpm = 84 + (sd % 60);
  const ms = 60000 / bpm;
  const beat = useBeat(active, ms);
  const m = useRef(new Animated.Value(0)).current;
  const sway = useRef(new Animated.Value(0)).current;
  const N = compact ? 70 : 300;
  const cx = w / 2;
  const cy = h * (compact ? 0.5 : 0.44);
  const S = compact ? Math.min(w, h) * 0.42 : Math.min(w * 0.46, h * 0.27);

  useEffect(() => {
    if (!active) return;
    const per = compact ? 2600 : 16 * ms; // har shakl 16 urish
    const a = Animated.loop(Animated.timing(m, { toValue: 4, duration: per * 4, easing: Easing.linear, useNativeDriver: true }));
    const b = Animated.loop(Animated.sequence([
      Animated.timing(sway, { toValue: 1, duration: 4200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(sway, { toValue: 0, duration: 4200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    a.start();
    b.start();
    return () => {
      a.stop();
      b.stop();
    };
  }, [active, compact, ms, m, sway]);

  const parts = useMemo(() => {
    const sets = SHAPES.map((f, i) => f(N, sd + i * 131));
    return Array.from({ length: N }, (_, i) => {
      const col = Math.random();
      const dd = sets[0][i].d;
      return {
        pts: sets.map((s) => s[i]),
        s: rnd(1.4, 3.3) + (col > 0.93 ? 1.4 : 0),
        c: col < 0.55 ? pal[0] : col < 0.85 ? pal[1] : pal[2],
        op: 0.45 + 0.55 * dd,
        j: rnd(0, 0.07),
      };
    });
  }, [N, sd, pal]);
  const words = useMemo(() => {
    const list = label ? [String(label).slice(0, 28), ...WORDS] : WORDS;
    return list.slice(0, compact ? 4 : 14);
  }, [label, compact]);

  const sc = beat.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] });
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "#04020a" }]} />
      <View style={{ position: "absolute", left: cx - w * 0.6, top: cy - w * 0.6, width: w * 1.2, height: w * 1.2, borderRadius: w, backgroundColor: pal[0], opacity: 0.08 }} />
      {dim ? <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "#02010a", opacity: dim }]} /> : null}
      {[0, 1].map((i) => (
        <Animated.View
          key={i}
          style={{
            position: "absolute", left: cx - S * 0.9, top: cy - S * 0.9, width: S * 1.8, height: S * 1.8, borderRadius: S, borderWidth: 1.5 + i, borderColor: pal[i ? 2 : 0],
            opacity: beat.interpolate({ inputRange: [0, 1], outputRange: [0, 0.4 - i * 0.15] }),
            transform: [{ scale: beat.interpolate({ inputRange: [0, 1], outputRange: [1.7 + i * 0.4, 0.8] }) }],
          }}
        />
      ))}
      {words.map((t, i) => (
        <Word key={i} m={m} text={t} w={w} h={h} cx={cx} cy={cy} color={i % 3 === 0 ? pal[1] : i % 3 === 1 ? pal[0] : pal[2]} sway={sway} />
      ))}
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scale: sc }] }]}>
        {parts.map((p, i) => (
          <Dot key={i} m={m} pts={p.pts} cx={cx} cy={cy} S={S} s={p.s} c={p.c} op={p.op} j={p.j} />
        ))}
      </Animated.View>
    </View>
  );
}
