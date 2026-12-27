import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "./src/supabase";
import { FadeIn, FloatOrb, PressScale, RED } from "./GlassUI";
import { usePlayer } from "./PlayerContext";
import { lerpC } from "./SkyReal";

// [viloyat, qisqa nom, ustun, qator, ustun soni]  (O'zbekiston xaritasiga taxminan mos katakli xarita)
const CELLS = [
  ["Qoraqalpog'iston", "Qoraq.", 0, 0, 2],
  ["Navoiy", "Navoiy", 2, 0, 1],
  ["Jizzax", "Jizzax", 3, 0, 1],
  ["Toshkent viloyati", "Tosh.vil", 4, 0, 1],
  ["Toshkent shahri", "Toshkent", 5, 0, 1],
  ["Xorazm", "Xorazm", 0, 1, 1],
  ["Buxoro", "Buxoro", 1, 1, 1],
  ["Samarqand", "Samarq.", 2, 1, 1],
  ["Sirdaryo", "Sirdaryo", 3, 1, 1],
  ["Namangan", "Namang.", 4, 1, 1],
  ["Andijon", "Andijon", 5, 1, 1],
  ["Qashqadaryo", "Qashqa.", 1, 2, 2],
  ["Surxondaryo", "Surxon.", 3, 2, 1],
  ["Farg'ona", "Farg'ona", 4, 2, 2],
];
const NAMES = CELLS.map((c) => c[0]);
const GAP = 6;

function Glow({ on }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!on) return;
    const l = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true })]));
    l.start();
    return () => l.stop();
  }, [on, v]);
  if (!on) return null;
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 14, backgroundColor: "#ffffff", opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0, 0.25] }) }]} />;
}

export default function RegionMap({ visible, onClose }) {
  const { width } = useWindowDimensions();
  const player = usePlayer();
  const [board, setBoard] = useState(null);
  const [mine, setMine] = useState(undefined);
  const [sel, setSel] = useState(null);
  const [pick, setPick] = useState(false);

  const load = useCallback(async () => {
    const [b, m] = await Promise.all([supabase.rpc("region_board"), supabase.rpc("my_region")]);
    setBoard(b.data || []);
    setMine(m.data || null);
  }, []);
  useEffect(() => {
    if (visible) {
      setBoard(null);
      load();
    }
  }, [visible, load]);

  const rank = useMemo(() => Object.fromEntries((board || []).map((r, i) => [r.region, i + 1])), [board]);
  const byName = useMemo(() => Object.fromEntries((board || []).map((r) => [r.region, r])), [board]);
  const max = Math.max(1, ...(board || []).map((r) => Number(r.plays) || 0));
  const cur = byName[sel || mine || (board && board[0]?.region)];

  async function choose(r) {
    const { data, error } = await supabase.rpc("set_my_region", { p_region: r });
    if (error || !data?.ok) return Alert.alert("Xato", error?.message || data?.error || "");
    setPick(false);
    setSel(r);
    load();
  }
  async function playTop() {
    if (!cur?.top_track_id) return;
    const { data } = await supabase.from("tracks").select("*").eq("id", cur.top_track_id).maybeSingle();
    if (data) player?.playTrack?.(data, [data]);
  }

  const W = width - 32;
  const cw = (W - GAP * 5) / 6;
  const ch = 66;
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={st.root}>
        <FloatOrb size={300} color="#22d3ee" base={0.28} drift={26} duration={5600} style={{ top: -80, left: -80 }} />
        <FloatOrb size={280} color={RED} base={0.3} drift={24} duration={6400} delay={500} style={{ bottom: -60, right: -70 }} />
        <View style={st.top}>
          <Pressable onPress={onClose} hitSlop={12} style={st.round}>
            <Ionicons name="chevron-down" size={24} color="#fff" />
          </Pressable>
          <Text style={st.title}>🗺 Viloyatlar</Text>
          <Pressable onPress={() => setPick(true)} hitSlop={12} style={st.round}>
            <Ionicons name="location" size={20} color="#fff" />
          </Pressable>
        </View>
        {board === null ? (
          <ActivityIndicator color={RED} style={{ marginTop: 60 }} />
        ) : (
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 50 }}>
            {mine === null ? (
              <PressScale onPress={() => setPick(true)}>
                <View style={st.banner}>
                  <Text style={st.bannerT}>📍 Viloyatingizni tanlang va jamoangizni yuqoriga chiqaring</Text>
                </View>
              </PressScale>
            ) : null}
            <Text style={st.hint}>Shu haftada eng ko'p tinglangan viloyatlar. Rang qanchalik qizil bo'lsa, shunchalik ko'p tinglangan.</Text>
            <View style={{ height: ch * 3 + GAP * 2, marginTop: 10 }}>
              {CELLS.map(([name, short, c, r, span], i) => {
                const d = byName[name] || {};
                const t = (Number(d.plays) || 0) / max;
                const rk = rank[name] || 99;
                const on = (sel || mine) === name;
                return (
                  <FadeIn key={name} delay={i * 40} style={{ position: "absolute", left: c * (cw + GAP), top: r * (ch + GAP), width: cw * span + GAP * (span - 1), height: ch }}>
                    <Pressable onPress={() => setSel(name)} style={{ flex: 1 }}>
                      <View style={[st.tile, { backgroundColor: t > 0 ? lerpC(["#23264a", "#7a2a6a", "#ff3048"], t) : "#1b1d36", borderColor: rk === 1 && t > 0 ? "#ffc233" : on ? "#22d3ee" : "#ffffff22", borderWidth: rk === 1 && t > 0 || on ? 2 : 1 }]}>
                        <Glow on={rk <= 3 && t > 0} />
                        <Text style={st.tn} numberOfLines={1}>{rk === 1 && t > 0 ? "👑 " : mine === name ? "📍 " : ""}{short}</Text>
                        <Text style={st.tp}>{Number(d.plays) || 0}</Text>
                      </View>
                    </Pressable>
                  </FadeIn>
                );
              })}
            </View>

            {cur ? (
              <FadeIn key={cur.region}>
                <View style={st.card}>
                  <Text style={st.cName}>{cur.region} {rank[cur.region] ? `• #${rank[cur.region]}` : ""}</Text>
                  <View style={st.stats}>
                    <View style={st.stat}><Text style={st.sv}>{cur.members}</Text><Text style={st.sl}>a'zo</Text></View>
                    <View style={st.stat}><Text style={st.sv}>{cur.listeners}</Text><Text style={st.sl}>tinglovchi</Text></View>
                    <View style={st.stat}><Text style={st.sv}>{cur.plays}</Text><Text style={st.sl}>tinglash</Text></View>
                  </View>
                  {cur.top_track ? (
                    <>
                      <Text style={st.line}>🎵 Eng ko'p tinglangan: <Text style={st.b}>{cur.top_track}</Text> • {cur.top_track_artist}</Text>
                      <Text style={st.line}>🎤 Sevimli ijrochi: <Text style={st.b}>{cur.top_artist}</Text></Text>
                      <PressScale onPress={playTop}>
                        <View style={st.play}><Ionicons name="play" size={16} color="#fff" /><Text style={st.playT}>Eshitish</Text></View>
                      </PressScale>
                    </>
                  ) : (
                    <Text style={st.line}>Tafsilot ko'rinishi uchun kamida 3 tinglovchi kerak.</Text>
                  )}
                </View>
              </FadeIn>
            ) : null}

            <Text style={[st.hint, { marginTop: 22 }]}>Reyting</Text>
            {(board || []).map((r, i) => (
              <Pressable key={r.region} onPress={() => setSel(r.region)} style={st.row}>
                <Text style={st.rk}>{i + 1}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={st.rn}>{r.region}{mine === r.region ? "  📍" : ""}</Text>
                  <View style={st.bar}><View style={[st.fill, { width: `${Math.max(2, ((Number(r.plays) || 0) / max) * 100)}%`, backgroundColor: i === 0 ? "#ffc233" : RED }]} /></View>
                </View>
                <Text style={st.rv}>{r.plays}</Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        <Modal visible={pick} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setPick(false)}>
          <Pressable style={st.pb} onPress={() => setPick(false)}>
            <Pressable style={st.pbox} onPress={() => {}}>
              <Text style={st.pt}>Viloyatingiz</Text>
              <Text style={st.hint}>Haftada bir marta o'zgartirish mumkin. Boshqalar sizning viloyatingizni emas, faqat viloyat hisobini ko'radi.</Text>
              <View style={st.chips}>
                {NAMES.map((n) => (
                  <Pressable key={n} onPress={() => choose(n)} style={[st.chip, mine === n && { backgroundColor: RED + "55", borderColor: RED }]}>
                    <Text style={st.chipT}>{n}</Text>
                  </Pressable>
                ))}
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#080a12", paddingTop: 48 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18 },
  round: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#ffffff14", borderWidth: 1, borderColor: "#ffffff26", alignItems: "center", justifyContent: "center" },
  title: { color: "#fff", fontSize: 20, fontWeight: "900" },
  banner: { backgroundColor: RED + "33", borderColor: RED, borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 12 },
  bannerT: { color: "#fff", fontWeight: "800", textAlign: "center" },
  hint: { color: "#9a9dab", fontSize: 12, lineHeight: 17 },
  tile: { flex: 1, borderRadius: 14, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  tn: { color: "#fff", fontWeight: "900", fontSize: 11 },
  tp: { color: "#ffffffcc", fontWeight: "700", fontSize: 12, marginTop: 3 },
  card: { marginTop: 16, backgroundColor: "#ffffff10", borderColor: "#ffffff22", borderWidth: 1, borderRadius: 22, padding: 16 },
  cName: { color: "#fff", fontSize: 19, fontWeight: "900" },
  stats: { flexDirection: "row", gap: 10, marginVertical: 12 },
  stat: { flex: 1, backgroundColor: "#ffffff0d", borderRadius: 14, paddingVertical: 10, alignItems: "center" },
  sv: { color: "#fff", fontSize: 20, fontWeight: "900" },
  sl: { color: "#9a9dab", fontSize: 11, marginTop: 2 },
  line: { color: "#d0d3df", fontSize: 14, lineHeight: 21, marginTop: 4 },
  b: { color: "#fff", fontWeight: "900" },
  play: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: RED, borderRadius: 16, paddingVertical: 12, marginTop: 14 },
  playT: { color: "#fff", fontWeight: "900" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 9 },
  rk: { color: "#9a9dab", fontWeight: "900", width: 22, textAlign: "center" },
  rn: { color: "#fff", fontWeight: "800", fontSize: 14 },
  bar: { height: 6, borderRadius: 3, backgroundColor: "#ffffff18", marginTop: 6, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3 },
  rv: { color: "#fff", fontWeight: "900", minWidth: 34, textAlign: "right" },
  pb: { flex: 1, backgroundColor: "#000000b8", justifyContent: "center", padding: 22 },
  pbox: { backgroundColor: "#171326", borderRadius: 24, padding: 18, borderWidth: 1, borderColor: "#ffffff2a" },
  pt: { color: "#fff", fontSize: 19, fontWeight: "900", marginBottom: 6 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  chip: { paddingHorizontal: 13, paddingVertical: 10, borderRadius: 14, backgroundColor: "#ffffff12", borderWidth: 1, borderColor: "#ffffff22" },
  chipT: { color: "#fff", fontWeight: "700", fontSize: 13 },
});
