import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { supabase } from "./src/supabase";
import { FadeIn, FloatOrb, GlassCard, PressScale, RED } from "./GlassUI";
import BulkAdd from "./BulkAdd";
import { MoodPicker } from "./MoodPicker";

// Admin: qo'shiqlarni qo'shish, tahrirlash, nashr qilish, o'chirish.
// Har bir qo'shiq uchun litsenziya va manba majburiy (qonuniy tomondan xavfsizlik uchun).

const GOLD = "#ffc233";
const GREEN = "#22c55e";
const CYAN = "#22d3ee";

const EMPTY = {
  title: "",
  artist: "",
  album: "",
  cover_url: "",
  audio_url: "",
  genres: "Pop",
  moods: [],
  license: "",
  license_url: "",
  source_url: "",
  credit: "",
  duration_sec: "",
};

const FIELDS = [
  ["title", "Qo'shiq nomi *"],
  ["artist", "Ijrochi *"],
  ["album", "Albom (ixtiyoriy)"],
  ["audio_url", "Audio fayl havolasi (https://...mp3) *"],
  ["cover_url", "Muqova rasmi havolasi (ixtiyoriy)"],
  ["genres", "Janr (vergul bilan: Pop, Rep)"],
  ["source_url", "Qo'shiq olingan sahifa havolasi *"],
  ["license_url", "Litsenziya havolasi (ixtiyoriy)"],
  ["credit", "Ilovada ko'rsatiladigan muallif yozuvi (ixtiyoriy)"],
  ["duration_sec", "Davomiyligi, soniyada (ixtiyoriy)"],
];

const LICENSES = ["CC0", "CC BY 4.0", "CC BY-SA 4.0", "Ijrochi ruxsati bilan"];

// NC (notijorat) va ND (o'zgartirmaslik) litsenziyalari reklama/Premium bor ilova uchun mos emas
function isRisky(license) {
  return /(^|[-\s])(NC|ND)([-\s]|$)/i.test(license || "");
}

function Btn({ title, icon, onPress, tone = "glass", disabled, small }) {
  const red = tone === "red";
  return (
    <PressScale onPress={disabled ? undefined : onPress}>
      <View
        style={[
          s.btn,
          small && s.btnSmall,
          {
            backgroundColor: red ? RED + "33" : "#ffffff14",
            borderColor: red ? RED : "#ffffff3a",
            opacity: disabled ? 0.45 : 1,
          },
        ]}
      >
        {icon ? <Ionicons name={icon} size={small ? 14 : 17} color="#fff" style={{ marginRight: 6 }} /> : null}
        <Text style={[s.btnText, small && { fontSize: 12 }]}>{title}</Text>
      </View>
    </PressScale>
  );
}

export default function TrackAdmin() {
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [err, setErr] = useState("");
  const [upBusy, setUpBusy] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("tracks")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      setErr(error.message);
    } else {
      setErr("");
      setTracks(data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Faylni "music" bucket'iga yuklab, ochiq havolani qaytaradi
  async function uploadToMusic(uri, folder, fallbackExt, mime) {
    const blob = await (await fetch(uri)).blob();
    const ext = ((uri.split("?")[0].split(".").pop() || fallbackExt).toLowerCase()).slice(0, 5);
    const path = `${folder}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from("music")
      .upload(path, blob, { contentType: mime || blob.type || undefined, upsert: false });
    if (error) throw error;
    return supabase.storage.from("music").getPublicUrl(path).data.publicUrl;
  }

  async function pickAudio() {
    if (upBusy) return;
    let DP;
    try {
      DP = require("expo-document-picker");
    } catch (e) {
      return Alert.alert("Yangi build kerak", "Telefondan audio yuklash uchun ilovaning yangi versiyasini (build) o'rnatish kerak. Hozircha havola joylang.");
    }
    try {
      const res = await DP.getDocumentAsync({ type: "audio/*", copyToCacheDirectory: true });
      if (res.canceled || !res.assets?.[0]) return;
      const a = res.assets[0];
      if (a.size && a.size > 50 * 1024 * 1024) return Alert.alert("Katta fayl", "Fayl 50 MB dan oshmasin.");
      setUpBusy("audio");
      const url = await uploadToMusic(a.uri, "audio", "mp3", a.mimeType);
      setForm((f) => ({
        ...f,
        audio_url: url,
        title: f.title || (a.name || "").replace(/\.[^.]+$/, ""),
      }));
      Alert.alert("Tayyor", "Audio yuklandi, havola joylandi.");
    } catch (e) {
      Alert.alert("Audio yuklanmadi", String(e.message || e));
    } finally {
      setUpBusy("");
    }
  }

  async function pickCover() {
    if (upBusy) return;
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return Alert.alert("Ruxsat kerak", "Galereyaga kirishga ruxsat bering.");
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8 });
      if (res.canceled || !res.assets?.[0]?.uri) return;
      setUpBusy("cover");
      const a = res.assets[0];
      const url = await uploadToMusic(a.uri, "covers", "jpg", a.mimeType);
      set("cover_url", url);
    } catch (e) {
      Alert.alert("Rasm yuklanmadi", String(e.message || e));
    } finally {
      setUpBusy("");
    }
  }

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const risky = isRisky(form.license);

  function reset() {
    setForm(EMPTY);
    setEditId(null);
  }

  function edit(t) {
    setEditId(t.id);
    setForm({
      title: t.title || "",
      artist: t.artist || "",
      album: t.album || "",
      cover_url: t.cover_url || "",
      audio_url: t.audio_url || "",
      genres: (t.genres || []).join(", "),
      moods: t.moods || [],
      license: t.license || "",
      license_url: t.license_url || "",
      source_url: t.source_url || "",
      credit: t.credit || "",
      duration_sec: t.duration_sec ? String(t.duration_sec) : "",
    });
  }

  function validate() {
    const f = form;
    if (!f.title.trim()) return "Qo'shiq nomini kiriting.";
    if (!f.artist.trim()) return "Ijrochini kiriting.";
    if (!/^https:\/\//i.test(f.audio_url.trim())) return "Audio havolasi https:// bilan boshlanishi kerak.";
    if (f.cover_url.trim() && !/^https:\/\//i.test(f.cover_url.trim())) return "Muqova havolasi https:// bilan boshlanishi kerak.";
    if (!f.license.trim()) return "Litsenziyani tanlang yoki yozing.";
    if (!/^https?:\/\//i.test(f.source_url.trim())) return "Qo'shiq olingan sahifa havolasini kiriting.";
    return "";
  }

  async function doSave() {
    setSaving(true);
    const row = {
      title: form.title.trim(),
      artist: form.artist.trim(),
      album: form.album.trim() || null,
      audio_url: form.audio_url.trim(),
      cover_url: form.cover_url.trim() || null,
      genres: form.genres.split(",").map((x) => x.trim()).filter(Boolean),
      moods: form.moods || [],
      license: form.license.trim(),
      license_url: form.license_url.trim() || null,
      source_url: form.source_url.trim(),
      credit: form.credit.trim() || null,
      duration_sec: Number(form.duration_sec) > 0 ? Math.round(Number(form.duration_sec)) : null,
    };
    // NC/ND litsenziyali qo'shiq avtomatik qoralama bo'lib qoladi
    if (!editId) row.published = !isRisky(form.license);
    const { error } = editId
      ? await supabase.from("tracks").update(row).eq("id", editId)
      : await supabase.from("tracks").insert(row);
    setSaving(false);
    if (error) return Alert.alert("Xato", error.message);
    reset();
    load();
    Alert.alert("Tayyor", editId ? "Qo'shiq yangilandi." : "Qo'shiq qo'shildi.");
  }

  function save() {
    if (saving) return;
    const problem = validate();
    if (problem) return Alert.alert("Xato", problem);
    if (risky) {
      return Alert.alert(
        "Litsenziya ogohlantirishi",
        "NC (notijorat) yoki ND litsenziyali qo'shiq reklama va Premium bor ilovada ishlatilmaydi. Baribir saqlaymizmi? (nashr qilinmaydi, qoralama bo'ladi)",
        [
          { text: "Bekor qilish", style: "cancel" },
          { text: "Saqlash", onPress: doSave },
        ]
      );
    }
    doSave();
  }

  async function togglePublish(t) {
    if (busyId) return;
    if (!t.published && isRisky(t.license)) {
      return Alert.alert("Mumkin emas", "NC/ND litsenziyali qo'shiqni nashr qilib bo'lmaydi.");
    }
    setBusyId(t.id);
    const { error } = await supabase.from("tracks").update({ published: !t.published }).eq("id", t.id);
    setBusyId(null);
    if (error) return Alert.alert("Xato", error.message);
    setTracks((list) => list.map((x) => (x.id === t.id ? { ...x, published: !t.published } : x)));
  }

  function remove(t) {
    Alert.alert("O'chirish", `"${t.title}" o'chirilsinmi?`, [
      { text: "Yo'q", style: "cancel" },
      {
        text: "O'chirish",
        style: "destructive",
        onPress: async () => {
          const { error } = await supabase.from("tracks").delete().eq("id", t.id);
          if (error) return Alert.alert("Xato", error.message);
          if (editId === t.id) reset();
          load();
        },
      },
    ]);
  }

  const publishedCount = tracks.filter((t) => t.published).length;

  if (loading) return <ActivityIndicator color={RED} style={{ marginTop: 24 }} />;

  if (err) {
    const missing = /tracks|relation|schema cache|does not exist/i.test(err);
    return (
      <GlassCard style={{ padding: 18, marginTop: 14 }}>
        <Text style={s.h2}>⚠️ {missing ? "Musiqa jadvallari yo'q" : "Xato"}</Text>
        <Text style={s.sub}>
          {missing ? "Supabase'da music_setup.sql ni ishga tushiring." : err}
        </Text>
        <View style={{ height: 10 }} />
        <Btn title="Qayta urinish" icon="refresh" onPress={() => { setLoading(true); load(); }} />
      </GlassCard>
    );
  }

  return (
    <View style={{ marginTop: 6 }}>
      <FadeIn>
        <GlassCard shimmer style={{ padding: 16, marginTop: 8 }}>
          <FloatOrb size={150} color={RED} base={0.6} drift={10} duration={4200} style={{ top: -50, right: -30 }} />
          <FloatOrb size={120} color={CYAN} base={0.4} drift={9} duration={5200} delay={400} style={{ bottom: -40, left: -20 }} />
          <Text style={s.h2}>🎵 Qo'shiqlar</Text>
          <Text style={s.sub}>
            Jami: {tracks.length} • Nashr qilingan: {publishedCount}
          </Text>
          <Text style={[s.sub, { marginTop: 4 }]}>
            Faqat tijoratga ruxsat beruvchi litsenziyadagi (CC0, CC BY) yoki ijrochi ruxsati bilan olingan qo'shiqlarni qo'shing.
          </Text>
        </GlassCard>
      </FadeIn>
      <BulkAdd onDone={load} />
      <FadeIn delay={120}>
        <GlassCard style={{ padding: 16, marginTop: 12 }} tint={GOLD}>
          <Text style={s.h3}>{editId ? "Qo'shiqni tahrirlash" : "Yangi qo'shiq"}</Text>

          <View style={s.row}>
            <Btn icon="musical-notes" title={upBusy === "audio" ? "Yuklanmoqda..." : "Telefondan audio"} disabled={!!upBusy} onPress={pickAudio} />
            <Btn icon="image" title={upBusy === "cover" ? "Yuklanmoqda..." : "Telefondan muqova"} disabled={!!upBusy} onPress={pickCover} />
          </View>

          {FIELDS.map(([key, label]) => (
            <TextInput
              key={key}
              style={s.input}
              placeholder={label}
              placeholderTextColor="#8f94a3"
              value={form[key]}
              onChangeText={(v) => set(key, v)}
              autoCapitalize={key.includes("url") ? "none" : "sentences"}
              keyboardType={key === "duration_sec" ? "number-pad" : "default"}
            />
          ))}

          <MoodPicker value={form.moods} onChange={(v) => set("moods", v)} />

          <Text style={s.label}>Litsenziya *</Text>
          <View style={s.chipRow}>
            {LICENSES.map((l) => (
              <PressScale key={l} onPress={() => set("license", l)} scaleTo={0.92}>
                <View style={[s.chip, form.license === l && s.chipOn]}>
                  <Text style={{ color: "#fff", fontSize: 12, fontWeight: form.license === l ? "800" : "500" }}>{l}</Text>
                </View>
              </PressScale>
            ))}
          </View>
          <TextInput
            style={s.input}
            placeholder="Yoki litsenziyani o'zingiz yozing"
            placeholderTextColor="#8f94a3"
            value={form.license}
            onChangeText={(v) => set("license", v)}
          />
          {risky ? (
            <Text style={s.warn}>
              ⚠️ NC/ND litsenziya: daromadli ilovada ishlatib bo'lmaydi. Bu qo'shiq qoralama bo'lib qoladi.
            </Text>
          ) : null}

          {form.cover_url.trim().startsWith("https://") ? (
            <Image source={{ uri: form.cover_url.trim() }} style={s.coverPreview} />
          ) : null}

          <View style={s.row}>
            <Btn
              tone="red"
              icon="save"
              title={saving ? "Saqlanmoqda..." : editId ? "Yangilash" : "Qo'shish"}
              disabled={saving}
              onPress={save}
            />
            {editId ? <Btn title="Bekor qilish" icon="close" onPress={reset} /> : null}
            {form.audio_url.trim().startsWith("https://") ? (
              <Btn title="Tekshirib ko'rish" icon="play" onPress={() => Linking.openURL(form.audio_url.trim()).catch(() => {})} />
            ) : null}
          </View>
        </GlassCard>
      </FadeIn>

      {tracks.length === 0 ? (
        <Text style={[s.sub, { marginTop: 18 }]}>Hozircha qo'shiq yo'q. Yuqoridagi shakldan qo'shing.</Text>
      ) : null}

      {tracks.map((t, i) => (
        <FadeIn key={t.id} delay={Math.min(i, 6) * 60} distance={16}>
          <GlassCard style={{ padding: 12, marginTop: 12 }} tint={t.published ? GREEN : GOLD}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              {t.cover_url ? (
                <Image source={{ uri: t.cover_url }} style={s.cover} />
              ) : (
                <View style={[s.cover, s.coverEmpty]}>
                  <Text style={{ fontSize: 24 }}>🎵</Text>
                </View>
              )}
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={s.trackTitle} numberOfLines={1}>{t.title}</Text>
                <Text style={s.trackArtist} numberOfLines={1}>{t.artist}{t.album ? ` • ${t.album}` : ""}</Text>
                <Text style={[s.meta, isRisky(t.license) && { color: "#ff8a8a" }]} numberOfLines={1}>
                  {t.license || "litsenziyasiz"} • ▶ {t.play_count} • ♥ {t.like_count}
                </Text>
              </View>
              <View style={[s.status, { backgroundColor: (t.published ? GREEN : GOLD) + "33", borderColor: (t.published ? GREEN : GOLD) + "99" }]}>
                <Text style={{ color: t.published ? GREEN : GOLD, fontSize: 11, fontWeight: "800" }}>
                  {t.published ? "NASHR" : "QORALAMA"}
                </Text>
              </View>
            </View>
            <View style={[s.row, { marginTop: 10 }]}>
              <Btn small icon={t.published ? "eye-off" : "eye"} title={t.published ? "Yashirish" : "Nashr qilish"} disabled={busyId === t.id} onPress={() => togglePublish(t)} />
              <Btn small icon="create" title="Tahrirlash" onPress={() => edit(t)} />
              <Btn small icon="trash" title="O'chirish" onPress={() => remove(t)} />
            </View>
          </GlassCard>
        </FadeIn>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  h2: { color: "#fff", fontSize: 20, fontWeight: "900" },
  h3: { color: "#fff", fontSize: 16, fontWeight: "800", marginBottom: 6 },
  sub: { color: "#a4a8b6", fontSize: 13, marginTop: 6, lineHeight: 18 },
  label: { color: "#fff", fontWeight: "700", marginTop: 10, marginBottom: 6 },
  input: {
    color: "#fff",
    backgroundColor: "#ffffff10",
    borderColor: "#ffffff26",
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginTop: 8,
  },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#ffffff30",
    backgroundColor: "#ffffff10",
  },
  chipOn: { backgroundColor: RED + "44", borderColor: RED },
  warn: { color: "#ffb84d", fontSize: 12, marginTop: 8, lineHeight: 17 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 16,
    borderWidth: 1.2,
  },
  btnSmall: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 12 },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  coverPreview: { width: 96, height: 96, borderRadius: 14, marginTop: 12 },
  cover: { width: 60, height: 60, borderRadius: 12 },
  coverEmpty: { backgroundColor: "#ffffff14", alignItems: "center", justifyContent: "center" },
  trackTitle: { color: "#fff", fontWeight: "800", fontSize: 15 },
  trackArtist: { color: "#cfd2dc", fontSize: 13, marginTop: 2 },
  meta: { color: "#8f94a3", fontSize: 11, marginTop: 3 },
  status: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, borderWidth: 1, marginLeft: 6 },
});
