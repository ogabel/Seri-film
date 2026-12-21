import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { supabase } from "./src/supabase";
import { AnimatedBackground, FadeIn, GlassCard, PressScale, PulseText, RED } from "./GlassUI";

// Birinchi kirishda bir marta: nik (@username) va tug'ilgan yil.
export default function OnboardingScreen({ onDone, onLogout }) {
  const [name, setName] = useState("");
  const [year, setYear] = useState("");
  const [avail, setAvail] = useState(null); // null | "checking" | true | false
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const timer = useRef(null);

  const clean = name.trim().toLowerCase();
  const valid = /^[a-z0-9_.]{3,20}$/.test(clean) && !/^\.|\.$|\.\./.test(clean);

  // nik bo'shligini tekshirish (yozishni to'xtatgach)
  useEffect(() => {
    clearTimeout(timer.current);
    if (!valid) {
      setAvail(null);
      return undefined;
    }
    setAvail("checking");
    timer.current = setTimeout(async () => {
      const { data, error } = await supabase.rpc("username_available", { p_username: clean });
      setAvail(error ? null : !!data);
    }, 450);
    return () => clearTimeout(timer.current);
  }, [clean, valid]);

  async function submit() {
    if (busy) return;
    setErr("");
    if (!valid) return setErr("Nik 3–20 belgi: faqat lotin harflari, raqam, _ va .");
    const y = parseInt(year, 10);
    if (!/^\d{4}$/.test(year.trim()) || !Number.isInteger(y)) return setErr("Tug'ilgan yilni 4 ta raqam bilan yozing (masalan, 2008).");
    setBusy(true);
    const { data, error } = await supabase.rpc("complete_onboarding", { p_username: clean, p_birth_year: y });
    setBusy(false);
    if (error) return setErr(error.message);
    if (data?.ok) return onDone(data.username);
    if (data?.code === "underage") return setBlocked(true);
    if (data?.code === "done") return onDone(clean);
    setErr(data?.error || "Saqlanmadi, qayta urinib ko'ring.");
  }

  if (blocked) {
    return (
      <View style={st.root}>
        <AnimatedBackground darkMode />
        <View style={st.center}>
          <GlassCard shimmer style={{ padding: 24 }}>
            <Text style={st.title}>Kechirasiz</Text>
            <Text style={st.sub}>Seri Music 13 yoshdan kattalar uchun. Katta bo'lganingizda xush kelibsiz!</Text>
            <PressScale onPress={onLogout}>
              <View style={[st.btn, { backgroundColor: "#ffffff14", borderColor: "#ffffff40" }]}>
                <Text style={st.btnTxt}>Chiqish</Text>
              </View>
            </PressScale>
          </GlassCard>
        </View>
      </View>
    );
  }

  const hint = !clean ? "" : !valid ? "3–20 belgi: a–z, 0–9, _ va ." : avail === "checking" ? "Tekshirilmoqda..." : avail === true ? "✓ Nik bo'sh" : avail === false ? "✗ Bu nik band" : "";
  const hintCol = avail === true ? "#22c55e" : avail === false || (clean && !valid) ? "#ff6b7a" : "#a4a8b6";

  return (
    <View style={st.root}>
      <AnimatedBackground darkMode />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={st.center} keyboardShouldPersistTaps="handled">
          <FadeIn>
            <PulseText style={{ color: RED, fontWeight: "900", letterSpacing: 2, fontSize: 12, textAlign: "center" }}>SERI MUSIC</PulseText>
            <Text style={[st.title, { textAlign: "center", marginTop: 6 }]}>Profilingizni to'ldiring</Text>
            <Text style={[st.sub, { textAlign: "center" }]}>Bu faqat bir marta so'raladi</Text>
          </FadeIn>

          <FadeIn delay={140}>
            <GlassCard shimmer style={{ padding: 18, marginTop: 20 }}>
              <Text style={st.label}>Nik (boshqalarga shu ko'rinadi)</Text>
              <View style={st.inputRow}>
                <Text style={st.at}>@</Text>
                <TextInput
                  style={st.input}
                  value={name}
                  onChangeText={(v) => setName(v.replace(/\s/g, ""))}
                  placeholder="masalan, ogabel"
                  placeholderTextColor="#7b8090"
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={20}
                />
                {avail === "checking" ? <ActivityIndicator size="small" color={RED} /> : null}
              </View>
              <Text style={[st.hint, { color: hintCol }]}>{hint}</Text>

              <Text style={[st.label, { marginTop: 14 }]}>Tug'ilgan yil</Text>
              <TextInput
                style={[st.input, st.box]}
                value={year}
                onChangeText={(v) => setYear(v.replace(/\D/g, "").slice(0, 4))}
                placeholder="masalan, 2008"
                placeholderTextColor="#7b8090"
                keyboardType="number-pad"
                maxLength={4}
              />
              <Text style={[st.hint, { color: "#a4a8b6" }]}>Yoshingiz boshqalarga ko'rinmaydi. Emailingiz ham hech kimga ko'rinmaydi.</Text>

              {err ? <Text style={st.err}>{err}</Text> : null}

              <PressScale onPress={submit}>
                <View style={[st.btn, { backgroundColor: RED + "44", borderColor: RED, opacity: busy ? 0.6 : 1 }]}>
                  {busy ? <ActivityIndicator color="#fff" /> : <Text style={st.btnTxt}>Davom etish</Text>}
                </View>
              </PressScale>
              <Text style={st.logout} onPress={onLogout}>Boshqa akkaunt bilan kirish</Text>
            </GlassCard>
          </FadeIn>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#080a12" },
  center: { flexGrow: 1, justifyContent: "center", padding: 18 },
  title: { color: "#fff", fontSize: 26, fontWeight: "900" },
  sub: { color: "#a4a8b6", fontSize: 14, marginTop: 6, lineHeight: 20 },
  label: { color: "#fff", fontWeight: "800", marginBottom: 8 },
  inputRow: { flexDirection: "row", alignItems: "center", backgroundColor: "#ffffff10", borderColor: "#ffffff30", borderWidth: 1.2, borderRadius: 16, paddingHorizontal: 14 },
  at: { color: RED, fontSize: 18, fontWeight: "900", marginRight: 4 },
  input: { flex: 1, color: "#fff", fontSize: 16, paddingVertical: 13 },
  box: { backgroundColor: "#ffffff10", borderColor: "#ffffff30", borderWidth: 1.2, borderRadius: 16, paddingHorizontal: 14, flex: 0 },
  hint: { fontSize: 12, marginTop: 6, lineHeight: 17 },
  err: { color: "#ff6b7a", marginTop: 12, lineHeight: 19 },
  btn: { marginTop: 18, paddingVertical: 14, borderRadius: 18, borderWidth: 1.4, alignItems: "center", justifyContent: "center", minHeight: 50 },
  btnTxt: { color: "#fff", fontWeight: "900", fontSize: 16 },
  logout: { color: "#8f94a3", textAlign: "center", marginTop: 14, fontSize: 13, textDecorationLine: "underline" },
});
