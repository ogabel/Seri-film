import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Text, TextInput, View } from "react-native";
import { supabase } from "./src/supabase";
import { GlassCard, PressScale, RED } from "./GlassUI";
import { RoleBadge } from "./Cosmetics";

// Admin: avto-bloklar (qo'riqchi) va rollar (moderator tayinlash)
function Btn({ title, onPress, tone }) {
  return (
    <PressScale onPress={onPress}>
      <View style={[s.btn, { borderColor: tone || "#ffffff40", backgroundColor: tone ? tone + "30" : "#ffffff12" }]}>
        <Text style={s.btnT}>{title}</Text>
      </View>
    </PressScale>
  );
}

export default function GuardAdmin() {
  const [blocks, setBlocks] = useState(null);
  const [staff, setStaff] = useState([]);
  const [email, setEmail] = useState("");

  const load = useCallback(async () => {
    const [b, st] = await Promise.all([supabase.rpc("admin_auto_blocks"), supabase.rpc("admin_list_staff")]);
    setBlocks(Array.isArray(b.data) ? b.data : []);
    setStaff(Array.isArray(st.data) ? st.data : []);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function unblock(r) {
    const { data, error } = await supabase.rpc("admin_unblock_auto", { p_id: r.id });
    if (error || !data?.ok) return Alert.alert("Xato", error?.message || data?.error || "Bajarilmadi");
    load();
  }
  async function setRole(role, em) {
    const target = (em || email).trim();
    if (!target) return Alert.alert("Email", "Foydalanuvchi emailini kiriting.");
    const { data, error } = await supabase.rpc("admin_set_role", { p_email: target, p_role: role });
    if (error || !data?.ok) return Alert.alert("Xato", error?.message || data?.error || "Bajarilmadi");
    setEmail("");
    load();
    Alert.alert("Tayyor", role === "moderator" ? "Moderator tayinlandi." : "Rol olib tashlandi.");
  }

  if (blocks === null) return <ActivityIndicator color={RED} style={{ marginTop: 24 }} />;
  return (
    <View style={{ marginTop: 6 }}>
      <Text style={s.h}>🛡 Qo'riqchi: avto-bloklar ({blocks.length})</Text>
      {blocks.length === 0 ? <Text style={s.sub}>Avtomatik bloklangan odam yo'q.</Text> : null}
      {blocks.map((r) => (
        <GlassCard key={r.id} style={{ padding: 14, marginTop: 10 }}>
          <Text style={s.who}>{r.username || r.email}</Text>
          <Text style={s.sub}>Sabab: {r.reason}</Text>
          <Text style={s.sub}>{new Date(r.created_at).toLocaleString()}</Text>
          <View style={{ marginTop: 10, alignItems: "flex-start" }}>
            <Btn title="Blokdan chiqarish" tone="#22c55e" onPress={() => unblock(r)} />
          </View>
        </GlassCard>
      ))}

      <Text style={[s.h, { marginTop: 22 }]}>👥 Rollar</Text>
      <Text style={s.sub}>Moderator faqat qo'shiq qo'sha va tahrirlay oladi, boshqa hech narsani o'zgartira olmaydi.</Text>
      <TextInput style={s.in} value={email} onChangeText={setEmail} placeholder="foydalanuvchi emaili" placeholderTextColor="#6c7083" autoCapitalize="none" keyboardType="email-address" />
      <View style={s.row}>
        <Btn title="Moderator qilish" tone="#22d3ee" onPress={() => setRole("moderator")} />
        <Btn title="Oddiy qilish" onPress={() => setRole("user")} />
      </View>
      {staff.map((u) => (
        <GlassCard key={u.user_id} style={{ padding: 12, marginTop: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={[s.who, { flex: 1 }]} numberOfLines={1}>{u.username || u.email}</Text>
            <RoleBadge badge={u.badge} />
          </View>
          <Text style={s.sub}>{u.email}</Text>
          {u.role === "moderator" ? (
            <View style={{ marginTop: 8, alignItems: "flex-start" }}>
              <Btn title="Rolni olib tashlash" onPress={() => setRole("user", u.email)} />
            </View>
          ) : null}
        </GlassCard>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  h: { color: "#fff", fontSize: 18, fontWeight: "900", marginTop: 8 },
  sub: { color: "#a4a8b6", fontSize: 13, marginTop: 6, lineHeight: 18 },
  who: { color: "#fff", fontWeight: "800", fontSize: 15 },
  in: { color: "#fff", borderWidth: 1, borderColor: "#ffffff30", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#00000030", marginTop: 12 },
  row: { flexDirection: "row", gap: 8, marginTop: 10, flexWrap: "wrap" },
  btn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14, borderWidth: 1.2 },
  btnT: { color: "#fff", fontWeight: "800", fontSize: 13 },
});
