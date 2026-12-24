import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Image, Modal, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "./src/supabase";
import { FadeIn, FloatOrb, PressScale, RED } from "./GlassUI";
import { Cover } from "./MiniPlayer";
import { usePlayer, trackColor } from "./PlayerContext";
import { TrackRow, useLikes, useTracks } from "./MusicParts";
import { artistKey, setArtistHandler } from "./artistBus";

// Ijrochi sahifasi: qo'shiqlari, follow, hammasini ijro etish
export default function ArtistSheet() {
  const p = usePlayer();
  const [name, setName] = useState(null);
  const [uid, setUid] = useState(null);
  const [info, setInfo] = useState({ followers: 0, i_follow: false, photo_url: null });
  const [owner, setOwner] = useState(false);
  const [upBusy, setUpBusy] = useState(false);
  const { tracks, reload } = useTracks();
  const { ids, toggle } = useLikes(uid);

  useEffect(() => {
    setArtistHandler((n) => setName(n));
    return () => setArtistHandler(null);
  }, []);

  const loadInfo = useCallback(async (n) => {
    const { data } = await supabase.rpc("artist_info", { p_artist: n });
    if (data?.ok) setInfo((i) => ({ ...i, followers: data.followers, i_follow: data.i_follow, photo_url: data.photo_url || null }));
  }, []);

  useEffect(() => {
    if (!name) return;
    setInfo({ followers: 0, i_follow: false, photo_url: null });
    reload();
    supabase.rpc("my_badge").then(({ data }) => setOwner(data === "owner"));
    loadInfo(name);
    supabase.auth.getSession().then(({ data }) => setUid(data?.session?.user?.id || null));
  }, [name, reload, loadInfo]);

  const list = useMemo(() => (name ? tracks.filter((t) => artistKey(t.artist) === artistKey(name)) : []), [tracks, name]);
  const shown = list[0]?.artist || name;
  const c = list[0] ? trackColor(list[0]) : RED;
  const plays = list.reduce((s, t) => s + (t.play_count || 0), 0);

  async function follow() {
    const was = info.i_follow;
    setInfo((i) => ({ ...i, followers: Math.max(0, i.followers + (was ? -1 : 1)), i_follow: !was }));
    const { data, error } = await supabase.rpc("toggle_artist_follow", { p_artist: name });
    if (error || !data?.ok) setInfo((i) => ({ ...i, followers: Math.max(0, i.followers + (was ? 1 : -1)), i_follow: was }));
    else setInfo((i) => ({ ...i, followers: data.followers, i_follow: data.following }));
  }

  // Faqat ilova egasi: ijrochi rasmini yuklash
  async function pickPhoto() {
    if (upBusy) return;
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return Alert.alert("Ruxsat kerak", "Galereyaga kirishga ruxsat bering.");
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8, allowsEditing: true, aspect: [1, 1] });
      if (res.canceled || !res.assets?.[0]?.uri) return;
      setUpBusy(true);
      const a = res.assets[0];
      const blob = await (await fetch(a.uri)).blob();
      const ext = ((a.uri.split("?")[0].split(".").pop() || "jpg").toLowerCase()).slice(0, 5);
      const path = `artists/${Date.now()}.${ext}`;
      const up = await supabase.storage.from("music").upload(path, blob, { contentType: a.mimeType || blob.type || undefined, upsert: false });
      if (up.error) throw up.error;
      const url = supabase.storage.from("music").getPublicUrl(path).data.publicUrl;
      const { data, error } = await supabase.rpc("set_artist_photo", { p_artist: name, p_url: url });
      if (error || !data?.ok) throw new Error(error?.message || data?.error || "Saqlanmadi");
      setInfo((i) => ({ ...i, photo_url: url }));
    } catch (e) {
      Alert.alert("Rasm yuklanmadi", String(e.message || e));
    } finally {
      setUpBusy(false);
    }
  }

  return (
    <Modal visible={!!name} animationType="slide" onRequestClose={() => setName(null)} statusBarTranslucent>
      <View style={st.root}>
        <StatusBar barStyle="light-content" />
        <FloatOrb size={320} color={c} base={0.5} drift={30} duration={5000} style={{ top: -100, left: -90 }} />
        <FloatOrb size={240} color="#a855f7" base={0.35} drift={24} duration={6200} delay={400} style={{ top: 120, right: -90 }} />
        <ScrollView contentContainerStyle={{ paddingTop: 54, paddingBottom: 60 }}>
          <Pressable onPress={() => setName(null)} hitSlop={12} style={st.back}>
            <Ionicons name="chevron-down" size={24} color="#fff" />
          </Pressable>
          <FadeIn>
            <View style={{ alignItems: "center", marginTop: 6 }}>
              <View style={[st.ring, { borderColor: c }]}>
                {info.photo_url ? (
                  <Image source={{ uri: info.photo_url }} style={{ width: 132, height: 132, borderRadius: 66, backgroundColor: c + "55" }} />
                ) : list[0] ? (
                  <Cover track={list[0]} size={132} radius={66} />
                ) : (
                  <View style={{ width: 132, height: 132 }} />
                )}
                {owner ? (
                  <Pressable onPress={pickPhoto} style={st.cam}>
                    {upBusy ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="camera" size={16} color="#fff" />}
                  </Pressable>
                ) : null}
              </View>
              <Text style={st.name} numberOfLines={2}>{shown}</Text>
              <Text style={st.meta}>
                {list.length} ta qo'shiq • {plays} tinglash • {info.followers} kuzatuvchi
              </Text>
              <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
                <PressScale onPress={follow}>
                  <View style={[st.btn, info.i_follow ? st.btnOff : { backgroundColor: RED, borderColor: RED }]}>
                    <Ionicons name={info.i_follow ? "checkmark" : "add"} size={18} color="#fff" />
                    <Text style={st.btnT}>{info.i_follow ? "Kuzatilmoqda" : "Kuzatish"}</Text>
                  </View>
                </PressScale>
                <PressScale onPress={() => list[0] && p?.playTrack(list[0], list)}>
                  <View style={[st.btn, st.btnOff]}>
                    <Ionicons name="play" size={16} color="#fff" />
                    <Text style={st.btnT}>Ijro etish</Text>
                  </View>
                </PressScale>
              </View>
            </View>
          </FadeIn>
          <Text style={st.h}>Qo'shiqlar</Text>
          {list.length === 0 ? <Text style={st.meta}>Qo'shiq topilmadi</Text> : null}
          {list.map((t, i) => (
            <TrackRow
              key={t.id}
              t={t}
              index={i}
              active={p?.track?.id === t.id}
              liked={ids.includes(t.id)}
              onLike={() => toggle(t.id)}
              onMore={() => p?.openMenu(t)}
              onPress={() => p?.playTrack(t, list)}
            />
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#080a12" },
  back: { position: "absolute", top: 50, left: 14, zIndex: 5, width: 40, height: 40, borderRadius: 20, backgroundColor: "#ffffff18", alignItems: "center", justifyContent: "center" },
  ring: { borderWidth: 3, borderRadius: 80, padding: 4, marginTop: 18 },
  cam: { position: "absolute", right: 0, bottom: 4, width: 36, height: 36, borderRadius: 18, backgroundColor: RED, borderWidth: 2, borderColor: "#080a12", alignItems: "center", justifyContent: "center" },
  name: { color: "#fff", fontSize: 28, fontWeight: "900", marginTop: 14, textAlign: "center", paddingHorizontal: 24 },
  meta: { color: "#a4a8b6", fontSize: 13, marginTop: 6, textAlign: "center" },
  btn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 18, borderWidth: 1.2 },
  btnOff: { backgroundColor: "#ffffff14", borderColor: "#ffffff40" },
  btnT: { color: "#fff", fontWeight: "800", fontSize: 14 },
  h: { color: "#fff", fontSize: 19, fontWeight: "900", marginHorizontal: 14, marginTop: 26, marginBottom: 10 },
});
