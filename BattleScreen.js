import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Animated, Easing, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "./src/supabase";
import { FloatOrb, PressScale } from "./GlassUI";
import { usePlayer } from "./PlayerContext";
import { Cover } from "./MiniPlayer";

// ⚔️ BATTLE: ikki qo'shiq to'qnashadi, o'rtadagi chaqmoq-olov chizig'i ovozlarga qarab suriladi.
const SIDE = {
  a: { bg: "#06213f", edge: "#0e4a8a", accent: "#38bdf8", orb: ["#38bdf8", "#6366f1", "#22d3ee"] },
  b: { bg: "#3a0712", edge: "#8a1226", accent: "#ff5a3c", orb: ["#ff3048", "#ff8a1f", "#f43f5e"] },
};

function Bolt({ height }) {
  const N = 10;
  const flick = useRef(new Animated.Value(1)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const f = Animated.loop(
      Animated.sequence([
        Animated.timing(flick, { toValue: 0.55, duration: 90, useNativeDriver: true }),
        Animated.timing(flick, { toValue: 1, duration: 140, useNativeDriver: true }),
        Animated.timing(flick, { toValue: 0.75, duration: 70, useNativeDriver: true }),
        Animated.timing(flick, { toValue: 1, duration: 420, useNativeDriver: true }),
      ])
    );
    const p = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    f.start();
    p.start();
    return () => {
      f.stop();
      p.stop();
    };
  }, [flick, pulse]);
  const seg = height / N;
  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.25] });
  return (
    <Animated.View pointerEvents="none" style={{ width: 44, height, opacity: flick, alignItems: "center" }}>
      {Array.from({ length: N }, (_, i) => (
        <View
          key={i}
          style={{
            position: "absolute",
            top: i * seg,
            left: 20 + (i % 2 ? 9 : -9),
            width: 5,
            height: seg * 1.45,
            borderRadius: 3,
            backgroundColor: i % 3 === 0 ? "#fff6c2" : "#ffd23f",
            shadowColor: "#ff8a1f",
            shadowOpacity: 1,
            shadowRadius: 10,
            elevation: 6,
            transform: [{ rotate: i % 2 ? "26deg" : "-26deg" }],
          }}
        />
      ))}
      {[0.12, 0.36, 0.64, 0.88].map((y, i) => (
        <Animated.Text key={i} style={{ position: "absolute", top: height * y - 14, fontSize: 26, transform: [{ scale }] }}>
          🔥
        </Animated.Text>
      ))}
    </Animated.View>
  );
}

function Half({ side, track, votes, pct, mine, p, onVote }) {
  const S = SIDE[side];
  const playing = !!p?.playing && p?.track?.id === track?.id;
  const beat = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!playing) {
      beat.setValue(0);
      return;
    }
    const l = Animated.loop(
      Animated.sequence([
        Animated.timing(beat, { toValue: 1, duration: 450, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(beat, { toValue: 0, duration: 450, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ])
    );
    l.start();
    return () => l.stop();
  }, [playing, beat]);
  const sc = beat.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] });
  const listen = () => {
    if (!track) return;
    if (p?.track?.id === track.id) p.toggle();
    else p.playTrack(track, [track]);
  };
  return (
    <View style={[st.half, { backgroundColor: S.bg }]}>
      <FloatOrb size={260} color={S.orb[0]} base={0.5} drift={26} duration={4600} style={{ top: -60, left: -80 }} />
      <FloatOrb size={200} color={S.orb[1]} base={0.4} drift={22} duration={5600} delay={500} style={{ bottom: 40, right: -70 }} />
      <FloatOrb size={150} color={S.orb[2]} base={0.35} drift={18} duration={6400} delay={900} style={{ top: 180, left: 10 }} />
      <View style={[st.inner, side === "a" ? { paddingRight: 24 } : { paddingLeft: 24 }]}>
        <Animated.View style={[st.ring, { borderColor: S.accent, shadowColor: S.accent, transform: [{ scale: sc }] }]}>
          {track ? <Cover track={track} size={84} radius={42} /> : <View style={{ width: 84, height: 84 }} />}
        </Animated.View>
        <Text style={st.title} numberOfLines={2}>{track?.title || "…"}</Text>
        <Text style={[st.artist, { color: S.accent }]} numberOfLines={1}>{track?.artist}</Text>
        <Pressable onPress={listen} style={[st.listen, { borderColor: S.accent }]} hitSlop={8}>
          <Ionicons name={playing ? "pause" : "play"} size={16} color="#fff" />
          <Text style={st.listenT}>{playing ? "To'xtatish" : "Tinglash"}</Text>
        </Pressable>
        <Text style={[st.pct, { color: S.accent }]}>{pct}%</Text>
        <Text style={st.votes}>{votes} ovoz</Text>
        <PressScale onPress={onVote} scaleTo={0.94}>
          <View style={[st.vote, { backgroundColor: S.bg, borderColor: S.accent, shadowColor: S.accent }, mine && { backgroundColor: S.edge }]}>
            <Text style={[st.voteT, { color: mine ? "#fff" : S.accent }]}>{mine ? "✓ Ovoz berildi" : "Ovoz berish"}</Text>
          </View>
        </PressScale>
      </View>
    </View>
  );
}

function left(ms) {
  if (ms <= 0) return "tugadi";
  const m = Math.floor(ms / 60000);
  return `${Math.floor(m / 60)} soat ${m % 60} daqiqa`;
}

export default function BattleScreen() {
  const p = usePlayer();
  const [b, setB] = useState(null);
  const [tr, setTr] = useState({});
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  const [W, setW] = useState(0);
  const [now, setNow] = useState(Date.now());
  const lw = useRef(new Animated.Value(0)).current; // chap yarim kengligi (px)

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc("current_battle");
    if (error || !data?.ok) {
      setErr(error?.message || data?.error || "Xato");
      setLoading(false);
      return;
    }
    setErr("");
    setB(data);
    const ids = [data.track_a, data.track_b, data.last?.winner_track].filter(Boolean);
    const { data: rows } = await supabase.from("tracks").select("*").in("id", ids);
    const m = {};
    (rows || []).forEach((t) => (m[t.id] = t));
    setTr(m);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, [load]);

  const total = (b?.votes_a || 0) + (b?.votes_b || 0);
  const pa = total ? Math.round((b.votes_a / total) * 100) : 50;
  const share = total ? Math.min(0.64, Math.max(0.36, b.votes_a / total)) : 0.5;

  useEffect(() => {
    if (!W) return;
    Animated.spring(lw, { toValue: W * share, friction: 7, tension: 40, useNativeDriver: false }).start();
  }, [W, share, lw]);

  async function vote(side) {
    if (!b || b.my_vote === side) return;
    const prev = b;
    setB((x) => ({
      ...x,
      my_vote: side,
      votes_a: x.votes_a + (side === "a" ? 1 : 0) - (x.my_vote === "a" ? 1 : 0),
      votes_b: x.votes_b + (side === "b" ? 1 : 0) - (x.my_vote === "b" ? 1 : 0),
    }));
    const { data, error } = await supabase.rpc("battle_vote", { p_side: side });
    if (error || !data?.ok) setB(prev);
    else setB((x) => ({ ...x, ...data }));
  }

  if (loading) return <ActivityIndicator color="#ff3048" style={{ marginTop: 60 }} />;
  if (err || !b)
    return (
      <View style={{ padding: 24, marginTop: 40 }}>
        <Text style={{ color: "#fff", fontSize: 22, fontWeight: "900" }}>⚔️ Battle</Text>
        <Text style={{ color: "#a4a8b6", marginTop: 10 }}>{err || "Hozircha battle yo'q"}</Text>
        <Pressable onPress={() => { setLoading(true); load(); }} style={{ marginTop: 16 }}>
          <Text style={{ color: "#ff3048", fontWeight: "800" }}>Qayta urinish</Text>
        </Pressable>
      </View>
    );

  const ta = tr[b.track_a];
  const tb = tr[b.track_b];
  const win = b.last && tr[b.last.winner_track];
  const ms = new Date(b.ends_at).getTime() - now;
  const rw = Animated.subtract(W, lw);

  return (
    <View style={{ flex: 1 }}>
      <View style={st.head}>
        <Text style={st.h}>⚔️ BATTLE</Text>
        <Text style={st.timer}>Tugashiga: {left(ms)}</Text>
      </View>
      <View style={st.arena} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {W > 0 ? (
          <>
            <Animated.View style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: lw, overflow: "hidden" }}>
              <Half side="a" track={ta} votes={b.votes_a} pct={pa} mine={b.my_vote === "a"} p={p} onVote={() => vote("a")} />
            </Animated.View>
            <Animated.View style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: rw, overflow: "hidden", alignItems: "stretch" }}>
              <Half side="b" track={tb} votes={b.votes_b} pct={100 - pa} mine={b.my_vote === "b"} p={p} onVote={() => vote("b")} />
            </Animated.View>
            <Animated.View pointerEvents="none" style={{ position: "absolute", top: 0, bottom: 0, width: 44, transform: [{ translateX: Animated.subtract(lw, 22) }], alignItems: "center", justifyContent: "center" }}>
              <Bolt height={430} />
            </Animated.View>
          </>
        ) : null}
      </View>
      {win ? (
        <Text style={st.last} numberOfLines={1}>
          🏆 Kecha g'olibi: {win.title} — {win.artist}
        </Text>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  head: { paddingTop: 8, paddingHorizontal: 16, paddingBottom: 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  h: { color: "#fff", fontSize: 22, fontWeight: "900", letterSpacing: 1 },
  timer: { color: "#ffc233", fontWeight: "800", fontSize: 12 },
  arena: { flex: 1, overflow: "hidden", marginBottom: 100 },
  half: { width: "100%", height: "100%", justifyContent: "center", overflow: "hidden" },
  inner: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
  ring: { borderWidth: 3, borderRadius: 50, padding: 3, shadowOpacity: 0.9, shadowRadius: 16, elevation: 8 },
  title: { color: "#fff", fontWeight: "900", fontSize: 15, textAlign: "center", marginTop: 10 },
  artist: { fontSize: 12, fontWeight: "700", marginTop: 2 },
  listen: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1.2, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 7, marginTop: 10, backgroundColor: "#00000040" },
  listenT: { color: "#fff", fontWeight: "800", fontSize: 12 },
  pct: { fontSize: 40, fontWeight: "900", marginTop: 12 },
  votes: { color: "#c8ccd8", fontSize: 12, marginBottom: 12 },
  vote: { borderWidth: 1.6, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 12, shadowOpacity: 0.9, shadowRadius: 12, elevation: 6 },
  voteT: { fontWeight: "900", fontSize: 13 },
  last: { position: "absolute", left: 14, right: 14, bottom: 108, textAlign: "center", color: "#ffd23f", fontWeight: "800", fontSize: 12 },
});
