import React, { useState } from "react";
import { Alert, StyleSheet, Text, TextInput, View } from "react-native";
import { supabase } from "./src/supabase";
import { GlassCard, PressScale, RED } from "./GlassUI";
import { MoodPicker } from "./MoodPicker";

// Admin: ko'p mp3 ni bir yo'la yuklash. Nom/ijrochi fayl nomidan olinadi: "Ijrochi - Nom.mp3"
const LICENSES = ["CC0", "CC BY 4.0", "CC BY-SA 4.0", "Ijrochi ruxsati bilan"];
const risky = (l) => /(^|[-\s])(NC|ND)([-\s]|$)/i.test(l || "");

function parseName(file, defArtist) {
  const base = (file || "").replace(/\.[^.]+$/, "").replace(/_/g, " ").replace(/\s+/g, " ").trim();
  const m = base.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (m) return { artist: m[1].trim(), title: m[2].trim() };
  return { artist: defArtist || "Noma'lum", title: base || "Nomsiz" };
}

export default function BulkAdd({ onDone }) {
  const [open, setOpen] = useState(false);
  const [license, setLicense] = useState("");
  const [source, setSource] = useState("");
  const [artist, setArtist] = useState("");
  const [genres, setGenres] = useState("Pop");
  const [moods, setMoods] = useState([]);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState([]);

  async function run() {
    if (busy) return;
    if (!license.trim()) return Alert.alert("Litsenziya", "Avval litsenziyani tanlang.");
    if (!/^https?:\/\//i.test(source.trim())) return Alert.alert("Manba", "Qo'shiqlar olingan sayt havolasini kiriting (https://...).");
    let DP;
    try {
      DP = require("expo-document-picker");
    } catch (e) {
      return Alert.alert("Yangi build kerak", "Bu funksiya hozirgi o'rnatilgan versiyada yo'q.");
    }
    let res;
    try {
      res = await DP.getDocumentAsync({ type: "audio/*", multiple: true, copyToCacheDirectory: true });
    } catch (e) {
      return Alert.alert("Xato", String(e.message || e));
    }
    if (res.canceled || !res.assets?.length) return;
    const files = res.assets;
    setBusy(true);
    setLog(files.map((f) => ({ name: f.name, st: "…" })));
    let ok = 0;
    for (let i = 0; i < files.length; i++) {
      const a = files[i];
      const mark = (st) => setLog((L) => L.map((x, k) => (k === i ? { ...x, st } : x)));
      try {
        if (a.size && a.size > 50 * 1024 * 1024) throw new Error("50 MB dan katta");
        mark("⬆️");
        const blob = await (await fetch(a.uri)).blob();
        const ext = ((a.name || "x.mp3").split(".").pop() || "mp3").toLowerCase().slice(0, 5);
        const path = `audio/${Date.now()}_${i}.${ext}`;
        const up = await supabase.storage.from("music").upload(path, blob, { contentType: a.mimeType || blob.type || undefined, upsert: false });
        if (up.error) throw up.error;
        const url = supabase.storage.from("music").getPublicUrl(path).data.publicUrl;
        const { artist: ar, title } = parseName(a.name, artist.trim());
        const ins = await supabase.from("tracks").insert({
          title,
          artist: ar,
          audio_url: url,
          genres: genres.split(",").map((x) => x.trim()).filter(Boolean),
          moods,
          license: license.trim(),
          source_url: source.trim(),
          published: !risky(license),
        });
        if (ins.error) throw ins.error;
        ok++;
        mark("✅");
      } catch (e) {
        mark("❌ " + String(e.message || e).slice(0, 40));
      }
    }
    setBusy(false);
    onDone && onDone();
    Alert.alert("Tugadi", `${ok} / ${files.length} qo'shiq qo'shildi.`);
  }

  return (
    <GlassCard style={{ padding: 16, marginTop: 12 }}>
      <PressScale onPress={() => setOpen((o) => !o)}>
        <Text style={s.h}>📦 Ko'p qo'shish {open ? "▲" : "▼"}</Text>
      </PressScale>
      {open ? (
        <View>
          <Text style={s.sub}>Fayl nomi "Ijrochi - Qo'shiq nomi.mp3" bo'lsa, ikkalasi o'zi olinadi. Muqova avtomatik.</Text>
          <Text style={s.lab}>Litsenziya (hammasi uchun)</Text>
          <View style={s.chips}>
            {LICENSES.map((l) => (
              <PressScale key={l} onPress={() => setLicense(l)} scaleTo={0.92}>
                <View style={[s.chip, license === l && s.chipOn]}>
                  <Text style={s.chipT}>{l}</Text>
                </View>
              </PressScale>
            ))}
          </View>
          <Text style={s.lab}>Manba sayti havolasi *</Text>
          <TextInput style={s.in} value={source} onChangeText={setSource} placeholder="https://freemusicarchive.org/..." placeholderTextColor="#6c7083" autoCapitalize="none" />
          <Text style={s.lab}>Ijrochi (fayl nomida bo'lmasa)</Text>
          <TextInput style={s.in} value={artist} onChangeText={setArtist} placeholder="masalan: Kevin MacLeod" placeholderTextColor="#6c7083" />
          <Text style={s.lab}>Janrlar (vergul bilan)</Text>
          <TextInput style={s.in} value={genres} onChangeText={setGenres} placeholderTextColor="#6c7083" />
          <MoodPicker value={moods} onChange={setMoods} />
          <PressScale onPress={run}>
            <View style={[s.go, busy && { opacity: 0.5 }]}>
              <Text style={s.goT}>{busy ? "Yuklanmoqda…" : "Fayllarni tanlash va yuklash"}</Text>
            </View>
          </PressScale>
          {log.map((x, i) => (
            <Text key={i} style={s.log} numberOfLines={1}>
              {x.st}  {x.name}
            </Text>
          ))}
        </View>
      ) : null}
    </GlassCard>
  );
}

const s = StyleSheet.create({
  h: { color: "#fff", fontSize: 17, fontWeight: "900" },
  sub: { color: "#a4a8b6", fontSize: 12, marginTop: 6, lineHeight: 17 },
  lab: { color: "#dfe2ee", fontSize: 12, fontWeight: "700", marginTop: 12, marginBottom: 6 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: "#ffffff30", backgroundColor: "#ffffff10" },
  chipOn: { borderColor: RED, backgroundColor: RED + "40" },
  chipT: { color: "#fff", fontSize: 12, fontWeight: "700" },
  in: { color: "#fff", borderWidth: 1, borderColor: "#ffffff30", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#00000030" },
  go: { marginTop: 16, backgroundColor: RED, borderRadius: 16, paddingVertical: 14, alignItems: "center" },
  goT: { color: "#fff", fontWeight: "900", fontSize: 15 },
  log: { color: "#dfe2ee", fontSize: 12, marginTop: 6 },
});
