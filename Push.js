import React, { useEffect, useState } from "react";
import { AppState, Platform, StyleSheet, Switch, Text, View } from "react-native";
import Constants from "expo-constants";
import { supabase } from "./src/supabase";

// Bildirishnomalar. Modul yangi build'da bor; eski build'da yo'q bo'lsa ilova buzilmasin.
let N = null;
try {
  N = require("expo-notifications");
} catch (e) {
  N = null;
}

let done = false;
async function register() {
  if (!N || done) return;
  try {
    const { data: s } = await supabase.auth.getSession();
    if (!s?.session) return;
    if (Platform.OS === "android") {
      await N.setNotificationChannelAsync("default", { name: "Seri Music", importance: N.AndroidImportance.MAX, vibrationPattern: [0, 250, 250, 250], lightColor: "#ff3048" });
    }
    let { status } = await N.getPermissionsAsync();
    if (status !== "granted") ({ status } = await N.requestPermissionsAsync());
    if (status !== "granted") return;
    const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
    const tok = (await N.getExpoPushTokenAsync({ projectId })).data;
    const { error } = await supabase.rpc("save_push_token", { p_token: tok });
    if (!error) done = true;
  } catch (e) {}
}

// Kirgandan keyin ~20 soniya o'tib ruxsat so'raydi va qurilma manzilini saqlaydi
export function PushController() {
  useEffect(() => {
    if (!N) return;
    try {
      N.setNotificationHandler({
        handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
      });
    } catch (e) {}
    const t = setTimeout(register, 20000);
    const { data: sub } = supabase.auth.onAuthStateChange((ev) => {
      if (ev === "SIGNED_IN") {
        done = false;
        setTimeout(register, 20000);
      }
      if (ev === "SIGNED_OUT") done = false;
    });
    const app = AppState.addEventListener("change", (x) => x === "active" && register());
    return () => {
      clearTimeout(t);
      sub?.subscription?.unsubscribe?.();
      app.remove();
    };
  }, []);
  return null;
}

// Sozlamalar ichida: qaysi bildirishnomalarni olish
export function PushPrefs({ textCol = "#fff", subCol = "#9a9dab" }) {
  const [p, setP] = useState(null);
  useEffect(() => {
    supabase.rpc("my_push_prefs").then(({ data }) => setP(data || { new_tracks: true, social: true, announce: true }));
  }, []);
  if (!N || !p) return null;
  const upd = (k, v) => {
    const n = { ...p, [k]: v };
    setP(n);
    supabase.rpc("set_push_prefs", { p_new: n.new_tracks, p_social: n.social, p_announce: n.announce });
  };
  const rows = [
    ["new_tracks", "Yangi qo'shiqlar", "yangi musiqa qo'shilganda"],
    ["social", "Do'stlar va chat", "yangi kuzatuvchi va xabarlar"],
    ["announce", "E'lonlar", "ilova yangiliklari"],
  ];
  return (
    <View>
      <Text style={[st.h, { color: textCol }]}>Bildirishnomalar</Text>
      {rows.map(([k, l, sub]) => (
        <View key={k} style={st.row}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={[st.l, { color: textCol }]}>{l}</Text>
            <Text style={[st.s, { color: subCol }]}>{sub}</Text>
          </View>
          <Switch value={!!p[k]} onValueChange={(v) => upd(k, v)} trackColor={{ true: "#ff3048" }} />
        </View>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  h: { fontSize: 16, fontWeight: "900", marginBottom: 8 },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 8 },
  l: { fontSize: 15, fontWeight: "700" },
  s: { fontSize: 12, marginTop: 2 },
});
