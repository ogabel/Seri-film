import React, { useState } from "react";
import { Alert, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from "react-native";
import { supabase } from "./src/supabase";

export default function SettingsScreen({
  lang,
  setLang,
  darkMode,
  setDarkMode,
  user,
  onBack,
}) {
  const [complaint, setComplaint] = useState("");
  const [sending, setSending] = useState(false);

  const isRu = lang === "ru";
  const t = {
    title: isRu ? "Настройки" : "Sozlamalar",
    back: isRu ? "Назад" : "Orqaga",
    langLabel: isRu ? "Язык" : "Til",
    darkLabel: isRu ? "Ночной режим" : "Tungi rejim",
    darkHint: isRu
      ? "Включено — тёмная тема, выключено — белая"
      : "Yoqilgan — qora rejim, o'chirilgan — oppoq kunduzgi rejim",
    aboutTitle: isRu ? "О приложении" : "Ilova haqida",
    aboutText: isRu
      ? "SERI FILM — приложение для просмотра фильмов и сериалов. Версия 1.0.1."
      : "SERI FILM — filmlar va seriallar uchun ilova. Versiya 1.0.1.",
    complaintTitle: isRu ? "Жалоба" : "Shikoyat",
    complaintPlaceholder: isRu
      ? "Напишите вашу жалобу или предложение..."
      : "Shikoyat yoki taklifingizni yozing...",
    send: isRu ? "Отправить" : "Yuborish",
    sending: isRu ? "Отправка..." : "Yuborilmoqda...",
    emptyErr: isRu ? "Введите текст жалобы." : "Shikoyat matnini kiriting.",
    sentOk: isRu ? "Жалоба отправлена." : "Shikoyatingiz yuborildi.",
  };

  async function sendComplaint() {
    if (sending) return;
    const text = complaint.trim();
    if (!text) return Alert.alert(t.complaintTitle, t.emptyErr);

    setSending(true);
    const { error } = await supabase.from("complaints").insert({
      user_id: user?.id || null,
      user_email: user?.email || null,
      message: text,
    });
    setSending(false);

    if (error) return Alert.alert("Xato", error.message);
    setComplaint("");
    Alert.alert(t.complaintTitle, t.sentOk);
  }

  const bg = darkMode ? "#080a12" : "#ffffff";
  const cardBg = darkMode ? "#151824" : "#f2f4f8";
  const textCol = darkMode ? "#ffffff" : "#111318";
  const subCol = darkMode ? "#9a9dab" : "#555b6e";
  const borderCol = darkMode ? "#ffffff1a" : "#00000018";

  return (
    <View style={[s.wrap, { backgroundColor: bg }]}>
      <View style={s.topRow}>
        <Text style={[s.heading, { color: textCol }]}>{t.title}</Text>
        <TouchableOpacity onPress={onBack} style={[s.chip, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <Text style={{ color: textCol, fontWeight: "700" }}>{t.back}</Text>
        </TouchableOpacity>
      </View>

      <View style={[s.box, { backgroundColor: cardBg, borderColor: borderCol }]}>
        <Text style={[s.label, { color: textCol }]}>{t.langLabel}</Text>
        <View style={s.row}>
          <TouchableOpacity
            onPress={() => setLang("uz")}
            style={[s.langBtn, lang === "uz" && s.activeBtn]}
          >
            <Text style={s.btnText}>O'zbek</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setLang("ru")}
            style={[s.langBtn, lang === "ru" && s.activeBtn]}
          >
            <Text style={s.btnText}>Русский</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={[s.box, { backgroundColor: cardBg, borderColor: borderCol }]}>
        <View style={s.switchRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={[s.label, { color: textCol }]}>{t.darkLabel}</Text>
            <Text style={[s.sub, { color: subCol }]}>{t.darkHint}</Text>
          </View>
          <Switch value={darkMode} onValueChange={setDarkMode} trackColor={{ true: "#ff3048" }} />
        </View>
      </View>

      <View style={[s.box, { backgroundColor: cardBg, borderColor: borderCol }]}>
        <Text style={[s.label, { color: textCol }]}>{t.aboutTitle}</Text>
        <Text style={[s.sub, { color: subCol }]}>{t.aboutText}</Text>
      </View>

      <View style={[s.box, { backgroundColor: cardBg, borderColor: borderCol }]}>
        <Text style={[s.label, { color: textCol }]}>{t.complaintTitle}</Text>
        <TextInput
          value={complaint}
          onChangeText={setComplaint}
          placeholder={t.complaintPlaceholder}
          placeholderTextColor={subCol}
          multiline
          style={[s.input, { color: textCol, borderColor: borderCol }]}
        />
        <TouchableOpacity
          onPress={sendComplaint}
          disabled={sending}
          style={[s.sendBtn, sending && { opacity: 0.5 }]}
        >
          <Text style={s.btnText}>{sending ? t.sending : t.send}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 16 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  heading: { fontSize: 22, fontWeight: "800" },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, borderWidth: 1 },
  box: { borderWidth: 1, borderRadius: 18, padding: 14, marginBottom: 12 },
  label: { fontSize: 16, fontWeight: "700" },
  sub: { fontSize: 13, marginTop: 6, lineHeight: 18 },
  row: { flexDirection: "row", gap: 10, marginTop: 10 },
  langBtn: { flex: 1, padding: 12, borderRadius: 14, backgroundColor: "#242838", alignItems: "center" },
  activeBtn: { backgroundColor: "#ff3048" },
  btnText: { color: "#fff", fontWeight: "700" },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  input: { borderWidth: 1, borderRadius: 14, padding: 12, marginTop: 10, minHeight: 80, textAlignVertical: "top" },
  sendBtn: { marginTop: 10, padding: 13, borderRadius: 14, backgroundColor: "#ff3048", alignItems: "center" },
});