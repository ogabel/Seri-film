import React, { useEffect, useRef } from "react";
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { fmtTime, trackColor, usePlayer } from "./PlayerContext";

// Tab bar tepasida turadigan kichik pleyer. MINI_BOTTOM - ekran tagidan masofa.
export const MINI_BOTTOM = 104;

export function Cover({ track, size, radius = 12, style }) {
  const c = trackColor(track);
  if (track?.cover_url) {
    return <Image source={{ uri: track.cover_url }} style={[{ width: size, height: size, borderRadius: radius, backgroundColor: c + "55" }, style]} />;
  }
  return (
    <View style={[{ width: size, height: size, borderRadius: radius, backgroundColor: c + "66", alignItems: "center", justifyContent: "center" }, style]}>
      <Ionicons name="musical-notes" size={size * 0.5} color="#fff" />
    </View>
  );
}

export default function MiniPlayer() {
  const p = usePlayer();
  const pop = useRef(new Animated.Value(0)).current;
  const has = !!p?.track;

  useEffect(() => {
    Animated.spring(pop, { toValue: has ? 1 : 0, friction: 7, tension: 70, useNativeDriver: true }).start();
  }, [has, pop]);

  if (!p || !has) return null;
  const c = trackColor(p.track);
  const pct = p.duration > 0 ? Math.min(100, (p.position / p.duration) * 100) : 0;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        st.wrap,
        { opacity: pop, transform: [{ translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] },
      ]}
    >
      <Pressable onPress={p.openFull} style={[st.card, { borderColor: c + "99", backgroundColor: "#151824f2" }]}>
        <View style={[st.glow, { backgroundColor: c }]} />
        <Cover track={p.track} size={44} />
        <View style={{ flex: 1, marginHorizontal: 10 }}>
          <Text style={st.title} numberOfLines={1}>{p.track.title}</Text>
          <Text style={st.artist} numberOfLines={1}>
            {p.track.artist} • {fmtTime(p.position)}
          </Text>
        </View>
        <Pressable onPress={p.prev} hitSlop={8} style={st.btn}>
          <Ionicons name="play-skip-back" size={20} color="#fff" />
        </Pressable>
        <Pressable onPress={p.toggle} hitSlop={8} style={[st.play, { backgroundColor: c }]}>
          <Ionicons name={p.loading ? "hourglass" : p.playing ? "pause" : "play"} size={20} color="#fff" style={!p.playing && !p.loading ? { marginLeft: 2 } : null} />
        </Pressable>
        <Pressable onPress={p.next} hitSlop={8} style={st.btn}>
          <Ionicons name="play-skip-forward" size={20} color="#fff" />
        </Pressable>
        <View style={st.bar}>
          <View style={{ width: `${pct}%`, height: 3, backgroundColor: c }} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  wrap: { position: "absolute", left: 14, right: 14, bottom: MINI_BOTTOM, zIndex: 50, elevation: 50 },
  card: { flexDirection: "row", alignItems: "center", padding: 8, borderRadius: 20, borderWidth: 1.2, overflow: "hidden" },
  glow: { position: "absolute", left: -30, top: -30, width: 90, height: 90, borderRadius: 45, opacity: 0.25 },
  title: { color: "#fff", fontWeight: "800", fontSize: 14 },
  artist: { color: "#a4a8b6", fontSize: 12, marginTop: 2 },
  btn: { width: 34, height: 34, alignItems: "center", justifyContent: "center" },
  play: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", marginHorizontal: 2 },
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, height: 3, backgroundColor: "#ffffff18" },
});
