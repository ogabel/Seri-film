import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { supabase } from "./src/supabase";
import { FadeIn, GlassCard, RED } from "./GlassUI";

function Stat({ label, value, sub }) {
  return (
    <GlassCard style={s.stat}>
      <Text style={s.val}>{value ?? 0}</Text>
      <Text style={s.lab}>{label}</Text>
      {sub ? <Text style={s.subl}>{sub}</Text> : null}
    </GlassCard>
  );
}

function Bars({ days, field, color }) {
  const max = Math.max(1, ...days.map((d) => Number(d[field]) || 0));
  return (
    <View style={s.bars}>
      {days.map((d) => {
        const v = Number(d[field]) || 0;
        return (
          <View key={d.day} style={s.barCol}>
            <Text style={s.barVal}>{v}</Text>
            <View style={[s.bar, { height: 6 + (v / max) * 70, backgroundColor: color }]} />
            <Text style={s.barDay}>{String(d.day).slice(0, 5)}</Text>
          </View>
        );
      })}
    </View>
  );
}

export default function StatsAdmin() {
  const [st, setSt] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setBusy(true);
    const { data, error } = await supabase.rpc("admin_stats");
    setBusy(false);
    if (error || !data?.ok) return setErr(error?.message || data?.error || "Xato");
    setErr("");
    setSt(data);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  if (err) return <Text style={s.err}>{err}</Text>;
  if (!st) return <ActivityIndicator color={RED} style={{ marginTop: 24 }} />;
  const days = st.days || [];
  return (
    <View style={{ marginTop: 6 }}>
      <Text style={s.h} onPress={load}>
        Statistika {busy ? "…" : "↻"}
      </Text>
      <View style={s.grid}>
        <Stat label="Foydalanuvchilar" value={st.users_total} sub={`bugun +${st.users_today} · hafta +${st.users_week}`} />
        <Stat label="Haftalik faol" value={st.active_week} sub="musiqa tinglagan" />
        <Stat label="Tinglashlar" value={st.plays_total} sub={`bugun ${st.plays_today} · hafta ${st.plays_week}`} />
        <Stat label="Qo'shiqlar" value={st.tracks_published} sub={`jami ${st.tracks_total}`} />
        <Stat label="Yoqtirishlar" value={st.likes_total} />
        <Stat label="Playlistlar" value={st.playlists_total} />
        <Stat label="Follow" value={st.follows_total} />
        <Stat label="Chat xabarlari" value={st.messages_total} sub={`bugun ${st.messages_today}`} />
        <Stat label="Premium" value={st.premium_users} />
        <Stat label="Ochiq shikoyat" value={st.open_reports} />
      </View>

      <GlassCard style={{ padding: 14, marginTop: 12 }}>
        <Text style={s.sec}>Tinglashlar (7 kun)</Text>
        <Bars days={days} field="plays" color={RED} />
      </GlassCard>
      <GlassCard style={{ padding: 14, marginTop: 12 }}>
        <Text style={s.sec}>Yangi foydalanuvchilar (7 kun)</Text>
        <Bars days={days} field="signups" color="#4cc9f0" />
      </GlassCard>
      <GlassCard style={{ padding: 14, marginTop: 12 }}>
        <Text style={s.sec}>Haftaning top qo'shiqlari</Text>
        {(st.top_tracks || []).length === 0 ? <Text style={s.lab}>Hali ma'lumot yo'q</Text> : null}
        {(st.top_tracks || []).map((t, i) => (
          <FadeIn key={t.id} delay={i * 50} distance={8}>
            <View style={s.trow}>
              <Text style={s.rank}>{i + 1}</Text>
              <View style={{ flex: 1 }}>
                <Text style={s.tt} numberOfLines={1}>{t.title}</Text>
                <Text style={s.lab} numberOfLines={1}>{t.artist}</Text>
              </View>
              <Text style={s.plays}>{t.plays} ▶</Text>
            </View>
          </FadeIn>
        ))}
      </GlassCard>
    </View>
  );
}

const s = StyleSheet.create({
  h: { color: "#fff", fontSize: 18, fontWeight: "900", marginTop: 8 },
  err: { color: "#ff8a95", marginTop: 16 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 12 },
  stat: { width: "48%", padding: 12 },
  val: { color: "#fff", fontSize: 26, fontWeight: "900" },
  lab: { color: "#a4a8b6", fontSize: 12, marginTop: 2 },
  subl: { color: "#7f8497", fontSize: 11, marginTop: 4 },
  sec: { color: "#fff", fontWeight: "800", fontSize: 14, marginBottom: 8 },
  bars: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", height: 110 },
  barCol: { flex: 1, alignItems: "center", justifyContent: "flex-end" },
  bar: { width: 16, borderRadius: 6 },
  barVal: { color: "#dfe2ee", fontSize: 10, marginBottom: 3 },
  barDay: { color: "#7f8497", fontSize: 9, marginTop: 4 },
  trow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 7 },
  rank: { color: RED, fontWeight: "900", width: 18, fontSize: 16 },
  tt: { color: "#fff", fontWeight: "700", fontSize: 14 },
  plays: { color: "#dfe2ee", fontWeight: "800", fontSize: 13 },
});
