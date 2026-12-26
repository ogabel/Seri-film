import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Keyboard, Modal, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "./src/supabase";
import { FadeIn, GlassCard, PressScale, RED } from "./GlassUI";
import { AvatarFrame, FxName } from "./Cosmetics";
import { useRoom } from "./RoomProvider";

// "Xona" tabi: barcha ochiq xonalar ro'yxati, yangi xona ochish
export default function RoomsTab({ user }) {
  const [rooms, setRooms] = useState(null);
  const [busy, setBusy] = useState(false);
  const rm = useRoom();
  const [ask, setAsk] = useState(null); // parol so'ralayotgan xona
  const [pwd, setPwd] = useState("");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");

  const load = useCallback(async () => {
    const { data } = await supabase.rpc("rooms_list");
    setRooms(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [load]);

  const pause = (ms) => new Promise((res) => setTimeout(res, ms));

  async function enter(r, password) {
    if (busy) return;
    if (rm.active) {
      if (rm.active.id === r.id) return rm.open();
      return Alert.alert("Avval joriy xonadan chiqing", "Boshqa xonaga kirish uchun xonangizdagi ⋯ tugmasidan «Chiqish»ni bosing.");
    }
    if (r.members >= 10) return Alert.alert("Xona to'lgan", "Bu xonada 10 kishi bor.");
    if (r.has_password && password === undefined) {
      setPwd("");
      return setAsk(r);
    }
    setBusy(true);
    const { data, error } = await supabase.rpc("room_join", { p_room: r.id, p_password: password ?? null });
    setBusy(false);
    if (error || !data?.ok) return Alert.alert("Kirib bo'lmadi", error?.message || data?.error || "");
    setAsk(null);
    Keyboard.dismiss();
    await pause(350);
    rm.begin(r.id, data, user?.id);
    load();
  }

  async function create() {
    if (busy) return;
    if (rm.active) {
      setCreating(false);
      return Alert.alert("Sizda xona bor", "Yangi xona ochish uchun avval joriy xonadan chiqing.");
    }
    setBusy(true);
    const { data, error } = await supabase.rpc("room_create", { p_name: name });
    setBusy(false);
    if (error || !data?.ok) return Alert.alert("Xato", error?.message || data?.error || "");
    setCreating(false);
    setName("");
    Keyboard.dismiss();
    await pause(350);
    rm.begin(data.room.id, data, user?.id);
    load();
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={st.head}>
        <View style={{ flex: 1 }}>
          <Text style={st.h}>🎧 Birga tinglash</Text>
          <Text style={st.sub}>Xonaga kiring yoki o'zingiznikini oching (10 kishigacha)</Text>
        </View>
        <PressScale onPress={() => (rm.active ? Alert.alert("Sizda xona bor", "Yangi xona ochish uchun avval joriy xonadan chiqing.") : setCreating(true))}>
          <View style={st.add}>
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={st.addT}>Xona</Text>
          </View>
        </PressScale>
      </View>

      {rooms === null ? (
        <ActivityIndicator color={RED} style={{ marginTop: 30 }} />
      ) : (
        <FlatList
          data={rooms}
          keyExtractor={(r) => r.id}
          contentContainerStyle={{ padding: 14, paddingBottom: 140 }}
          refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={RED} />}
          ListEmptyComponent={<Text style={st.empty}>Hozircha xona yo'q. Birinchi bo'lib oching! 🎶</Text>}
          renderItem={({ item: r, index }) => (
            <FadeIn delay={Math.min(index, 6) * 60} distance={12}>
              <PressScale onPress={() => enter(r)}>
                <GlassCard style={{ padding: 14, marginBottom: 12 }}>
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <AvatarFrame uri={r.host_avatar} size={46} pad={14} frame={r.host_frame} letter={(r.host?.[0] || "?").toUpperCase()} />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={st.rn} numberOfLines={1}>{r.has_password ? "🔒 " : ""}{r.name}</Text>
                      <View style={{ flexDirection: "row", alignItems: "center" }}>
                        <Text style={st.host}>👑 </Text>
                        <FxName text={r.host || "?"} fx={r.host_fx} size={12} badge={r.host_badge} />
                      </View>
                    </View>
                    <View style={[st.count, r.members >= 10 && { borderColor: "#ff6b6b" }]}>
                      <Ionicons name="people" size={14} color={r.members >= 10 ? "#ff6b6b" : "#22d3ee"} />
                      <Text style={[st.countT, r.members >= 10 && { color: "#ff6b6b" }]}>{r.members}/10</Text>
                    </View>
                  </View>
                  <View style={st.np}>
                    <Ionicons name={r.is_playing ? "musical-notes" : "pause"} size={14} color={r.is_playing ? RED : "#8a8fa3"} />
                    <Text style={st.npT} numberOfLines={1}>
                      {r.track_title ? `${r.track_title} — ${r.track_artist}` : "Hozircha qo'shiq tanlanmagan"}
                    </Text>
                    {r.mine ? <Text style={st.mine}>siz shu yerdasiz</Text> : null}
                  </View>
                </GlassCard>
              </PressScale>
            </FadeIn>
          )}
        />
      )}

      <Modal visible={creating} transparent animationType="fade" onRequestClose={() => setCreating(false)}>
        <Pressable style={st.back} onPress={() => setCreating(false)}>
          <Pressable style={st.box} onPress={() => {}}>
            <Text style={st.h}>Yangi xona</Text>
            <TextInput style={st.in} value={name} onChangeText={setName} placeholder="Xona nomi (2–30 belgi)" placeholderTextColor="#8a8fa3" maxLength={30} autoFocus />
            <PressScale onPress={create}>
              <View style={[st.go, busy && { opacity: 0.5 }]}><Text style={st.goT}>Ochish</Text></View>
            </PressScale>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={!!ask} transparent animationType="fade" onRequestClose={() => setAsk(null)}>
        <Pressable style={st.back} onPress={() => setAsk(null)}>
          <Pressable style={st.box} onPress={() => {}}>
            <Text style={st.h}>🔒 Parol kerak</Text>
            <TextInput style={st.in} value={pwd} onChangeText={setPwd} placeholder="Xona paroli" placeholderTextColor="#8a8fa3" maxLength={20} autoFocus autoCapitalize="none" />
            <PressScale onPress={() => ask && enter(ask, pwd)}>
              <View style={[st.go, busy && { opacity: 0.5 }]}><Text style={st.goT}>Kirish</Text></View>
            </PressScale>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: 10, paddingBottom: 6 },
  h: { color: "#fff", fontSize: 21, fontWeight: "900" },
  sub: { color: "#a4a8b6", fontSize: 12, marginTop: 2 },
  add: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: RED, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  addT: { color: "#fff", fontWeight: "800" },
  empty: { color: "#a4a8b6", textAlign: "center", marginTop: 40 },
  rn: { color: "#fff", fontWeight: "900", fontSize: 16 },
  host: { color: "#ffc233", fontSize: 12 },
  count: { flexDirection: "row", alignItems: "center", gap: 4, borderWidth: 1, borderColor: "#22d3ee66", borderRadius: 12, paddingHorizontal: 9, paddingVertical: 5 },
  countT: { color: "#22d3ee", fontWeight: "800", fontSize: 12 },
  np: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: "#ffffff14" },
  npT: { color: "#c8ccd8", fontSize: 12, flex: 1 },
  mine: { color: "#22c55e", fontSize: 11, fontWeight: "800" },
  back: { flex: 1, backgroundColor: "#000000aa", justifyContent: "center", padding: 24 },
  box: { backgroundColor: "#12101e", borderRadius: 22, padding: 18, borderWidth: 1, borderColor: "#ffffff22" },
  in: { color: "#fff", borderWidth: 1, borderColor: "#ffffff30", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, marginTop: 14, backgroundColor: "#00000040" },
  go: { marginTop: 14, backgroundColor: RED, borderRadius: 16, paddingVertical: 13, alignItems: "center" },
  goT: { color: "#fff", fontWeight: "900", fontSize: 15 },
});
