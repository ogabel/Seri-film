import React, { useEffect, useRef, useState } from "react";
import { Animated, Dimensions, Easing, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { FloatOrb } from "./GlassUI";
import { AvatarFrame, FxName } from "./Cosmetics";
import { Viz } from "./Visualizers";

export const EMOJIS = ["🔥", "❤️", "😂", "👏", "🎉", "😍", "🤯", "💃"];

// Noodatiy orqa fon: aurora nurlari + harakatlanuvchi proyektor nurlari + yulduzlar
function Beam({ color, delay, dur, left, h }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const l = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    l.start();
    return () => l.stop();
  }, [v, delay, dur]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: -10,
        left,
        width: 120,
        height: h * 1.1,
        backgroundColor: color + "1c",
        borderBottomLeftRadius: 80,
        borderBottomRightRadius: 80,
        transformOrigin: "50% 0%",
        transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ["-38deg", "38deg"] }) }],
      }}
    />
  );
}

export function RoomBackground({ playing }) {
  const { width: W, height: H } = Dimensions.get("window");
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: "#06040f" }]} pointerEvents="none">
      <FloatOrb size={360} color="#7c3aed" base={0.55} drift={34} duration={6200} style={{ top: -120, left: -120 }} />
      <FloatOrb size={320} color="#06b6d4" base={0.4} drift={30} duration={7400} delay={600} style={{ top: H * 0.25, right: -140 }} />
      <FloatOrb size={300} color="#ec4899" base={0.4} drift={28} duration={6800} delay={1200} style={{ bottom: -90, left: -60 }} />
      <Beam color="#a78bfa" delay={0} dur={5200} left={W * 0.1} h={H} />
      <Beam color="#22d3ee" delay={900} dur={6400} left={W * 0.45} h={H} />
      <Beam color="#f472b6" delay={1800} dur={5800} left={W * 0.75} h={H} />
      <Viz id="viz_stars" color="#fff" active={playing} />
    </View>
  );
}

// Uchib chiquvchi reaksiyalar
let rid = 0;
export function useReactions() {
  const [items, setItems] = useState([]);
  const add = (emoji) => {
    const id = ++rid;
    setItems((a) => [...a.slice(-24), { id, emoji, x: 0.1 + Math.random() * 0.8 }]);
    setTimeout(() => setItems((a) => a.filter((x) => x.id !== id)), 3200);
  };
  return [items, add];
}

function Floating({ emoji, x }) {
  const { width: W, height: H } = Dimensions.get("window");
  const v = useRef(new Animated.Value(0)).current;
  const sway = useRef((Math.random() - 0.5) * 80).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 3000, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [v]);
  return (
    <Animated.Text
      style={{
        position: "absolute",
        left: x * (W - 40),
        bottom: 120,
        fontSize: 34,
        opacity: v.interpolate({ inputRange: [0, 0.1, 0.8, 1], outputRange: [0, 1, 1, 0] }),
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -H * 0.55] }) },
          { translateX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, sway, -sway / 2] }) },
          { scale: v.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0.4, 1.4, 1] }) },
        ],
      }}
    >
      {emoji}
    </Animated.Text>
  );
}

export function ReactionLayer({ items }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {items.map((i) => (
        <Floating key={i.id} emoji={i.emoji} x={i.x} />
      ))}
    </View>
  );
}

// Xonadagilar (avatar, ramka, nik effekti, 👑 egasi, ijro paytida pulsatsiya)
function Member({ m, playing, onPress }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!playing) {
      v.setValue(0);
      return;
    }
    const l = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 520 + (m.user_id?.charCodeAt(0) % 5) * 60, useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 520, useNativeDriver: true }),
      ])
    );
    l.start();
    return () => l.stop();
  }, [playing, v, m.user_id]);
  return (
    <Pressable onPress={onPress} style={st.member}>
      <Animated.View style={{ transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }}>
        <AvatarFrame uri={m.avatar_url} size={46} pad={14} frame={m.frame} letter={(m.username?.[0] || "?").toUpperCase()} />
        {m.is_host ? <Text style={st.crown}>👑</Text> : null}
      </Animated.View>
      <FxName text={m.username || "?"} fx={m.name_fx} size={11} badge={m.badge} streak={m.streak} />
    </Pressable>
  );
}

export function MemberStrip({ members, playing, onPress }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12 }} style={{ flexGrow: 0 }}>
      {members.map((m) => (
        <Member key={m.user_id} m={m} playing={playing} onPress={() => onPress(m)} />
      ))}
    </ScrollView>
  );
}

export function fmt(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const st = StyleSheet.create({
  member: { alignItems: "center", marginHorizontal: 6, width: 74 },
  crown: { position: "absolute", top: -4, alignSelf: "center", fontSize: 16 },
});
