import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";

// Pleyer vizualizatorlari (almazga sotiladi). Hammasi native driver bilan, active=false bo'lsa to'xtaydi.
export const VIZ_IDS = ["viz_rings", "viz_stars", "viz_wave", "viz_galaxy"];
const PAL = ["#ff3048", "#a855f7", "#22d3ee", "#ffc233", "#22c55e"];
const rnd = (a, b) => a + Math.random() * (b - a);

// Umumiy "urish" (beat): har ~0.5 soniyada 1 dan 0 gacha so'nadi
function useBeat(active, period = 520) {
  const beat = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) {
      beat.setValue(0);
      return;
    }
    const l = Animated.loop(
      Animated.sequence([
        Animated.timing(beat, { toValue: 1, duration: 70, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(beat, { toValue: 0, duration: period - 70, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ])
    );
    l.start();
    return () => l.stop();
  }, [active, beat, period]);
  return beat;
}

function useSpin(active, ms) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    const l = Animated.loop(Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true }));
    l.start();
    return () => l.stop();
  }, [active, v, ms]);
  return v.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
}

const glow = (c, r = 14) => ({ shadowColor: c, shadowOpacity: 1, shadowRadius: r, elevation: 0 });

// ---------- 1) Pulsar yadro: urayotgan shar + halqalar + aylanuvchi yo'ldoshlar ----------
function Rings({ w, h, color, active, compact }) {
  const N = compact ? 3 : 4;
  const vals = useRef(Array.from({ length: N }, () => new Animated.Value(0))).current;
  const beat = useBeat(active);
  const spinA = useSpin(active, 9000);
  const spinB = useSpin(active, 15000);
  useEffect(() => {
    if (!active) {
      vals.forEach((v) => v.setValue(0));
      return;
    }
    const loops = vals.map((v, i) => {
      const l = Animated.loop(
        Animated.sequence([
          Animated.delay(i * 1100),
          Animated.timing(v, { toValue: 1, duration: 4400, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
        ])
      );
      l.start();
      return l;
    });
    return () => loops.forEach((l) => l.stop());
  }, [active, vals]);
  const base = Math.min(w, h) * (compact ? 0.4 : 0.34);
  const orb = (size, c, op) => ({
    position: "absolute", width: size, height: size, borderRadius: size / 2, backgroundColor: c, opacity: op, ...glow(c, 22),
  });
  const sat = (r, c, n, size) =>
    Array.from({ length: n }, (_, k) => {
      const a = (k / n) * Math.PI * 2;
      return <View key={k} style={{ position: "absolute", width: size, height: size, borderRadius: size / 2, backgroundColor: c, left: w / 2 + Math.cos(a) * r - size / 2, top: h / 2 + Math.sin(a) * r - size / 2, ...glow(c, 8) }} />;
    });
  return (
    <View style={StyleSheet.absoluteFill}>
      {vals.map((v, i) => {
        const c = PAL[(i + 1) % 4];
        return (
          <Animated.View
            key={i}
            style={{
              position: "absolute", left: w / 2 - base / 2, top: h / 2 - base / 2, width: base, height: base, borderRadius: base / 2,
              borderWidth: compact ? 2 : 4, borderColor: i % 2 ? c : color, ...glow(c, 12),
              opacity: v.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.85, 0] }),
              transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, compact ? 2.4 : 3.8] }) }],
            }}
          />
        );
      })}
      <Animated.View style={{ position: "absolute", left: w / 2 - base / 2, top: h / 2 - base / 2, width: base, height: base, alignItems: "center", justifyContent: "center", transform: [{ scale: beat.interpolate({ inputRange: [0, 1], outputRange: [1, 1.22] }) }] }}>
        <View style={orb(base, color, 0.28)} />
        <View style={orb(base * 0.68, "#a855f7", 0.5)} />
        <View style={orb(base * 0.34, "#ffffff", 0.9)} />
      </Animated.View>
      {!compact ? (
        <>
          <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: spinA }] }]}>{sat(base * 0.95, "#22d3ee", 3, 9)}</Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: spinB }] }]}>{sat(base * 1.45, "#ffc233", 5, 7)}</Animated.View>
        </>
      ) : null}
    </View>
  );
}

// ---------- 2) Galaktika: markazdan uchib chiqayotgan yulduzlar, tumanlik, uchar yulduz ----------
function Stars({ w, h, active, compact }) {
  const N = compact ? 14 : 44;
  const stars = useMemo(
    () => Array.from({ length: N }, (_, i) => ({ a: rnd(0, Math.PI * 2), size: rnd(2, compact ? 5 : 8), dur: rnd(2600, 6200), delay: rnd(0, 4000), c: PAL[i % PAL.length] })),
    [N, compact]
  );
  const vals = useRef(Array.from({ length: N }, () => new Animated.Value(0))).current;
  const beat = useBeat(active, 600);
  const spin = useSpin(active, 40000);
  const shoot = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) {
      vals.forEach((v) => v.setValue(0));
      return;
    }
    const loops = vals.map((v, i) => {
      const l = Animated.loop(
        Animated.sequence([
          Animated.delay(stars[i].delay),
          Animated.timing(v, { toValue: 1, duration: stars[i].dur, easing: Easing.in(Easing.quad), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
        ])
      );
      l.start();
      return l;
    });
    const sh = Animated.loop(
      Animated.sequence([
        Animated.delay(2500),
        Animated.timing(shoot, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(shoot, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    sh.start();
    return () => {
      loops.forEach((l) => l.stop());
      sh.stop();
    };
  }, [active, vals, stars, shoot]);
  const R = Math.max(w, h) * 0.62;
  const neb = Math.min(w, h) * 0.9;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: spin }] }]}>
        <Animated.View style={{ position: "absolute", left: w / 2 - neb * 0.9, top: h / 2 - neb * 0.6, width: neb, height: neb, borderRadius: neb / 2, backgroundColor: "#a855f7", opacity: beat.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0.2] }) }} />
        <Animated.View style={{ position: "absolute", left: w / 2 - neb * 0.1, top: h / 2 - neb * 0.3, width: neb * 0.8, height: neb * 0.8, borderRadius: neb * 0.4, backgroundColor: "#22d3ee", opacity: beat.interpolate({ inputRange: [0, 1], outputRange: [0.07, 0.16] }) }} />
        <View style={{ position: "absolute", left: w / 2 - neb * 0.35, top: h / 2 - neb * 0.2, width: neb * 0.6, height: neb * 0.6, borderRadius: neb * 0.3, backgroundColor: "#ff3048", opacity: 0.08 }} />
      </Animated.View>
      {stars.map((s, i) => (
        <Animated.View
          key={i}
          style={{
            position: "absolute", left: w / 2 - s.size / 2, top: h / 2 - s.size / 2, width: s.size, height: s.size, borderRadius: s.size / 2, backgroundColor: s.c, ...glow(s.c, 8),
            opacity: vals[i].interpolate({ inputRange: [0, 0.12, 0.8, 1], outputRange: [0, 1, 0.9, 0] }),
            transform: [
              { translateX: vals[i].interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(s.a) * R] }) },
              { translateY: vals[i].interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(s.a) * R] }) },
              { scale: vals[i].interpolate({ inputRange: [0, 1], outputRange: [0.2, 2] }) },
            ],
          }}
        >
          <View style={{ position: "absolute", left: -s.size, top: -s.size, width: s.size * 3, height: s.size * 3, borderRadius: s.size * 1.5, backgroundColor: s.c, opacity: 0.25 }} />
        </Animated.View>
      ))}
      {!compact ? (
        <Animated.View
          style={{
            position: "absolute", left: w * 0.1, top: h * 0.12, width: 90, height: 2, borderRadius: 1, backgroundColor: "#fff", ...glow("#22d3ee", 10),
            opacity: shoot.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
            transform: [{ rotate: "28deg" }, { translateX: shoot.interpolate({ inputRange: [0, 1], outputRange: [0, w * 0.8] }) }],
          }}
        />
      ) : null}
    </View>
  );
}

// ---------- 3) Neon ekvalayzer: markazdan simmetrik, yuguruvchi to'lqin, cho'qqi nuqtalari ----------
function Wave({ w, h, active, compact }) {
  const M = compact ? 14 : 30;
  const vals = useRef(Array.from({ length: M }, () => new Animated.Value(0.12))).current;
  const beat = useBeat(active);
  useEffect(() => {
    if (!active) {
      vals.forEach((v) => v.setValue(0.12));
      return;
    }
    const loops = vals.map((v, i) => {
      const hi = 0.35 + Math.abs(Math.sin(i * 0.5)) * 0.45 + Math.random() * 0.2;
      const d = 380 + Math.random() * 420;
      const l = Animated.loop(
        Animated.sequence([
          Animated.timing(v, { toValue: Math.min(1, hi), duration: d, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0.1 + Math.random() * 0.1, duration: d, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ])
      );
      const t = setTimeout(() => l.start(), i * 55);
      return { l, t };
    });
    return () => loops.forEach(({ l, t }) => {
      clearTimeout(t);
      l.stop();
    });
  }, [active, vals]);
  const gap = w / M;
  const bw = Math.max(3, gap * 0.56);
  const bh = h * (compact ? 0.9 : 0.5);
  const top = compact ? (h - bh) / 2 : h * 0.3;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={{ position: "absolute", left: 0, right: 0, top: top + bh / 2 - 1, height: 2, backgroundColor: "#fff", ...glow("#22d3ee", 12), opacity: beat.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.9] }) }} />
      {vals.map((v, i) => {
        const k = (i / (M - 1)) * (PAL.length - 1);
        const c = PAL[Math.round(k)];
        return (
          <React.Fragment key={i}>
          <Animated.View
            style={{ position: "absolute", left: i * gap + (gap - bw * 2.4) / 2, top, width: bw * 2.4, height: bh, borderRadius: bw, backgroundColor: c, opacity: 0.2, transform: [{ scaleY: v }] }}
          />
          <Animated.View
            style={{
              position: "absolute", left: i * gap + (gap - bw) / 2, top, width: bw, height: bh, borderRadius: bw / 2, backgroundColor: c, ...glow(c, 10),
              opacity: beat.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1] }),
              transform: [{ scaleY: v }],
            }}
          />
          </React.Fragment>
        );
      })}
    </View>
  );
}

// ---------- 4) Yulduzli osmon: miltillovchi yulduzlar, Somon yo'li, meteor yomg'iri ----------
function Galaxy({ w, h, active, compact }) {
  const N = compact ? 22 : 80;
  const K = compact ? 2 : 7;
  const dots = useMemo(() => Array.from({ length: N }, (_, i) => ({ x: Math.random(), y: Math.random(), s: rnd(1.4, compact ? 2.6 : 3.8), d: rnd(1100, 3600), c: i % 9 === 0 ? "#ffd28a" : i % 7 === 0 ? "#9ad8ff" : "#ffffff" })), [N, compact]);
  const tw = useRef(Array.from({ length: N }, () => new Animated.Value(0.2))).current;
  const mets = useMemo(() => Array.from({ length: K }, () => ({ x: rnd(0.25, 1.1), y: rnd(-0.05, 0.4), len: rnd(90, 160), dur: rnd(1000, 1700), gap: rnd(900, 5200) })), [K]);
  const mv = useRef(Array.from({ length: K }, () => new Animated.Value(0))).current;
  const drift = useSpin(active, 90000);
  useEffect(() => {
    if (!active) {
      tw.forEach((v) => v.setValue(0.5));
      return;
    }
    const loops = tw.map((v, i) => {
      const l = Animated.loop(
        Animated.sequence([
          Animated.timing(v, { toValue: 1, duration: dots[i].d, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0.15, duration: dots[i].d, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ])
      );
      const t = setTimeout(() => l.start(), rnd(0, 1500));
      return { l, t };
    });
    const ml = mv.map((v, i) => {
      const l = Animated.loop(
        Animated.sequence([
          Animated.delay(mets[i].gap),
          Animated.timing(v, { toValue: 1, duration: mets[i].dur, easing: Easing.in(Easing.quad), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
        ])
      );
      l.start();
      return l;
    });
    return () => {
      loops.forEach(({ l, t }) => {
        clearTimeout(t);
        l.stop();
      });
      ml.forEach((l) => l.stop());
    };
  }, [active, tw, dots, mv, mets]);
  const band = (top, c, op, hh) => ({ position: "absolute", left: -w * 0.3, width: w * 1.6, top, height: hh, backgroundColor: c, opacity: op, borderRadius: hh / 2 });
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "#02030c" }]} />
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: "-24deg" }, { scale: 1.5 }] }]}>
        <View style={band(h * 0.18, "#5b3cc4", 0.1, h * 0.34)} />
        <View style={band(h * 0.28, "#22d3ee", 0.07, h * 0.18)} />
        <View style={band(h * 0.36, "#ff3048", 0.05, h * 0.1)} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: drift }, { scale: 1.45 }] }]}>
        {dots.map((s, i) => (
          <Animated.View key={i} style={{ position: "absolute", left: s.x * w, top: s.y * h, width: s.s, height: s.s, borderRadius: s.s / 2, backgroundColor: s.c, opacity: tw[i] }} />
        ))}
      </Animated.View>
      {mets.map((m, i) => (
        <Animated.View
          key={i}
          style={{
            position: "absolute", left: m.x * w, top: m.y * h,
            opacity: mv[i].interpolate({ inputRange: [0, 0.1, 0.8, 1], outputRange: [0, 1, 0.8, 0] }),
            transform: [
              { translateX: mv[i].interpolate({ inputRange: [0, 1], outputRange: [0, -w * 0.85] }) },
              { translateY: mv[i].interpolate({ inputRange: [0, 1], outputRange: [0, w * 0.6] }) },
            ],
          }}
        >
          <View style={{ transform: [{ rotate: "-35deg" }], flexDirection: "row", alignItems: "center" }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "#fff", ...glow("#9ad8ff", 10) }} />
            <View style={{ width: m.len, height: 2, backgroundColor: "#9ad8ff", opacity: 0.55, borderRadius: 1, marginLeft: -2 }} />
            <View style={{ width: m.len * 0.6, height: 1, backgroundColor: "#ffffff", opacity: 0.2, marginLeft: -m.len * 0.3 }} />
          </View>
        </Animated.View>
      ))}
    </View>
  );
}

export function Viz({ id, color = "#ff3048", active = true, compact = false, style }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  if (!VIZ_IDS.includes(id)) return null;
  const p = { w: size.w, h: size.h, color, active, compact };
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, style]}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {size.w > 0 ? (id === "viz_rings" ? <Rings {...p} /> : id === "viz_stars" ? <Stars {...p} /> : id === "viz_galaxy" ? <Galaxy {...p} /> : <Wave {...p} />) : null}
    </View>
  );
}
