import React, { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "./src/supabase";
import { FadeIn, PressScale } from "./GlassUI";
import { Cover } from "./MiniPlayer";
import { fmtTime, trackColor } from "./PlayerContext";
import { openArtist } from "./artistBus";

export const GENRES = ["Barchasi", "Pop", "Rep", "Rok", "Estrada", "Xalq", "Lo-fi"];

// Nashr qilingan qo'shiqlarni yuklaydi
export function useTracks() {
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const reload = useCallback(async () => {
    const { data, error: e } = await supabase
      .from("tracks")
      .select("*")
      .eq("published", true)
      .order("created_at", { ascending: false })
      .limit(300);
    if (e) setError(e.message);
    else {
      setError("");
      setTracks(data || []);
    }
    setLoading(false);
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  return { tracks, loading, error, reload };
}

// Foydalanuvchi yoqtirgan qo'shiqlar (id to'plami) va like almashtirish
export function useLikes(userId) {
  const [ids, setIds] = useState([]);
  const reload = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase.from("track_likes").select("track_id").eq("user_id", userId);
    setIds((data || []).map((r) => r.track_id));
  }, [userId]);
  useEffect(() => {
    reload();
  }, [reload]);
  const toggle = useCallback(async (trackId) => {
    const was = ids.includes(trackId);
    setIds((l) => (was ? l.filter((x) => x !== trackId) : [...l, trackId]));
    const { data, error } = await supabase.rpc("toggle_track_like", { p_track_id: trackId });
    if (error || !data?.ok) setIds((l) => (was ? [...l, trackId] : l.filter((x) => x !== trackId)));
  }, [ids]);
  return { ids, toggle, reload };
}

// Kvadrat muqovali kartochka (gorizontal ro'yxat uchun)
export function TrackCard({ t, onPress, active, index = 0, darkMode = true }) {
  const c = trackColor(t);
  return (
    <FadeIn delay={Math.min(index, 6) * 70} distance={18}>
      <PressScale onPress={onPress}>
        <View style={[st.card, { borderColor: active ? c : "#ffffff22", backgroundColor: c + "14" }]}>
          <Cover track={t} size={142} radius={16} />
          {active ? (
            <View style={[st.badge, { backgroundColor: c }]}>
              <Ionicons name="volume-high" size={13} color="#fff" />
            </View>
          ) : null}
          <Text style={[st.cTitle, { color: darkMode ? "#fff" : "#111318" }]} numberOfLines={1}>{t.title}</Text>
          <Text style={st.cArtist} numberOfLines={1} onPress={() => openArtist(t.artist)}>{t.artist}</Text>
        </View>
      </PressScale>
    </FadeIn>
  );
}

// Ro'yxat qatori
export function TrackRow({ t, onPress, active, liked, onLike, onMore, right, index = 0, darkMode = true, rank }) {
  const c = trackColor(t);
  return (
    <FadeIn delay={Math.min(index, 8) * 50} distance={14}>
      <PressScale onPress={onPress} scaleTo={0.98}>
        <View style={[st.row, { borderColor: active ? c : "#ffffff1f", backgroundColor: active ? c + "22" : "#ffffff0d" }]}>
          {rank ? <Text style={[st.rank, { color: c }]}>{rank}</Text> : null}
          <Cover track={t} size={52} radius={12} />
          <View style={{ flex: 1, marginHorizontal: 12 }}>
            <Text style={[st.rTitle, { color: darkMode ? "#fff" : "#111318" }]} numberOfLines={1}>{t.title}</Text>
            <Text style={st.cArtist} numberOfLines={1}>
              <Text onPress={() => openArtist(t.artist)}>{t.artist}</Text>{t.duration_sec ? ` • ${fmtTime(t.duration_sec)}` : ""}
            </Text>
          </View>
          {active ? <Ionicons name="volume-high" size={18} color={c} style={{ marginRight: 10 }} /> : null}
          {right || null}
          {onLike ? (
            <Pressable onPress={onLike} hitSlop={10}>
              <Ionicons name={liked ? "heart" : "heart-outline"} size={22} color={liked ? "#ff3048" : "#9a9dab"} />
            </Pressable>
          ) : null}
          {onMore ? (
            <Pressable onPress={onMore} hitSlop={10} style={{ marginLeft: 12 }}>
              <Ionicons name="ellipsis-vertical" size={20} color="#9a9dab" />
            </Pressable>
          ) : null}
        </View>
      </PressScale>
    </FadeIn>
  );
}

const st = StyleSheet.create({
  card: { width: 158, padding: 8, marginRight: 12, borderRadius: 20, borderWidth: 1.2 },
  badge: { position: "absolute", top: 14, right: 14, width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  cTitle: { fontWeight: "800", fontSize: 14, marginTop: 8 },
  cArtist: { color: "#a4a8b6", fontSize: 12, marginTop: 2 },
  row: { flexDirection: "row", alignItems: "center", padding: 8, marginHorizontal: 14, marginBottom: 10, borderRadius: 18, borderWidth: 1.2 },
  rank: { width: 26, textAlign: "center", fontWeight: "900", fontSize: 16 },
  rTitle: { fontWeight: "800", fontSize: 15 },
});
