import { openArtist } from "./artistBus";
import { Viz } from "./Visualizers";
import React, { useEffect, useRef, useState } from "react";
import { Alert, Animated, Easing, Modal, PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "./src/supabase";
import { FadeIn, FloatOrb, PressScale } from "./GlassUI";
import { Cover } from "./MiniPlayer";
import { fmtTime, trackColor, usePlayer } from "./PlayerContext";

const BARS = 18;

function Equalizer({ color, active }) {
  const bars = useRef(Array.from({ length: BARS }, () => new Animated.Value(0.2))).current;
  useEffect(() => {
    const loops = bars.map((v, i) => {
      const hi = 0.45 + ((i * 37) % 55) / 100;
      const dur = 280 + ((i * 53) % 260);
      return Animated.loop(
        Animated.sequence([
          Animated.timing(v, { toValue: hi, duration: dur, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0.12, duration: dur, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        ])
      );
    });
    if (active) loops.forEach((l) => l.start());
    else bars.forEach((v) => Animated.timing(v, { toValue: 0.12, duration: 300, useNativeDriver: true }).start());
    return () => loops.forEach((l) => l.stop());
  }, [active, bars]);
  return (
    <View style={st.eq}>
      {bars.map((v, i) => (
        <Animated.View
          key={i}
          style={[st.eqBar, { backgroundColor: color, opacity: 0.55 + (i % 4) * 0.15, transform: [{ scaleY: v }] }]}
        />
      ))}
    </View>
  );
}

function SeekBar({ position, duration, color, onSeek }) {
  const [w, setW] = useState(1);
  const [drag, setDrag] = useState(null);
  const ref = useRef({ w: 1, duration: 0 });
  ref.current = { w, duration };
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => setDrag(calc(e.nativeEvent.locationX)),
      onPanResponderMove: (e) => setDrag(calc(e.nativeEvent.locationX)),
      onPanResponderRelease: (e) => {
        onSeek(calc(e.nativeEvent.locationX) * ref.current.duration);
        setDrag(null);
      },
      onPanResponderTerminate: () => setDrag(null),
    })
  ).current;
  function calc(x) {
    return Math.min(1, Math.max(0, x / ref.current.w));
  }
  const frac = drag != null ? drag : duration > 0 ? Math.min(1, position / duration) : 0;
  return (
    <View>
      <View style={st.seekHit} onLayout={(e) => setW(e.nativeEvent.layout.width)} {...pan.panHandlers}>
        <View style={st.seekTrack}>
          <View style={{ width: `${frac * 100}%`, height: 6, backgroundColor: color, borderRadius: 3 }} />
        </View>
        <View style={[st.knob, { left: `${frac * 100}%`, backgroundColor: color }]} pointerEvents="none" />
      </View>
      <View style={st.timeRow}>
        <Text style={st.time}>{fmtTime(drag != null ? drag * duration : position)}</Text>
        <Text style={st.time}>{fmtTime(duration)}</Text>
      </View>
    </View>
  );
}

export default function FullPlayer() {
  const p = usePlayer();
  const [viz, setViz] = useState(null);
  const gal = viz === "viz_galaxy";
  const ui = useRef(new Animated.Value(1)).current;
  const dark = useRef(new Animated.Value(0)).current;
  const [hid, setHid] = useState(false);
  const idle = useRef(null);
  const wake = () => {
    if (!gal) return;
    clearTimeout(idle.current);
    setHid(false);
    Animated.parallel([
      Animated.timing(ui, { toValue: 1, duration: 350, useNativeDriver: true }),
      Animated.timing(dark, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
    if (p?.playing) idle.current = setTimeout(sleep, 5000);
  };
  const sleep = () => {
    setHid(true);
    Animated.parallel([
      Animated.timing(ui, { toValue: 0, duration: 3000, useNativeDriver: true }),
      Animated.timing(dark, { toValue: 0.9, duration: 4200, useNativeDriver: true }),
    ]).start();
  };
  const spin = useRef(new Animated.Value(0)).current;
  const spinLoop = useRef(null);
  const [liked, setLiked] = useState(false);
  const trackId = p?.track?.id;
  const open = !!p?.fullOpen && !!p?.track;
  useEffect(() => {
    if (!open) return;
    supabase.auth.getSession().then(({ data }) => {
      const uid = data?.session?.user?.id;
      if (!uid) return;
      supabase.from("user_cosmetics").select("viz").eq("user_id", uid).maybeSingle().then(({ data: r }) => setViz(r?.viz || null));
    });
  }, [open]);

  // Yulduzli osmon: bir necha soniya tegilmasa boshqaruv sekin yo'qolib, ekran qorayadi
  useEffect(() => {
    clearTimeout(idle.current);
    if (gal && open && p?.playing) idle.current = setTimeout(sleep, 5000);
    else {
      setHid(false);
      ui.setValue(1);
      dark.setValue(0);
    }
    return () => clearTimeout(idle.current);
    // eslint-disable-next-line
  }, [gal, open, p?.playing]);

  // aylanuvchi muqova
  useEffect(() => {
    if (p?.playing && open) {
      spinLoop.current = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 14000, easing: Easing.linear, useNativeDriver: true }));
      spin.setValue(0);
      spinLoop.current.start();
    } else if (spinLoop.current) spinLoop.current.stop();
    return () => spinLoop.current && spinLoop.current.stop();
  }, [p?.playing, open, spin, trackId]);

  // like holati
  useEffect(() => {
    let live = true;
    setLiked(false);
    if (!trackId) return;
    supabase
      .from("track_likes")
      .select("track_id")
      .eq("track_id", trackId)
      .maybeSingle()
      .then(({ data }) => live && setLiked(!!data), () => {});
    return () => {
      live = false;
    };
  }, [trackId]);

  async function toggleLike() {
    const { data, error } = await supabase.rpc("toggle_track_like", { p_track_id: trackId });
    if (error) return Alert.alert("Xato", error.message);
    if (data?.ok) setLiked(!!data.liked);
  }

  if (!p) return null;
  const t = p.track;
  const c = trackColor(t);
  const rot = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });

  return (
    <Modal visible={open} animationType="slide" transparent onRequestClose={p.closeFull} statusBarTranslucent>
      <View style={st.root} onTouchStart={wake}>
        <FloatOrb size={360} color={c} base={0.45} drift={30} duration={5200} style={{ top: -100, left: -90 }} />
        <FloatOrb size={300} color="#a855f7" base={0.3} drift={26} duration={6400} delay={500} style={{ bottom: 80, right: -100 }} />
        <FloatOrb size={220} color="#22d3ee" base={0.25} drift={22} duration={7000} delay={900} style={{ top: 260, right: -60 }} />

        {gal ? <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#01020a", opacity: dark }]} /> : null}
        <Viz id={viz} color={c} active={!!p.playing} />

        <Animated.View style={{ opacity: ui }} pointerEvents={hid ? "none" : "auto"}>
        <View style={st.top}>
          <Pressable onPress={p.closeFull} hitSlop={12} style={st.round}>
            <Ionicons name="chevron-down" size={24} color="#fff" />
          </Pressable>
          <Text style={st.now}>Hozir ijro etilmoqda</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Pressable onPress={() => t && p.openMenu(t)} hitSlop={12} style={st.round}>
              <Ionicons name="ellipsis-horizontal" size={22} color="#fff" />
            </Pressable>
            <Pressable onPress={toggleLike} hitSlop={12} style={st.round}>
              <Ionicons name={liked ? "heart" : "heart-outline"} size={22} color={liked ? "#ff3048" : "#fff"} />
            </Pressable>
          </View>
        </View>
        </Animated.View>

        {t ? (
          <FadeIn key={t.id} distance={18}>
            <Animated.View style={[st.coverWrap, { opacity: ui }]}>
              <View style={[st.ring, { borderColor: c + "aa", shadowColor: c }]}>
                <Animated.View style={{ transform: [{ rotate: rot }] }}>
                  <Cover track={t} size={230} radius={115} />
                </Animated.View>
                <View style={st.hole} />
              </View>
            </Animated.View>
            <Animated.View style={{ opacity: ui }} pointerEvents={hid ? "none" : "auto"}>
            <Text style={st.title} numberOfLines={2}>{t.title}</Text>
            <Text style={st.artist} numberOfLines={1} onPress={() => { p.closeFull(); setTimeout(() => openArtist(t.artist), 300); }}>{t.artist}{t.album ? ` • ${t.album}` : ""}</Text>
            </Animated.View>
          </FadeIn>
        ) : null}

        <Animated.View style={{ opacity: ui }} pointerEvents={hid ? "none" : "auto"}>
        <Equalizer color={c} active={!!p.playing} />
        {p.error ? <Text style={st.err}>{p.error}</Text> : null}

        <View style={{ paddingHorizontal: 26 }}>
          <SeekBar position={p.position} duration={p.duration} color={c} onSeek={p.seek} />
        </View>

        <View style={st.ctrl}>
          <Pressable onPress={p.toggleShuffle} hitSlop={10}>
            <Ionicons name="shuffle" size={24} color={p.shuffle ? c : "#9a9dab"} />
          </Pressable>
          <PressScale onPress={p.prev} scaleTo={0.85}>
            <Ionicons name="play-skip-back" size={32} color="#fff" />
          </PressScale>
          <PressScale onPress={p.toggle} scaleTo={0.9}>
            <View style={[st.big, { backgroundColor: c, shadowColor: c }]}>
              <Ionicons name={p.loading ? "hourglass" : p.playing ? "pause" : "play"} size={34} color="#fff" style={!p.playing && !p.loading ? { marginLeft: 4 } : null} />
            </View>
          </PressScale>
          <PressScale onPress={p.next} scaleTo={0.85}>
            <Ionicons name="play-skip-forward" size={32} color="#fff" />
          </PressScale>
          <Pressable onPress={p.cycleRepeat} hitSlop={10}>
            <Ionicons name={p.repeat === "one" ? "repeat" : "repeat"} size={24} color={p.repeat === "off" ? "#9a9dab" : c} />
            {p.repeat === "one" ? <Text style={[st.one, { color: c }]}>1</Text> : null}
          </Pressable>
        </View>

        {t?.credit || t?.license ? (
          <Text style={st.credit} numberOfLines={2}>
            {t.credit || `${t.artist} • ${t.license}`}
          </Text>
        ) : null}
        </Animated.View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#080a12", paddingTop: 48, overflow: "hidden" },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18 },
  round: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#ffffff14", borderWidth: 1, borderColor: "#ffffff26", alignItems: "center", justifyContent: "center" },
  now: { color: "#cfd2dc", fontWeight: "700", fontSize: 13, letterSpacing: 0.5 },
  coverWrap: { alignItems: "center", marginTop: 26 },
  ring: { width: 250, height: 250, borderRadius: 125, borderWidth: 2, alignItems: "center", justifyContent: "center", shadowOpacity: 0.9, shadowRadius: 26, elevation: 14, backgroundColor: "#ffffff0d" },
  hole: { position: "absolute", width: 34, height: 34, borderRadius: 17, backgroundColor: "#080a12", borderWidth: 2, borderColor: "#ffffff30" },
  title: { color: "#fff", fontSize: 24, fontWeight: "900", textAlign: "center", marginTop: 22, paddingHorizontal: 24 },
  artist: { color: "#b5b9c8", fontSize: 15, textAlign: "center", marginTop: 6, paddingHorizontal: 24 },
  eq: { flexDirection: "row", alignItems: "flex-end", justifyContent: "center", height: 54, marginVertical: 14, gap: 4 },
  eqBar: { width: 6, height: 54, borderRadius: 3 },
  err: { color: "#ffb84d", textAlign: "center", fontSize: 12, marginBottom: 8 },
  seekHit: { height: 30, justifyContent: "center" },
  seekTrack: { height: 6, borderRadius: 3, backgroundColor: "#ffffff22", overflow: "hidden" },
  knob: { position: "absolute", width: 16, height: 16, borderRadius: 8, marginLeft: -8, top: 7 },
  timeRow: { flexDirection: "row", justifyContent: "space-between" },
  time: { color: "#9a9dab", fontSize: 12 },
  ctrl: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 30, marginTop: 20 },
  big: { width: 76, height: 76, borderRadius: 38, alignItems: "center", justifyContent: "center", shadowOpacity: 0.8, shadowRadius: 18, elevation: 12 },
  one: { position: "absolute", right: -2, top: -6, fontSize: 10, fontWeight: "900" },
  credit: { color: "#6f7384", fontSize: 11, textAlign: "center", marginTop: 22, paddingHorizontal: 30 },
});
