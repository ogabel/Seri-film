import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Text, View } from "react-native";
import { supabase } from "./src/supabase";
import { FadeIn, GlassCard, PressScale, RED } from "./GlassUI";

// Admin: chat shikoyatlari (oxirgi xabarlar nusxasi bilan)
function Btn({ title, onPress, tone }) {
  return (
    <PressScale onPress={onPress}>
      <View style={[s.btn, { borderColor: tone || "#ffffff40", backgroundColor: tone ? tone + "30" : "#ffffff12" }]}>
        <Text style={s.btnTxt}>{title}</Text>
      </View>
    </PressScale>
  );
}

export default function ChatAdmin() {
  const [rows, setRows] = useState(null);
  const load = useCallback(async () => {
    const { data } = await supabase.rpc("admin_chat_reports");
    setRows(Array.isArray(data) ? data : []);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  function resolve(r, block) {
    const run = async () => {
      const { data, error } = await supabase.rpc("admin_resolve_report", { p_id: r.id, p_block: block });
      if (error || !data?.ok) return Alert.alert("Xato", error?.message || data?.error || "Bajarilmadi");
      load();
    };
    if (!block) return run();
    Alert.alert("Bloklash", `"${r.reported_name}" ilovadan bloklansinmi?`, [
      { text: "Yo'q", style: "cancel" },
      { text: "Bloklash", style: "destructive", onPress: run },
    ]);
  }

  if (rows === null) return <ActivityIndicator color={RED} style={{ marginTop: 24 }} />;
  return (
    <View style={{ marginTop: 6 }}>
      <Text style={s.h}>Chat shikoyatlari ({rows.length})</Text>
      {rows.length === 0 ? <Text style={s.sub}>Hal qilinmagan shikoyat yo'q 🎉</Text> : null}
      {rows.map((r, i) => (
        <FadeIn key={r.id} delay={Math.min(i, 5) * 60} distance={12}>
          <GlassCard style={{ padding: 14, marginTop: 12 }}>
            <Text style={s.who}>
              {r.reporter_name || "?"} → <Text style={{ color: RED }}>{r.reported_name || "?"}</Text>
              {r.reported_blocked ? "  (bloklangan)" : ""}
            </Text>
            <Text style={s.sub}>Sabab: {r.reason}</Text>
            <View style={s.ctx}>
              {(r.context || []).length === 0 ? <Text style={s.sub}>Xabarlar nusxasi yo'q</Text> : null}
              {(r.context || []).map((m, k) => (
                <Text key={k} style={[s.msg, m.from_reported && { color: "#ffb4bc" }]}>
                  {m.from_reported ? r.reported_name : r.reporter_name}: {m.body}
                </Text>
              ))}
            </View>
            <View style={s.row}>
              <Btn title="Hal qilindi" onPress={() => resolve(r, false)} />
              <Btn title="Bloklash va yopish" tone={RED} onPress={() => resolve(r, true)} />
            </View>
          </GlassCard>
        </FadeIn>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  h: { color: "#fff", fontSize: 18, fontWeight: "900", marginTop: 8 },
  sub: { color: "#a4a8b6", fontSize: 13, marginTop: 6, lineHeight: 18 },
  who: { color: "#fff", fontWeight: "800", fontSize: 15 },
  ctx: { marginTop: 10, padding: 10, borderRadius: 12, backgroundColor: "#00000040" },
  msg: { color: "#dfe2ee", fontSize: 13, lineHeight: 19 },
  row: { flexDirection: "row", gap: 8, marginTop: 12, flexWrap: "wrap" },
  btn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14, borderWidth: 1.2 },
  btnTxt: { color: "#fff", fontWeight: "800", fontSize: 13 },
});
