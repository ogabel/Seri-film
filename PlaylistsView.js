import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "./src/supabase";
import { FadeIn, PressScale, RED } from "./GlassUI";
import { usePlayer } from "./PlayerContext";
import { Cover } from "./MiniPlayer";
import { TrackRow } from "./MusicParts";

// Sevimlilar -> Playlistlar: ro'yxat, yangi yaratish, ichini ko'rish, tinglash, o'chirish.
export default function PlaylistsView({ darkMode = true }) {
  const p = usePlayer();
  const [lists, setLists] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [open, setOpen] = useState(null); // ochilgan playlist
  const [tracks, setTracks] = useState([]);
  const [tLoading, setTLoading] = useState(false);
  const tick = p?.plTick;
  const textCol = darkMode ? "#fff" : "#111318";

  const load = useCallback(async () => {
    const [a, b] = await Promise.all([
      supabase.from("playlists").select("id,name,created_at").order("created_at", { ascending: false }),
      supabase.from("playlist_tracks").select("playlist_id"),
    ]);
    const c = {};
    (b.data || []).forEach((r) => (c[r.playlist_id] = (c[r.playlist_id] || 0) + 1));
    setLists(a.data || []);
    setCounts(c);
    setLoading(false);
  }, []);

  const loadTracks = useCallback(async (pl) => {
    setTLoading(true);
    const { data: links } = await supabase.from("playlist_tracks").select("track_id,position").eq("playlist_id", pl.id).order("position");
    const ids = (links || []).map((r) => r.track_id);
    if (!ids.length) {
      setTracks([]);
      setTLoading(false);
      return;
    }
    const { data } = await supabase.from("tracks").select("*").in("id", ids).eq("published", true);
    const by = {};
    (data || []).forEach((x) => (by[x.id] = x));
    setTracks(ids.map((id) => by[id]).filter(Boolean));
    setTLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load, tick]);
  useEffect(() => {
    if (open) loadTracks(open);
  }, [open, loadTracks, tick]);

  async function create() {
    const n = name.trim();
    if (!n) return;
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("playlists").insert({ user_id: u?.user?.id, name: n.slice(0, 40) });
    if (error) return Alert.alert("Xato", error.message);
    setName("");
    load();
  }

  function removePlaylist(pl) {
    Alert.alert("O'chirish", `"${pl.name}" playlisti o'chirilsinmi?`, [
      { text: "Yo'q", style: "cancel" },
      {
        text: "O'chirish",
        style: "destructive",
        onPress: async () => {
          const { error } = await supabase.from("playlists").delete().eq("id", pl.id);
          if (error) return Alert.alert("Xato", error.message);
          setOpen(null);
          load();
        },
      },
    ]);
  }

  async function removeTrack(t) {
    const { error } = await supabase.from("playlist_tracks").delete().eq("playlist_id", open.id).eq("track_id", t.id);
    if (error) return Alert.alert("Xato", error.message);
    setTracks((l) => l.filter((x) => x.id !== t.id));
    load();
  }

  if (open) {
    return (
      <View>
        <View style={{ flexDirection: "row", alignItems: "center", marginHorizontal: 14, marginBottom: 12 }}>
          <Pressable onPress={() => setOpen(null)} hitSlop={10} style={{ marginRight: 10 }}>
            <Ionicons name="chevron-back" size={26} color={textCol} />
          </Pressable>
          <Text style={{ flex: 1, color: textCol, fontSize: 20, fontWeight: "900" }} numberOfLines={1}>{open.name}</Text>
          <Pressable onPress={() => removePlaylist(open)} hitSlop={10}>
            <Ionicons name="trash-outline" size={22} color="#ff6b7a" />
          </Pressable>
        </View>
        {tracks.length > 0 ? (
          <PressScale onPress={() => p?.playTrack(tracks[0], tracks)}>
            <View style={{ marginHorizontal: 14, marginBottom: 14, paddingVertical: 13, borderRadius: 18, borderWidth: 1.4, borderColor: RED, backgroundColor: RED + "33", flexDirection: "row", alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="play" size={20} color="#fff" />
              <Text style={{ color: "#fff", fontWeight: "900", marginLeft: 8 }}>Hammasini tinglash ({tracks.length})</Text>
            </View>
          </PressScale>
        ) : null}
        {tLoading ? <ActivityIndicator color={RED} style={{ marginTop: 20 }} /> : null}
        {!tLoading && tracks.length === 0 ? (
          <Text style={{ color: "#a4a8b6", textAlign: "center", marginTop: 24, paddingHorizontal: 30, lineHeight: 20 }}>
            Playlist bo'sh. Istalgan qo'shiqdagi ⋯ tugmasini bosib, shu yerga qo'shing.
          </Text>
        ) : null}
        {tracks.map((t, i) => (
          <TrackRow
            key={t.id}
            t={t}
            index={i}
            darkMode={darkMode}
            active={p?.track?.id === t.id}
            onPress={() => p?.playTrack(t, tracks)}
            right={
              <Pressable onPress={() => removeTrack(t)} hitSlop={10}>
                <Ionicons name="remove-circle-outline" size={22} color="#ff6b7a" />
              </Pressable>
            }
          />
        ))}
      </View>
    );
  }

  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "center", marginHorizontal: 14, marginBottom: 12 }}>
        <TextInput
          style={{ flex: 1, color: "#fff", backgroundColor: "#ffffff10", borderColor: "#ffffff28", borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11 }}
          value={name}
          onChangeText={setName}
          placeholder="Yangi playlist nomi"
          placeholderTextColor="#7b8090"
          maxLength={40}
        />
        <Pressable onPress={create} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: name.trim() ? RED : "#ffffff18", alignItems: "center", justifyContent: "center", marginLeft: 10 }}>
          <Ionicons name="add" size={24} color="#fff" />
        </Pressable>
      </View>
      {loading ? <ActivityIndicator color={RED} style={{ marginTop: 24 }} /> : null}
      {!loading && lists.length === 0 ? (
        <Text style={{ color: "#a4a8b6", textAlign: "center", marginTop: 24, paddingHorizontal: 30, lineHeight: 20 }}>
          Hali playlist yo'q. Nom yozib + tugmasini bosing.
        </Text>
      ) : null}
      {lists.map((pl, i) => (
        <FadeIn key={pl.id} delay={Math.min(i, 6) * 50} distance={14}>
          <PressScale onPress={() => setOpen(pl)} scaleTo={0.98}>
            <View style={{ flexDirection: "row", alignItems: "center", padding: 12, marginHorizontal: 14, marginBottom: 10, borderRadius: 18, borderWidth: 1.2, borderColor: "#ffffff1f", backgroundColor: "#ffffff0d" }}>
              <Cover track={{ title: pl.name, artist: "" }} size={52} radius={12} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ color: textCol, fontWeight: "800", fontSize: 15 }} numberOfLines={1}>{pl.name}</Text>
                <Text style={{ color: "#a4a8b6", fontSize: 12, marginTop: 2 }}>{counts[pl.id] || 0} ta qo'shiq</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#6f7384" />
            </View>
          </PressScale>
        </FadeIn>
      ))}
    </View>
  );
}
