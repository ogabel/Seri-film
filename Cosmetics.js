import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, Image, StyleSheet, Text, View } from "react-native";
import { supabase } from "./src/supabase";
import { FloatOrb } from "./GlassUI";

// Almaz bilan olinadigan bezaklar: avatar ramkasi, nik effekti, orqa fon.
// Barcha animatsiyalar faqat react-native Animated (yangi build shart emas).

export const BG_COLORS = {
  bg_aurora: ["#22c55e", "#22d3ee", "#a855f7"],
  bg_waves: ["#3b82f6", "#22d3ee", "#6366f1"],
  bg_galaxy: ["#a855f7", "#3b82f6", "#ec4899"],
  bg_fire: ["#ff3048", "#ff7a18", "#ffc233"],
};

const NAME_FX = {
  fx_glow: { colors: ["#ffffff", "#7dd3fc", "#ffffff"], shadow: "#38bdf8", ms: 1800 },
  fx_fire: { colors: ["#ff3048", "#ff9a00", "#ffd24a", "#ff3048"], shadow: "#ff7a18", ms: 1400 },
  fx_rainbow: { colors: ["#ff3048", "#ffc233", "#22c55e", "#22d3ee", "#a855f7", "#ff3048"], shadow: "#ffffff", ms: 3200 },
  fx_gold: { colors: ["#ffc233", "#fff2b0", "#ffc233"], shadow: "#ffc233", ms: 2200 },
};

// frame: [4 ta burchak rangi, qalinlik, aylanish ms, nur rangi, puls ms]
const FRAMES = {
  frame_neon: { ring: ["#22d3ee", "#22d3ee", "#a855f7", "#a855f7"], w: 3, spin: 0, glow: "#22d3ee", pulse: 1200 },
  frame_ice: { ring: ["#e0f7ff", "#7dd3fc", "#e0f7ff", "#7dd3fc"], w: 3, spin: 9000, glow: "#7dd3fc", pulse: 1800 },
  frame_fire: { ring: ["#ff3048", "#ff9a00", "#ffd24a", "#ff3048"], w: 4, spin: 3500, glow: "#ff7a18", pulse: 700 },
  frame_rainbow: { ring: ["#ff3048", "#22c55e", "#3b82f6", "#ffc233"], w: 4, spin: 2600, glow: "#a855f7", pulse: 1500 },
  frame_gold: { ring: ["#ffc233", "#fff2b0", "#ffc233", "#b8860b"], w: 4, spin: 4200, glow: "#ffc233", pulse: 1600 },
};

function useLoop(ms, native = true, yoyo = false) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!ms) return undefined;
    const step = (to) => Animated.timing(v, { toValue: to, duration: ms, easing: yoyo ? Easing.inOut(Easing.quad) : Easing.linear, useNativeDriver: native });
    const loop = Animated.loop(yoyo ? Animated.sequence([step(1), step(0)]) : step(1));
    v.setValue(0);
    loop.start();
    return () => loop.stop();
  }, [ms, native, yoyo, v]);
  return v;
}

export function AvatarFrame({ uri, size = 100, frame, letter = "?", pad = 22 }) {
  const f = FRAMES[frame];
  const spin = useLoop(f ? f.spin : 0);
  const pulse = useLoop(f ? f.pulse : 0, true, true);
  const box = size + pad;
  const ring = size + Math.round(pad * 0.45);
  const rot = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  const sc = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.12] });
  const op = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.75] });
  return (
    <View style={{ width: box, height: box, alignItems: "center", justifyContent: "center" }}>
      {f ? (
        <>
          <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: box / 2, backgroundColor: f.glow, opacity: op, transform: [{ scale: sc }] }]} />
          <Animated.View
            style={{
              position: "absolute",
              width: ring,
              height: ring,
              borderRadius: ring / 2,
              borderWidth: f.w,
              borderTopColor: f.ring[0],
              borderRightColor: f.ring[1],
              borderBottomColor: f.ring[2],
              borderLeftColor: f.ring[3],
              transform: [{ rotate: rot }],
            }}
          />
        </>
      ) : null}
      {uri ? (
        <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: "#ffffff18" }} />
      ) : (
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: "#ffffff18", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#ffffff30" }}>
          <Text style={{ color: "#fff", fontSize: size * 0.42, fontWeight: "900" }}>{letter}</Text>
        </View>
      )}
    </View>
  );
}

const BADGES = {
  owner: { t: "👑 EGA", c: "#ffc233" },
  admin: { t: "ADMIN", c: "#ff3b4e" },
  mod: { t: "MOD", c: "#22d3ee" },
};

export function RoleBadge({ badge, size = 10 }) {
  const b = BADGES[badge];
  if (!b) return null;
  return (
    <View style={{ borderWidth: 1, borderColor: b.c, backgroundColor: b.c + "28", borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 }}>
      <Text style={{ color: b.c, fontSize: size, fontWeight: "900", letterSpacing: 0.5 }}>{b.t}</Text>
    </View>
  );
}

export function StreakFlame({ n, size = 10 }) {
  const v = Number(n) || 0;
  if (v < 1) return null;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#ff8a1f", backgroundColor: "#ff8a1f28", borderRadius: 8, paddingHorizontal: 5, paddingVertical: 1 }}>
      <Text style={{ fontSize: size + 1 }}>🔥</Text>
      <Text style={{ color: "#ffb04d", fontSize: size, fontWeight: "900", marginLeft: 2 }}>{v}</Text>
    </View>
  );
}

export function FxName({ text, fx, size = 22, style, badge, streak }) {
  const hasExtra = !!BADGES[badge] || Number(streak) > 0;
  const name = <FxText text={text} fx={fx} size={size} style={hasExtra ? null : style} />;
  if (!hasExtra) return name;
  const small = Math.max(9, Math.round(size * 0.45));
  return (
    <View style={[{ flexDirection: "row", alignItems: "center", gap: 7, flexWrap: "wrap" }, style]}>
      {name}
      <RoleBadge badge={badge} size={small} />
      <StreakFlame n={streak} size={small} />
    </View>
  );
}

function FxText({ text, fx, size, style }) {
  const cfg = NAME_FX[fx];
  const v = useLoop(cfg ? cfg.ms : 0, false);
  const base = { fontSize: size, fontWeight: "900", color: "#fff" };
  if (!cfg) return <Text style={[base, style]}>{text}</Text>;
  const n = cfg.colors.length;
  const color = v.interpolate({ inputRange: cfg.colors.map((_, i) => i / (n - 1)), outputRange: cfg.colors });
  return (
    <Animated.Text
      style={[base, { color, textShadowColor: cfg.shadow, textShadowRadius: 12, textShadowOffset: { width: 0, height: 0 } }, style]}
    >
      {text}
    </Animated.Text>
  );
}

export function ProfileBackground({ bg, compact = false }) {
  const c = BG_COLORS[bg];
  if (!c) return null;
  const k = compact ? 0.35 : 1;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}>
      <FloatOrb size={320 * k} color={c[0]} base={0.55} drift={40 * k} duration={4600} style={{ top: -80 * k, left: -90 * k }} />
      <FloatOrb size={280 * k} color={c[1]} base={0.5} drift={36 * k} duration={5600} delay={400} style={{ top: 160 * k, right: -90 * k }} />
      <FloatOrb size={300 * k} color={c[2]} base={0.45} drift={44 * k} duration={6600} delay={800} style={{ bottom: -90 * k, left: 10 * k }} />
    </View>
  );
}

// Almaz balansi, bezaklar ro'yxati, egalik qilinganlar va kiyib olinganlar
export function useCosmetics(userId) {
  const [state, setState] = useState({ balance: 0, items: [], owned: [], packs: [], fx: {}, loading: true });
  const reload = useCallback(async () => {
    if (!userId) return;
    const [d, it, ow, pk, cs] = await Promise.all([
      supabase.from("user_diamonds").select("balance").eq("user_id", userId).maybeSingle(),
      supabase.from("shop_items").select("*").eq("active", true).order("sort"),
      supabase.from("user_items").select("item_id").eq("user_id", userId),
      supabase.from("diamond_packs").select("*").order("sort"),
      supabase.from("user_cosmetics").select("*").eq("user_id", userId).maybeSingle(),
    ]);
    setState({
      balance: d.data?.balance || 0,
      items: it.data || [],
      owned: (ow.data || []).map((r) => r.item_id),
      packs: pk.data || [],
      fx: cs.data || {},
      error: it.error?.message || "",
      loading: false,
    });
  }, [userId]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { ...state, reload };
}
