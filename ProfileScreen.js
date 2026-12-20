import React, { useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { supabase } from "./src/supabase";
import { FadeIn, GlassCard, PressScale, RED } from "./GlassUI";
import { AvatarFrame, FxName, ProfileBackground, useCosmetics } from "./Cosmetics";
import DiamondShop from "./DiamondShop";

const CYAN = "#22d3ee";

function Btn({ icon, title, onPress, tone, sub }) {
  const c = tone || "#ffffff";
  return (
    <PressScale onPress={onPress}>
      <View style={[st.btn, { borderColor: tone ? tone + "aa" : "#ffffff30", backgroundColor: tone ? tone + "22" : "#ffffff10" }]}>
        <Ionicons name={icon} size={20} color={c} />
        <Text style={st.btnTxt}>{title}</Text>
        {sub ? <Text style={[st.sub, { color: c }]}>{sub}</Text> : null}
        <Ionicons name="chevron-forward" size={18} color="#9a9dab" style={{ marginLeft: 8 }} />
      </View>
    </PressScale>
  );
}

export default function ProfileScreen({ user, profile, onSettings, onPremium, onAdmin, onLogout }) {
  const cos = useCosmetics(user?.id);
  const [shop, setShop] = useState(false);
  const [upBusy, setUpBusy] = useState(false);
  const name = profile?.display_name || user?.email?.split("@")[0] || "Foydalanuvchi";
  const letter = (name[0] || "?").toUpperCase();
  const fx = cos.fx || {};

  async function pickAvatar() {
    if (upBusy) return;
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return Alert.alert("Ruxsat kerak", "Galereyaga kirishga ruxsat bering.");
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
      if (res.canceled || !res.assets?.[0]?.uri) return;
      setUpBusy(true);
      const a = res.assets[0];
      const blob = await (await fetch(a.uri)).blob();
      const path = `${user.id}/${Date.now()}.jpg`;
      const { error } = await supabase.storage.from("avatars").upload(path, blob, { contentType: "image/jpeg", upsert: false });
      if (error) throw error;
      const url = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
      const { data, error: e2 } = await supabase.rpc("set_avatar", { p_url: url });
      if (e2 || !data?.ok) throw new Error(e2?.message || data?.error || "Saqlanmadi");
      await cos.reload();
    } catch (e) {
      Alert.alert("Rasm yuklanmadi", String(e.message || e));
    } finally {
      setUpBusy(false);
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <ProfileBackground bg={fx.bg} />
      <ScrollView contentContainerStyle={{ paddingBottom: 190 }}>
        <FadeIn delay={40}>
          <View style={{ alignItems: "center", marginTop: 18 }}>
            <Pressable onPress={pickAvatar}>
              <AvatarFrame uri={fx.avatar_url} size={104} frame={fx.frame} letter={letter} />
              <View style={st.cam}>
                {upBusy ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="camera" size={15} color="#fff" />}
              </View>
            </Pressable>
            <FxName text={name} fx={fx.name_fx} size={26} style={{ marginTop: 10 }} />
            <Text style={st.mail}>{user?.email}</Text>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
              <Pressable onPress={() => setShop(true)} style={st.chip}>
                <Ionicons name="diamond" size={14} color={CYAN} />
                <Text style={st.chipTxt}>{cos.balance}</Text>
              </Pressable>
              {profile?.is_premium ? (
                <View style={[st.chip, { borderColor: "#ffc233" }]}>
                  <Ionicons name="star" size={14} color="#ffc233" />
                  <Text style={st.chipTxt}>Premium</Text>
                </View>
              ) : null}
            </View>
          </View>
        </FadeIn>

        <FadeIn delay={200}>
          <GlassCard style={{ margin: 14, padding: 12 }}>
            <Btn icon="settings" title="Sozlamalar" onPress={onSettings} />
            <Btn icon="star" title="Premium" onPress={onPremium} tone="#ffc233" />
            <Btn icon="diamond" title="Almaz" sub="bezaklar va narxlar" onPress={() => setShop(true)} tone={CYAN} />
            {profile?.role === "admin" ? <Btn icon="construct" title="Admin panel" onPress={onAdmin} tone={RED} /> : null}
            <Btn icon="log-out" title="Chiqish" onPress={onLogout} />
          </GlassCard>
        </FadeIn>
      </ScrollView>
      <DiamondShop visible={shop} onClose={() => setShop(false)} user={user} profile={profile} cos={cos} letter={letter} />
    </View>
  );
}

const st = StyleSheet.create({
  cam: { position: "absolute", right: 10, bottom: 10, width: 30, height: 30, borderRadius: 15, backgroundColor: RED, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#080a12" },
  mail: { color: "#a4a8b6", fontSize: 13, marginTop: 4 },
  chip: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, height: 32, borderRadius: 16, borderWidth: 1.2, borderColor: CYAN, backgroundColor: "#ffffff10" },
  chipTxt: { color: "#fff", fontWeight: "800", marginLeft: 6, fontSize: 13 },
  btn: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 16, borderWidth: 1.2, marginBottom: 10 },
  btnTxt: { color: "#fff", fontWeight: "800", fontSize: 15, marginLeft: 12, flex: 1 },
  sub: { fontSize: 12, fontWeight: "600" },
});
