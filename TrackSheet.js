import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "./src/supabase";
import { Cover } from "./MiniPlayer";
import { fmtTime, trackColor, usePlayer } from "./PlayerContext";

// Qo'shiq menyusi (⋯): playlistga qo'shish va qo'shiq haqida ma'lumot.
export default function TrackSheet() {
  const p = usePlayer();
  const t = p?.menuTrack;
  const [view, setView] = useState("menu"); // menu | add | info
  const [lists, setLists] = useState([]);
  const [inIds, setInIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState(false);

  const loadLists = useCallback(async () => {
    if (!t) return;
    setLoading(true);
    const [a, b] = await Promise.all([
      supabase.from("playlists").select("id,name").order("created_at", { ascending: false }),
      supabase.from("playlist_tracks").select("playlist_id").eq("track_id", t.id),
    ]);
    setLists(a.data || []);
    setInIds((b.data || []).map((r) => r.playlist_id));
    setLoading(false);
  }, [t]);

  useEffect(() => {
    setView("menu");
    setNewName("");
  }, [t?.id]);
  useEffect(() => {
    if (view === "add") loadLists();
  }, [view, loadLists]);

  if (!p) return null;
  const c = trackColor(t);
  const close = p.closeMenu;

  async function addTo(pl) {
    const { count } = await supabase.from("playlist_tracks").select("track_id", { count: "exact", head: true }).eq("playlist_id", pl.id);
    return supabase.from("playlist_tracks").insert({ playlist_id: pl.id, track_id: t.id, position: count || 0 });
  }

  async function toggle(pl) {
    if (busy) return;
    setBusy(true);
    const has = inIds.includes(pl.id);
    const { error } = has
      ? await supabase.from("playlist_tracks").delete().eq("playlist_id", pl.id).eq("track_id", t.id)
      : await addTo(pl);
    setBusy(false);
    if (error) return Alert.alert("Xato", error.message);
    setInIds((l) => (has ? l.filter((x) => x !== pl.id) : [...l, pl.id]));
    p.bumpPlaylists();
  }

  async function create() {
    const name = newName.trim();
    if (!name || busy) return;
    setBusy(true);
    const { data: u } = await supabase.auth.getUser();
    const { data, error } = await supabase.from("playlists").insert({ user_id: u?.user?.id, name: name.slice(0, 40) }).select("id,name").single();
    if (error) {
      setBusy(false);
      return Alert.alert("Xato", error.message);
    }
    const { error: e2 } = await addTo(data);
    setBusy(false);
    if (e2) return Alert.alert("Xato", e2.message);
    setNewName("");
    setLists((l) => [data, ...l]);
    setInIds((l) => [...l, data.id]);
    p.bumpPlaylists();
  }

  const open = (url) => url && Linking.openURL(url).catch(() => Alert.alert("Xato", "Havolani ochib bo'lmadi."));
  const Row = ({ icon, label, onPress, tint }) => (
    <Pressable onPress={onPress} style={st.action}>
      <Ionicons name={icon} size={22} color={tint || "#fff"} />
      <Text style={st.actionTxt}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color="#6f7384" />
    </Pressable>
  );
  const Info = ({ label, value, link }) =>
    value ? (
      <View style={st.infoRow}>
        <Text style={st.infoL}>{label}</Text>
        <Text style={[st.infoV, link && { color: "#7dd3fc", textDecorationLine: "underline" }]} onPress={link ? () => open(link) : undefined}>
          {value}
        </Text>
      </View>
    ) : null;

  return (
    <Modal visible={!!t} transparent animationType="slide" onRequestClose={close} statusBarTranslucent>
      <Pressable style={st.backdrop} onPress={close} />
      {t ? (
        <View style={[st.sheet, { borderColor: c + "88" }]}>
          <View style={st.handle} />
          <View style={st.head}>
            {view !== "menu" ? (
              <Pressable onPress={() => setView("menu")} hitSlop={10} style={{ marginRight: 10 }}>
                <Ionicons name="chevron-back" size={24} color="#fff" />
              </Pressable>
            ) : null}
            <Cover track={t} size={48} radius={12} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={st.title} numberOfLines={1}>{t.title}</Text>
              <Text style={st.artist} numberOfLines={1}>{t.artist}</Text>
            </View>
          </View>

          {view === "menu" ? (
            <View>
              <Row icon="add-circle" label="Playlistga qo'shish" tint={c} onPress={() => setView("add")} />
              <Row icon="information-circle" label="Qo'shiq haqida" onPress={() => setView("info")} />
            </View>
          ) : null}

          {view === "add" ? (
            <View>
              <View style={st.newRow}>
                <TextInput style={st.input} value={newName} onChangeText={setNewName} placeholder="Yangi playlist nomi" placeholderTextColor="#7b8090" maxLength={40} />
                <Pressable onPress={create} style={[st.createBtn, { backgroundColor: newName.trim() ? c : "#ffffff18" }]}>
                  <Ionicons name="add" size={22} color="#fff" />
                </Pressable>
              </View>
              {loading ? <ActivityIndicator color={c} style={{ marginVertical: 20 }} /> : null}
              <ScrollView style={{ maxHeight: 260 }}>
                {!loading && lists.length === 0 ? <Text style={st.empty}>Hali playlist yo'q. Yuqorida yangisini yarating.</Text> : null}
                {lists.map((pl) => {
                  const on = inIds.includes(pl.id);
                  return (
                    <Pressable key={pl.id} onPress={() => toggle(pl)} style={st.action}>
                      <Ionicons name="musical-notes" size={20} color={c} />
                      <Text style={st.actionTxt} numberOfLines={1}>{pl.name}</Text>
                      <Ionicons name={on ? "checkmark-circle" : "ellipse-outline"} size={24} color={on ? "#22c55e" : "#6f7384"} />
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}

          {view === "info" ? (
            <ScrollView style={{ maxHeight: 360 }}>
              <Info label="Qo'shiq" value={t.title} />
              <Info label="Ijrochi" value={t.artist} />
              <Info label="Albom" value={t.album} />
              <Info label="Janr" value={(t.genres || []).join(", ")} />
              <Info label="Davomiyligi" value={t.duration_sec ? fmtTime(t.duration_sec) : ""} />
              <Info label="Tinglangan" value={String(t.play_count ?? 0)} />
              <Info label="Yoqtirgan" value={String(t.like_count ?? 0)} />
              <Info label="Litsenziya" value={t.license} link={t.license_url} />
              <Info label="Muallif yozuvi" value={t.credit} />
              <Info label="Manba" value={t.source_url ? "Sahifani ochish" : ""} link={t.source_url} />
              {!t.license && !t.credit ? <Text style={st.empty}>Qo'shimcha ma'lumot yo'q</Text> : null}
            </ScrollView>
          ) : null}
        </View>
      ) : null}
    </Modal>
  );
}

const st = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "#000000aa" },
  sheet: { backgroundColor: "#12141f", borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1.2, borderBottomWidth: 0, padding: 16, paddingBottom: 30 },
  handle: { alignSelf: "center", width: 42, height: 4, borderRadius: 2, backgroundColor: "#ffffff30", marginBottom: 12 },
  head: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  title: { color: "#fff", fontWeight: "900", fontSize: 16 },
  artist: { color: "#a4a8b6", fontSize: 13, marginTop: 2 },
  action: { flexDirection: "row", alignItems: "center", paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "#ffffff12" },
  actionTxt: { flex: 1, color: "#fff", fontWeight: "700", fontSize: 15, marginLeft: 14 },
  newRow: { flexDirection: "row", alignItems: "center", marginTop: 6, marginBottom: 6 },
  input: { flex: 1, color: "#fff", backgroundColor: "#ffffff10", borderColor: "#ffffff28", borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11 },
  createBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", marginLeft: 10 },
  empty: { color: "#8f94a3", textAlign: "center", marginVertical: 18, lineHeight: 19 },
  infoRow: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#ffffff12" },
  infoL: { color: "#8f94a3", fontSize: 12, marginBottom: 3 },
  infoV: { color: "#fff", fontSize: 15, lineHeight: 21 },
});
