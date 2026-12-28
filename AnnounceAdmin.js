import React, { useCallback, useEffect, useState } from "react";
import { Alert, StyleSheet, Text, TextInput, View } from "react-native";
import { supabase } from "./src/supabase";
import { GlassCard, PressScale, RED } from "./GlassUI";

// Admin: hamma foydalanuvchilarga bildirishnoma (e'lon) yuborish
export default function AnnounceAdmin() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [list, setList] = useState([]);

  const load = useCallback(async () => {
    const { data } = await supabase.from("announcements").select("*").order("id", { ascending: false }).limit(10);
    setList(data || []);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  function send() {
    if (busy) return;
    Alert.alert("Hammaga yuboramizmi?", `${title}\n${body}`, [
      { text: "Bekor", style: "cancel" },
      {
        text: "Yuborish",
        onPress: async () => {
          setBusy(true);
          const { data, error } = await supabase.rpc("admin_send_announcement", { p_title: title, p_body: body });
          setBusy(false);
          if (error || !data?.ok) return Alert.alert("Xato", error?.message || data?.error || "");
          setTitle("");
          setBody("");
          load();
          Alert.alert("Yuborildi", `${data.sent} ta qurilmaga jo'natildi.`);
        },
      },
    ]);
  }

  return (
    <View>
      <GlassCard style={{ padding: 14 }}>
        <Text style={s.h}>📣 E'lon yuborish</Text>
        <TextInput style={s.in} value={title} onChangeText={setTitle} placeholder="Sarlavha (2–60 belgi)" placeholderTextColor="#8f94a3" maxLength={60} />
        <TextInput style={[s.in, { height: 90, textAlignVertical: "top" }]} value={body} onChangeText={setBody} placeholder="Matn (2–200 belgi)" placeholderTextColor="#8f94a3" maxLength={200} multiline />
        <PressScale onPress={send}>
          <View style={[s.go, (busy || title.trim().length < 2 || body.trim().length < 2) && { opacity: 0.45 }]}>
            <Text style={s.goT}>{busy ? "Yuborilmoqda…" : "Hammaga yuborish"}</Text>
          </View>
        </PressScale>
        <Text style={s.note}>Bir daqiqada bir martadan ko'p yuborib bo'lmaydi. Faqat bildirishnomani yoqqan foydalanuvchilarga boradi.</Text>
      </GlassCard>
      <Text style={[s.h, { marginTop: 18, marginLeft: 4 }]}>So'nggi e'lonlar</Text>
      {list.map((a) => (
        <GlassCard key={a.id} style={{ padding: 12, marginTop: 8 }}>
          <Text style={s.t}>{a.title}</Text>
          <Text style={s.b}>{a.body}</Text>
          <Text style={s.m}>{new Date(a.created_at).toLocaleString()} • {a.sent} ta qurilma</Text>
        </GlassCard>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  h: { color: "#fff", fontSize: 17, fontWeight: "900", marginBottom: 10 },
  in: { color: "#fff", borderWidth: 1, borderColor: "#ffffff30", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 10, backgroundColor: "#00000030" },
  go: { backgroundColor: RED, borderRadius: 16, paddingVertical: 13, alignItems: "center" },
  goT: { color: "#fff", fontWeight: "900", fontSize: 15 },
  note: { color: "#8f94a3", fontSize: 12, marginTop: 10, lineHeight: 17 },
  t: { color: "#fff", fontWeight: "900", fontSize: 15 },
  b: { color: "#d0d3df", marginTop: 4 },
  m: { color: "#8f94a3", fontSize: 11, marginTop: 6 },
});
