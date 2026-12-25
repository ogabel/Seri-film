import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";

// Pleyer vizualizatorlari (almazga sotiladi). Hammasi native driver bilan, active=false bo'lsa to'xtaydi.
export const VIZ_IDS = ["viz_rings", "viz_stars", "viz_wave"];
const PAL = ["#ff3048", "#a855f7", "#22d3ee", "#ffc233"];

// ---------- 1) Pulsar halqalar ----------
function Rings({ w, h, color, active, compact }) {
  const N = compact ? 3 : 5;
  const vals = useRef(Array.from({ length: N }, () => new Animated.Value(0))).current;
  useEffect(() => {
    if (!active) {
      vals.forEach((v) => v.setValue(0));
      return;
    }
    const loops = vals.map((v, i) => {
      const l = Animated.loop(
        Animated.sequence([
          Animated.delay(i * (compact ? 700 : 900)),
          Animated.timing(v, { toValue: 1, duration: compact ? 2800 : 4500, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
        ])
      );
      l.start();
      return l;
    });
    return () => loops.forEach((l) => l.stop());
  }, [active, vals, compact]);
  const base = Math.min(w, h) * (compact ? 0.45 : 0.5);
  return (
    <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}>
      {vals.map((v, i) => {
        const c = i % 2 ? "#a855f7" : color;
        return (
          <Animated.View
            key={i}
            style={{
              position: "absolute",
              width: base,
              height: base,
              borderRadius: base / 2,
              borderWidth: compact ? 1.5 : 3,
              borderColor: c,
              shadowColor: c,
              shadowOpacity: 0.9,
              shadowRadius: 10,
              opacity: v.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.8, 0] }),
              transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, compact ? 2.2 : 3.4] }) }],
            }}
          />
        );
      })}
    </View>
  );
}

// ---------- 2) Yulduz yomg'iri ----------
function Stars({ w, h, active, compact }) {
  const N = compact ? 9 : 26;
  const stars = useMemo(
    () =>
      Array.from({ length: N }, (_, i) => ({
        x: Math.random(),
        size: 4 + Math.random() * (compact ? 4 : 8),
        dur: 4500 + Math.random() * 5500,
        delay: Math.random() * 4000,
        c: PAL[i % PAL.length],
      })),
    [N, compact]
  );
  const vals = useRef(Array.from({ length: N }, () => new Animated.Value(0))).current;
  useEffect(() => {
    if (!active) {
      vals.forEach((v) => v.setValue(0));
      return;
    }
    const loops = vals.map((v, i) => {
      const l = Animated.loop(
        Animated.sequence([
          Animated.delay(stars[i].delay),
          Animated.timing(v, { toValue: 1, duration: stars[i].dur, easing: Easing.linear, useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
        ])
      );
      l.start();
      return l;
    });
    return () => loops.forEach((l) => l.stop());
  }, [active, vals, stars]);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {stars.map((s, i) => (
        <Animated.View
          key={i}
          style={{
            position: "absolute",
            left: s.x * Math.max(1, w - s.size),
            top: h,
            width: s.size,
            height: s.size,
            borderRadius: s.size / 2,
            backgroundColor: s.c,
            shadowColor: s.c,
            shadowOpacity: 1,
            shadowRadius: 8,
            opacity: vals[i].interpolate({ inputRange: [0, 0.1, 0.5, 0.9, 1], outputRange: [0, 1, 0.4, 1, 0] }),
            transform: [
              { translateY: vals[i].interpolate({ inputRange: [0, 1], outputRange: [0, -(h + 30)] }) },
              { scale: vals[i].interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.6, 1.3, 0.6] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}

// ---------- 3) Neon to'lqinlar ----------
function Wave({ w, h, active, compact }) {
  const M = compact ? 12 : 28;
  const vals = useRef(Array.from({ length: M }, () => new Animated.Value(0.15))).current;
  useEffect(() => {
    if (!active) {
      vals.forEach((v) => v.setValue(0.15));
      return;
    }
    const loops = vals.map((v, i) => {
      const hi = 0.45 + Math.random() * 0.55;
      const d = 450 + Math.random() * 600;
      const l = Animated.loop(
        Animated.sequence([
          Animated.timing(v, { toValue: hi, duration: d, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0.12, duration: d, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ])
      );
      setTimeout(() => l.start(), i * 40);
      return l;
    });
    return () => loops.forEach((l) => l.stop());
  }, [active, vals]);
  const gap = w / M;
  const bw = Math.max(2, gap * 0.55);
  const bh = h * (compact ? 0.8 : 0.55);
  return (
    <View style={[StyleSheet.absoluteFill, { justifyContent: "flex-end" }]} pointerEvents="none">
      {vals.map((v, i) => {
        const c = PAL[Math.floor((i / M) * 3.999) % PAL.length];
        return (
          <Animated.View
            key={i}
            style={{
              position: "absolute",
              left: i * gap + (gap - bw) / 2,
              bottom: 0,
              width: bw,
              height: bh,
              borderTopLeftRadius: bw,
              borderTopRightRadius: bw,
              backgroundColor: c,
              opacity: 0.85,
              shadowColor: c,
              shadowOpacity: 1,
              shadowRadius: 8,
              transformOrigin: "50% 100%",
              transform: [{ scaleY: v }],
            }}
          />
        );
      })}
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
      {size.w > 0 ? (id === "viz_rings" ? <Rings {...p} /> : id === "viz_stars" ? <Stars {...p} /> : <Wave {...p} />) : null}
    </View>
  );
}
