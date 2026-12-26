import React, { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";

const rnd = (a, b) => a + Math.random() * (b - a);

function useLoop(active, ms, linear) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    const l = Animated.loop(
      linear
        ? Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true })
        : Animated.sequence([
            Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(v, { toValue: 0, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          ])
    );
    l.start();
    return () => l.stop();
  }, [active, v, ms, linear]);
  return v;
}

// Osmonning sekin aylanishi (haqiqiy tungi osmondagi kabi)
export function Rot({ ms, active, children, scale = 1.5 }) {
  const v = useLoop(active, ms, true);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) }, { scale }] }]}>
      {children}
    </Animated.View>
  );
}

// Somon yo'li: diagonal yo'l bo'ylab yumshoq bulutlar va mayda yorqin yulduzlar
export function MilkyWay({ w, h }) {
  const L = Math.max(w, h) * 1.5;
  const items = useMemo(() => {
    const cl = ["#8b7bff", "#ffd1f0", "#7ad8ff", "#ffffff", "#c4a1ff"];
    const a = Array.from({ length: 44 }, () => {
      const s = rnd(40, 130);
      return { x: w / 2 + rnd(-0.5, 0.5) * L - s / 2, y: h / 2 + (rnd(-1, 1) + rnd(-1, 1)) * h * 0.07 - s / 2, s, c: cl[Math.floor(Math.random() * cl.length)], o: rnd(0.025, 0.07), dust: false };
    });
    const dust = Array.from({ length: 7 }, () => {
      const s = rnd(40, 90);
      return { x: w / 2 + rnd(-0.45, 0.45) * L - s / 2, y: h / 2 + rnd(-1, 1) * h * 0.05 - s / 2, s, c: "#02030c", o: 0.28, dust: true };
    });
    const dots = Array.from({ length: 70 }, () => {
      const s = rnd(1, 2.4);
      return { x: w / 2 + rnd(-0.5, 0.5) * L, y: h / 2 + (rnd(-1, 1) + rnd(-1, 1)) * h * 0.06, s, c: "#ffffff", o: rnd(0.4, 0.9), dust: false };
    });
    return [...a, ...dust, ...dots];
  }, [w, h, L]);
  return (
    <View style={[StyleSheet.absoluteFill, { transform: [{ rotate: "-28deg" }] }]}>
      {items.map((b, i) => (
        <View key={i} style={{ position: "absolute", left: b.x, top: b.y, width: b.s, height: b.s, borderRadius: b.s, backgroundColor: b.c, opacity: b.o }} />
      ))}
    </View>
  );
}

// Oy: nurli halqalar, kraterlar, sekin nafas olishi
export function Moon({ x, y, s, active }) {
  const p = useLoop(active, 3800, false);
  const halo = (k, o) => ({ position: "absolute", left: s / 2 - (s * k) / 2, top: s / 2 - (s * k) / 2, width: s * k, height: s * k, borderRadius: s * k, backgroundColor: "#cfe3ff", opacity: o });
  const crater = (cx, cy, r) => <View style={{ position: "absolute", left: s * cx, top: s * cy, width: s * r, height: s * r, borderRadius: s, backgroundColor: "#cfcab8", opacity: 0.7 }} />;
  return (
    <View style={{ position: "absolute", left: x, top: y, width: s, height: s }}>
      <Animated.View style={{ position: "absolute", left: 0, top: 0, width: s, height: s, opacity: p.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }), transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.08] }) }] }}>
        <View style={halo(3.2, 0.04)} />
        <View style={halo(2.3, 0.07)} />
        <View style={halo(1.6, 0.12)} />
      </Animated.View>
      <View style={{ width: s, height: s, borderRadius: s / 2, backgroundColor: "#f6f2e4", overflow: "hidden" }}>
        {crater(0.18, 0.22, 0.22)}
        {crater(0.55, 0.15, 0.14)}
        {crater(0.5, 0.52, 0.28)}
        {crater(0.15, 0.62, 0.12)}
        {crater(0.72, 0.7, 0.1)}
      </View>
    </View>
  );
}

function Cloud({ w, top, scale, ms, delay, active }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    const l = Animated.loop(Animated.sequence([Animated.delay(delay), Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true })]));
    l.start();
    return () => l.stop();
  }, [active, v, ms, delay]);
  const e = (l, t, ww, hh) => <View style={{ position: "absolute", left: l, top: t, width: ww, height: hh, borderRadius: hh, backgroundColor: "#b4bfff", opacity: 0.075 }} />;
  return (
    <Animated.View style={{ position: "absolute", left: 0, top, width: 220, height: 60, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-260 * scale, w + 40] }) }, { scale }] }}>
      {e(0, 22, 170, 30)}
      {e(30, 6, 120, 34)}
      {e(70, 18, 150, 34)}
      {e(10, 30, 200, 24)}
    </Animated.View>
  );
}
export function Clouds({ w, h, active }) {
  return (
    <>
      <Cloud w={w} top={h * 0.1} scale={1.1} ms={70000} delay={0} active={active} />
      <Cloud w={w} top={h * 0.2} scale={1.6} ms={95000} delay={12000} active={active} />
      <Cloud w={w} top={h * 0.38} scale={1.3} ms={80000} delay={30000} active={active} />
    </>
  );
}

// Tog' silueti (ikki qatlam)
export function Mountains({ w, h }) {
  const H = h * 0.26;
  const peaks = useMemo(() => {
    const mk = (n, c, lo, hi) =>
      Array.from({ length: n }, (_, i) => {
        const ph = rnd(lo, hi) * H;
        const d = ph - 0.25 * H;
        return { cx: ((i + rnd(0.2, 0.8)) / n) * w, d, c };
      });
    return [...mk(4, "#0b0d2b", 0.55, 0.9), ...mk(5, "#04050f", 0.35, 0.7)];
  }, [w, H]);
  return (
    <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: H, overflow: "hidden" }}>
      {peaks.map((p, i) => (
        <View key={i} style={{ position: "absolute", left: p.cx - p.d / 1.414, top: 0.75 * H - p.d / 1.414, width: p.d * 1.414, height: p.d * 1.414, backgroundColor: p.c, transform: [{ rotate: "45deg" }] }} />
      ))}
      <View style={{ position: "absolute", left: 0, right: 0, top: 0.75 * H - 2, bottom: 0, backgroundColor: "#04050f" }} />
    </View>
  );
}

function Fly({ x, y, active }) {
  const m = useLoop(active, rnd(2600, 4800), false);
  const b = useLoop(active, rnd(700, 1600), false);
  const dx = rnd(14, 34);
  const dy = rnd(8, 22);
  return (
    <Animated.View style={{ position: "absolute", left: x, top: y, opacity: b.interpolate({ inputRange: [0, 1], outputRange: [0.1, 1] }), transform: [{ translateX: m.interpolate({ inputRange: [0, 1], outputRange: [-dx, dx] }) }, { translateY: m.interpolate({ inputRange: [0, 1], outputRange: [dy, -dy] }) }] }}>
      <View style={{ position: "absolute", left: -6, top: -6, width: 16, height: 16, borderRadius: 8, backgroundColor: "#d9ff7a", opacity: 0.25 }} />
      <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: "#f4ffb0" }} />
    </Animated.View>
  );
}
export function Fireflies({ w, h, active }) {
  const f = useMemo(() => Array.from({ length: 12 }, () => ({ x: rnd(0.05, 0.95) * w, y: h * rnd(0.72, 0.95) })), [w, h]);
  return f.map((p, i) => <Fly key={i} x={p.x} y={p.y} active={active} />);
}
