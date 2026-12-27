import React, { useEffect, useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "./src/supabase";
import { FadeIn, FloatOrb, RED } from "./GlassUI";
import { AvatarFrame, FxName } from "./Cosmetics";
import RegionMap from "./RegionMap";

const MEDAL = ["#ffc233", "#cfd5e1", "#cd7f32"];

// Reyting: eng ko'p qo'shiq tinglaganlar (hafta / hamma vaqt)
export default function Leaderboard({ visible, onClose, onOpen }) {
  const [period, setPeriod] = useState("week");
  const [rows, setRows] = useState(null);
  const [me, setMe] = useState(null);
  const [regions, setRegions] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setRows(null);
    supabase.rpc("leaderboard", { p_period: period }).then(({ data }) => setRows(data || []));
    supabase.auth.getUser().then(({ data }) => setMe(data?.user?.id || null));
  }, [visible, period]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={st.root}>
        <FloatOrb size={300} color="#ffc233" base={0.3} drift={28} duration={5200} style={{ top: -90, right: -80 }} />
        <FloatOrb size={260} color={RED} base={0.3} drift={24} duration={6400} delay={400} style={{ bottom: -50, left: -70 }} />
        <View style={st.top}>
          <Pressable onPress={onClose} hitSlop={12} style={st.round}>
            <Ionicons name="chevron-down" size={24} color="#fff" />
          </Pressable>
          <Text style={st.title}>Reyting</Text>
          <Pressable onPress={() => setRegions(true)} hitSlop={12} style={st.round}>
            <Ionicons name="map" size={20} color="#fff" />
          </Pressable>
        </View>
        <View style={st.tabs}>
          {[["week", "Shu hafta"], ["all", "Hamma vaqt"]].map(([k, l]) => (
            <Pressable key={k} onPress={() => setPeriod(k)} style={[st.tab, period === k && { backgroundColor: RED + "44", borderColor: RED }]}>
              <Text style={st.tabTxt}>{l}</Text>
            </Pressable>
          ))}
        </View>
        <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 60 }}>
          {rows === null ? <ActivityIndicator color={RED} style={{ marginTop: 40 }} /> : null}
          {rows && rows.length === 0 ? <Text style={st.empty}>Hali hech kim qo'shiq tinglamagan. Birinchi bo'ling!</Text> : null}
          {(rows || []).map((u, i) => {
            const top = Number(u.rank) <= 3;
            const c = MEDAL[Number(u.rank) - 1];
            return (
              <FadeIn key={u.user_id} delay={Math.min(i, 8) * 50} distance={14}>
                <Pressable onPress={() => onOpen(u.user_id)} style={[st.row, top && { borderColor: c + "aa" }, u.user_id === me && { backgroundColor: RED + "22" }]}>
                  <View style={[st.rank, top && { backgroundColor: c + "33", borderColor: c }]}>
                    <Text style={[st.rankTxt, top && { color: c }]}>{String(u.rank)}</Text>
                  </View>
                  <AvatarFrame uri={u.avatar_url} size={44} pad={12} frame={u.frame} letter={(u.username?.[0] || "?").toUpperCase()} />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <FxName text={u.username} fx={u.name_fx} size={16} badge={u.badge} streak={u.streak} />
                  </View>
                  <Ionicons name="headset" size={15} color="#a4a8b6" />
                  <Text style={st.plays}>{String(u.plays)}</Text>
                </Pressable>
              </FadeIn>
            );
          })}
        </ScrollView>
        <RegionMap visible={regions} onClose={() => setRegions(false)} />
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#080a12", paddingTop: 46, overflow: "hidden" },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 },
  round: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#ffffff14", borderWidth: 1, borderColor: "#ffffff26", alignItems: "center", justifyContent: "center" },
  title: { color: "#fff", fontSize: 19, fontWeight: "900" },
  tabs: { flexDirection: "row", gap: 10, paddingHorizontal: 14, marginTop: 14 },
  tab: { flex: 1, paddingVertical: 11, borderRadius: 16, alignItems: "center", backgroundColor: "#ffffff10", borderWidth: 1.2, borderColor: "#ffffff26" },
  tabTxt: { color: "#fff", fontWeight: "800", fontSize: 13 },
  empty: { color: "#a4a8b6", textAlign: "center", marginTop: 40, paddingHorizontal: 30, lineHeight: 20 },
  row: { flexDirection: "row", alignItems: "center", padding: 10, marginBottom: 8, borderRadius: 16, borderWidth: 1.2, borderColor: "#ffffff1f", backgroundColor: "#ffffff0d" },
  rank: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", marginRight: 10, borderWidth: 1, borderColor: "#ffffff22" },
  rankTxt: { color: "#a4a8b6", fontWeight: "900" },
  plays: { color: "#fff", fontWeight: "800", marginLeft: 5, minWidth: 28, textAlign: "right" },
});
