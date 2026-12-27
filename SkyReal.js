import React, { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";

const rnd = (a, b) => a + Math.random() * (b - a);
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
export function lerpC(stops, t) {
  const n = stops.length - 1;
  const k = Math.min(n - 1, Math.max(0, Math.floor(t * n)));
  const f = t * n - k;
  const a = hex(stops[k]);
  const b = hex(stops[k + 1]);
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)},${Math.round(a[1] + (b[1] - a[1]) * f)},${Math.round(a[2] + (b[2] - a[2]) * f)})`;
}

// Silliq (gradient) osmon: tepasi deyarli qora, ufqqa yaqinlashgan sari binafsha-ko'k
export function SkyGradient({ h }) {
  const N = 22;
  return (
    <View style={StyleSheet.absoluteFill}>
      {Array.from({ length: N }, (_, i) => (
        <View key={i} style={{ position: "absolute", left: 0, right: 0, top: (i * h) / N, height: h / N + 1, backgroundColor: lerpC(["#010208", "#050722", "#0e0c3a", "#2a1a63"], i / (N - 1)), opacity: 0.8 }} />
      ))}
    </View>
  );
}

// Ufq yorug'ligi (nafas oladi)
export function HorizonGlow({ h, active }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    const l = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: 5000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 5000, easing: Easing.inOut(Easing.sin), useNativeDriver: true })]));
    l.start();
    return () => l.stop();
  }, [active, v]);
  const N = 9;
  const H = h * 0.34;
  return (
    <Animated.View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: H, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1] }) }}>
      {Array.from({ length: N }, (_, i) => (
        <View key={i} style={{ position: "absolute", left: 0, right: 0, top: (i * H) / N, height: H / N + 1, backgroundColor: i > 5 ? "#ff7ab8" : "#7a5cff", opacity: 0.02 + (i / N) * (i / N) * 0.2 }} />
      ))}
    </Animated.View>
  );
}

// Shimoliy yog'du pardalari: tik nurlar to'lqinsimon harakatlanadi
function Ray({ x, wd, top, H, color, i, active }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    const l = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 3200 + (i % 5) * 400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 3200 + (i % 4) * 500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    const t = setTimeout(() => l.start(), i * 170);
    return () => {
      clearTimeout(t);
      l.stop();
    };
  }, [active, v, i]);
  const seg = (k, op) => <View style={{ height: H / 4, backgroundColor: color, opacity: op }} />;
  return (
    <Animated.View
      style={{
        position: "absolute", left: x, top, width: wd, height: H,
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.85] }),
        transformOrigin: "50% 0%",
        transform: [{ scaleY: v.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1.15] }) }],
      }}
    >
      {seg(0, 0.05)}
      {seg(1, 0.2)}
      {seg(2, 0.14)}
      {seg(3, 0.04)}
    </Animated.View>
  );
}
export function Curtains({ w, h, active }) {
  const M = 28;
  const H = h * 0.42;
  const sway = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    const l = Animated.loop(Animated.sequence([Animated.timing(sway, { toValue: 1, duration: 9000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(sway, { toValue: 0, duration: 9000, easing: Easing.inOut(Easing.sin), useNativeDriver: true })]));
    l.start();
    return () => l.stop();
  }, [active, sway]);
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transform: [{ translateX: sway.interpolate({ inputRange: [0, 1], outputRange: [-w * 0.05, w * 0.05] }) }, { rotate: sway.interpolate({ inputRange: [0, 1], outputRange: ["-2.5deg", "2.5deg"] }) }, { scale: 1.12 }] }]}>
      {Array.from({ length: M }, (_, i) => (
        <Ray key={i} i={i} x={(i * w) / M - 6} wd={(w / M) * 1.7} top={h * 0.1 + Math.sin(i * 0.45) * h * 0.04} H={H} color={lerpC(["#3dff9e", "#22d3ee", "#8b7bff", "#ff5cc8"], i / (M - 1))} active={active} />
      ))}
    </Animated.View>
  );
}

// Haqiqiy uchar yulduz: yorqin bosh, 10 bo'lakli so'nuvchi dum
export function RealMeteor({ w, h, big, active }) {
  const m = useMemo(() => ({ x: rnd(0.25, 1.15) * w, y: rnd(-0.05, 0.8) * h, len: big ? rnd(200, 300) : rnd(110, 190), dur: big ? rnd(1300, 1800) : rnd(650, 1200), gap: rnd(500, 6500), c: big ? "#ffb066" : ["#ffffff", "#bfe6ff", "#ffe9b8"][Math.floor(rnd(0, 3))] }), [w, h, big]);
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    const l = Animated.loop(Animated.sequence([Animated.delay(m.gap), Animated.timing(v, { toValue: 1, duration: m.dur, easing: Easing.linear, useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true })]));
    l.start();
    return () => l.stop();
  }, [active, v, m]);
  const S = 10;
  const hs = big ? 8 : 5;
  return (
    <Animated.View
      style={{
        position: "absolute", left: m.x, top: m.y,
        opacity: v.interpolate({ inputRange: [0, 0.08, 0.75, 1], outputRange: [0, 1, 0.9, 0] }),
        transform: [
          { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, -w * 0.55] }) },
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, w * 0.385] }) },
        ],
      }}
    >
      <View style={{ transform: [{ rotate: "-35deg" }], flexDirection: "row", alignItems: "center" }}>
        <View style={{ width: hs * 3, height: hs * 3, borderRadius: hs * 3, backgroundColor: m.c, opacity: 0.22, marginRight: -hs * 2.2 }} />
        <View style={{ width: hs, height: hs, borderRadius: hs, backgroundColor: "#fff" }} />
        {Array.from({ length: S }, (_, i) => (
          <View key={i} style={{ width: m.len / S, height: Math.max(1, (big ? 4 : 2.6) * (1 - i / S)), backgroundColor: m.c, opacity: 0.9 * (1 - i / S) * (1 - i / S) + 0.03 }} />
        ))}
      </View>
    </Animated.View>
  );
}

// Tog'lar (haqiqiy uchburchak, qor cho'qqisi) va qarag'ay o'rmoni
function Tri({ x, bw, ht, color, bottom = 0, op = 1 }) {
  return <View style={{ position: "absolute", left: x - bw / 2, bottom, width: 0, height: 0, borderLeftWidth: bw / 2, borderRightWidth: bw / 2, borderBottomWidth: ht, borderLeftColor: "transparent", borderRightColor: "transparent", borderBottomColor: color, opacity: op }} />;
}
export function Landscape({ w, h }) {
  const H = h * 0.24;
  const items = useMemo(() => {
    const far = Array.from({ length: 5 }, (_, i) => ({ x: ((i + rnd(0.1, 0.9)) / 5) * w, bw: rnd(0.5, 0.9) * w, ht: rnd(0.55, 1) * H }));
    const near = Array.from({ length: 6 }, (_, i) => ({ x: ((i + rnd(0.2, 0.8)) / 6) * w, bw: rnd(0.35, 0.6) * w, ht: rnd(0.3, 0.6) * H }));
    const pines = Array.from({ length: 26 }, (_, i) => ({ x: ((i + rnd(0.1, 0.9)) / 26) * w, ht: rnd(0.12, 0.3) * H }));
    return { far, near, pines };
  }, [w, h, H]);
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: H }}>
      {items.far.map((m, i) => (
        <React.Fragment key={"f" + i}>
          <Tri x={m.x} bw={m.bw} ht={m.ht} color="#14123f" />
          <Tri x={m.x} bw={m.bw * 0.2} ht={m.ht * 0.2} color="#dfe6ff" bottom={m.ht * 0.8} op={0.35} />
        </React.Fragment>
      ))}
      {items.near.map((m, i) => <Tri key={"n" + i} x={m.x} bw={m.bw} ht={m.ht} color="#070818" />)}
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: H * 0.14, backgroundColor: "#02030a" }} />
      {items.pines.map((p, i) => (
        <React.Fragment key={"p" + i}>
          <Tri x={p.x} bw={p.ht * 0.55} ht={p.ht * 0.55} color="#02030a" bottom={H * 0.12 + p.ht * 0.4} />
          <Tri x={p.x} bw={p.ht * 0.7} ht={p.ht * 0.6} color="#02030a" bottom={H * 0.12 + p.ht * 0.2} />
          <Tri x={p.x} bw={p.ht * 0.85} ht={p.ht * 0.65} color="#02030a" bottom={H * 0.1} />
        </React.Fragment>
      ))}
    </View>
  );
}
