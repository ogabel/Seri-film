import React, { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";

import { Clouds, Fireflies, MilkyWay, Moon, Mountains, Rot } from "./SkyScenery";

const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- 4) Yulduzli osmon: rangli ufq, shimoliy yog'du, nur sochuvchi yulduzlar, sayyora, meteorlar ----------
const SKY = ["#ffffff", "#ffe08a", "#9ad8ff", "#ff9ad5", "#c4a1ff", "#8affc1", "#ff8a8a"];
const pickc = () => SKY[Math.floor(Math.random() * SKY.length)];

function loop1(v, hi, lo, dur, delay, active) {
  const l = Animated.loop(
    Animated.sequence([
      Animated.timing(v, { toValue: hi, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(v, { toValue: lo, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ])
  );
  const t = setTimeout(() => l.start(), delay);
  return () => {
    clearTimeout(t);
    l.stop();
  };
}

// 4 nurli yulduz (✦): ikki ingichka chiziq + yarim o'lchamli diagonal chiziqlar + yadro + yaltirash
function Spark({ x, y, size, color, active, dur, delay, spin }) {
  const tw = useRef(new Animated.Value(0)).current;
  const rot = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) {
      tw.setValue(0.6);
      return;
    }
    const stop = loop1(tw, 1, 0, dur, delay, true);
    let l2;
    if (spin) {
      l2 = Animated.loop(Animated.timing(rot, { toValue: 1, duration: spin, easing: Easing.linear, useNativeDriver: true }));
      l2.start();
    }
    return () => {
      stop();
      l2 && l2.stop();
    };
  }, [active, tw, rot, dur, delay, spin]);
  const bar = (wd, ht, rotate, op) => ({ position: "absolute", left: size / 2 - wd / 2, top: size / 2 - ht / 2, width: wd, height: ht, borderRadius: wd, backgroundColor: color, opacity: op, transform: [{ rotate }] });
  return (
    <Animated.View
      style={{
        position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size,
        opacity: tw.interpolate({ inputRange: [0, 1], outputRange: [0.25, 1] }),
        transform: [
          { scale: tw.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1.25] }) },
          { rotate: rot.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) },
        ],
      }}
    >
      <View style={{ position: "absolute", left: size * 0.1, top: size * 0.1, width: size * 0.8, height: size * 0.8, borderRadius: size, backgroundColor: color, opacity: 0.16 }} />
      <View style={bar(Math.max(1.5, size * 0.12), size, "0deg", 0.95)} />
      <View style={bar(size, Math.max(1.5, size * 0.12), "0deg", 0.95)} />
      <View style={bar(Math.max(1, size * 0.07), size * 0.6, "45deg", 0.55)} />
      <View style={bar(Math.max(1, size * 0.07), size * 0.6, "-45deg", 0.55)} />
      <View style={{ position: "absolute", left: size / 2 - size * 0.13, top: size / 2 - size * 0.13, width: size * 0.26, height: size * 0.26, borderRadius: size, backgroundColor: "#fff" }} />
    </Animated.View>
  );
}

function Dot({ x, y, s, color, active, dur, delay }) {
  const tw = useRef(new Animated.Value(0.2)).current;
  useEffect(() => {
    if (!active) return;
    return loop1(tw, 1, 0.1, dur, delay, true);
  }, [active, tw, dur, delay]);
  return <Animated.View style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: s, backgroundColor: color, opacity: tw }} />;
}

// Shimoliy yog'du tasmasi
function Ribbon({ w, h, color, top, rot, dur, delay, active, hh }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    return loop1(v, 1, 0, dur, delay, true);
  }, [active, v, dur, delay]);
  return (
    <Animated.View
      style={{
        position: "absolute", left: -w * 0.4, width: w * 1.8, top, height: hh, borderRadius: hh / 2, backgroundColor: color,
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.04, 0.2] }),
        transform: [{ rotate: rot }, { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-w * 0.12, w * 0.12] }) }, { scaleY: v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.3] }) }],
      }}
    />
  );
}

function Meteor({ w, big, active }) {
  const m = useMemo(() => ({ x: rnd(0.2, 1.2), y: rnd(-0.1, 0.95), len: big ? rnd(150, 230) : rnd(80, 150), dur: rnd(1900, 3300), gap: rnd(300, 4500), c: pickc() }), [big]);
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    const l = Animated.loop(
      Animated.sequence([
        Animated.delay(m.gap),
        Animated.timing(v, { toValue: 1, duration: m.dur, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    l.start();
    return () => l.stop();
  }, [active, v, m]);
  const hs = big ? 9 : 6;
  return (
    <Animated.View
      style={{
        position: "absolute", left: m.x * w, top: m.y * 600,
        opacity: v.interpolate({ inputRange: [0, 0.1, 0.8, 1], outputRange: [0, 1, 0.8, 0] }),
        transform: [
          { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, -w * 0.6] }) },
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, w * 0.42] }) },
        ],
      }}
    >
      <View style={{ transform: [{ rotate: "-35deg" }], flexDirection: "row", alignItems: "center" }}>
        <View style={{ width: hs * 2.4, height: hs * 2.4, borderRadius: hs * 2, backgroundColor: m.c, opacity: 0.25, marginRight: -hs * 1.8 }} />
        <View style={{ width: hs, height: hs, borderRadius: hs, backgroundColor: "#fff" }} />
        <View style={{ width: m.len * 0.45, height: 3, backgroundColor: m.c, opacity: 0.8, borderRadius: 2, marginLeft: -2 }} />
        <View style={{ width: m.len * 0.35, height: 2, backgroundColor: m.c, opacity: 0.45, borderRadius: 1 }} />
        <View style={{ width: m.len * 0.3, height: 1, backgroundColor: m.c, opacity: 0.2 }} />
        <View style={{ width: 3, height: 3, borderRadius: 2, backgroundColor: m.c, opacity: 0.7, marginLeft: 6 }} />
        <View style={{ width: 2, height: 2, borderRadius: 1, backgroundColor: "#fff", opacity: 0.5, marginLeft: 10 }} />
      </View>
    </Animated.View>
  );
}

function Planet({ x, y, s, c1, c2, ring, active }) {
  const bob = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    return loop1(bob, 1, 0, 5200, 0, true);
  }, [active, bob]);
  return (
    <Animated.View style={{ position: "absolute", left: x, top: y, width: s, height: s, transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [-8, 8] }) }] }}>
      <View style={{ position: "absolute", left: -s * 0.15, top: -s * 0.15, width: s * 1.3, height: s * 1.3, borderRadius: s, backgroundColor: c1, opacity: 0.12 }} />
      <View style={{ width: s, height: s, borderRadius: s / 2, backgroundColor: c1, opacity: 0.9, overflow: "hidden" }}>
        <View style={{ position: "absolute", left: s * 0.25, top: s * 0.35, width: s, height: s, borderRadius: s / 2, backgroundColor: c2, opacity: 0.55 }} />
        <View style={{ position: "absolute", left: -s * 0.1, top: s * 0.12, width: s * 0.5, height: s * 0.5, borderRadius: s / 2, backgroundColor: "#ffffff", opacity: 0.18 }} />
      </View>
      {ring ? <View style={{ position: "absolute", left: -s * 0.35, top: s * 0.32, width: s * 1.7, height: s * 0.36, borderRadius: s, borderWidth: Math.max(2, s * 0.05), borderColor: ring, opacity: 0.7, transform: [{ rotate: "-18deg" }] }} /> : null}
    </Animated.View>
  );
}

export default function Galaxy({ w, h, active, compact, dim }) {
  const cyc = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    const l = Animated.loop(Animated.timing(cyc, { toValue: 1, duration: 28000, easing: Easing.linear, useNativeDriver: true }));
    l.start();
    return () => l.stop();
  }, [active, cyc]);
  const NS = compact ? 5 : 24;
  const NB = compact ? 1 : 6;
  const ND = compact ? 16 : 60;
  const NM = compact ? 3 : 12;
  const sparks = useMemo(() => Array.from({ length: NS }, () => ({ x: rnd(0.04, 0.96) * w, y: rnd(0.03, 0.97) * h, size: rnd(10, 22), c: pickc(), dur: rnd(900, 2600), delay: rnd(0, 2200), spin: Math.random() < 0.35 ? rnd(9000, 20000) : 0 })), [NS, w, h]);
  const bigs = useMemo(() => Array.from({ length: NB }, () => ({ x: rnd(0.08, 0.92) * w, y: rnd(0.06, 0.94) * h, size: rnd(30, 46), c: pickc(), dur: rnd(1800, 3200), delay: rnd(0, 1500), spin: rnd(14000, 26000) })), [NB, w, h]);
  const dots = useMemo(() => Array.from({ length: ND }, () => ({ x: rnd(0, w), y: rnd(0, h), s: rnd(1.4, compact ? 2.6 : 3.6), c: pickc(), dur: rnd(900, 3200), delay: rnd(0, 2000) })), [ND, w, h, compact]);
  const layer = (c, out) => <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: c, opacity: cyc.interpolate({ inputRange: [0, 1 / 3, 2 / 3, 1], outputRange: out }) }]} />;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "#02030c" }]} />
      {layer("#1a0a4a", [1, 0, 0, 1])}
      {layer("#04204a", [0, 1, 0, 0])}
      {layer("#3a0a38", [0, 0, 1, 0])}
      {dim ? <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "#01020a", opacity: dim }]} /> : null}
      <Ribbon w={w} h={h} top={h * 0.12} hh={h * 0.2} color="#22d3ee" rot="-22deg" dur={7000} delay={0} active={active} />
      <Ribbon w={w} h={h} top={h * 0.3} hh={h * 0.16} color="#8affc1" rot="-26deg" dur={9000} delay={1500} active={active} />
      <Ribbon w={w} h={h} top={h * 0.5} hh={h * 0.2} color="#a855f7" rot="-20deg" dur={8000} delay={800} active={active} />
      {!compact ? <Ribbon w={w} h={h} top={h * 0.68} hh={h * 0.14} color="#ff3a9a" rot="-24deg" dur={10000} delay={2500} active={active} /> : null}
      <Rot ms={420000} active={active}>
        {!compact ? <MilkyWay w={w} h={h} /> : null}
        {dots.map((d, i) => <Dot key={"d" + i} x={d.x} y={d.y} s={d.s} color={d.c} active={active} dur={d.dur} delay={d.delay} />)}
      </Rot>
      {!compact ? <Moon x={w * 0.68} y={h * 0.1} s={60} active={active} /> : null}
      {!compact ? <Clouds w={w} h={h} active={active} /> : null}
      {!compact ? <Planet x={w * 0.07} y={h * 0.5} s={74} c1="#7c3aed" c2="#22d3ee" ring="#ffc2e8" active={active} /> : null}
      {!compact ? <Planet x={w * 0.78} y={h * 0.1} s={34} c1="#ff7a59" c2="#ffd28a" active={active} /> : null}
      <Rot ms={260000} active={active}>
        {sparks.map((s, i) => <Spark key={"s" + i} {...s} active={active} />)}
        {bigs.map((s, i) => <Spark key={"b" + i} {...s} active={active} />)}
      </Rot>
      {!compact ? <Mountains w={w} h={h} /> : null}
      {!compact ? <Fireflies w={w} h={h} active={active} /> : null}
      {Array.from({ length: NM }, (_, i) => <Meteor key={"m" + i} w={w} big={i % 4 === 0} active={active} />)}
    </View>
  );
}

