import React, { useEffect, useRef, useState } from "react";
import { Alert, Animated, Easing, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

const RED = "#ff3048";
let show = null;
const queue = [];

// Butun ilovadagi Alert.alert chaqiruvlarini chiroyli oynaga almashtiradi
Alert.alert = (title, message, buttons) => {
  const item = { title: title || "", message: message || "", buttons: buttons && buttons.length ? buttons : [{ text: "OK" }] };
  if (show) show(item);
  else queue.push(item);
};

function pick(item) {
  const t = `${item.title} ${item.message}`.toLowerCase();
  if (item.buttons.some((b) => b.style === "destructive")) return { icon: "warning", color: "#ff9f1c" };
  if (/xato|kirib bo'lmadi|noto'g'ri|yuborilmadi|bo'lmaydi|to'lgan|topilmadi|chiqing/.test(t)) return { icon: "close-circle", color: "#ff5c6c" };
  if (/yuborildi|saqlandi|qo'yildi|olib tashlandi|tayyor|muvaffaq|rahmat/.test(t)) return { icon: "checkmark-circle", color: "#22c55e" };
  return { icon: "information-circle", color: "#22d3ee" };
}

export function GlassAlertHost() {
  const [cur, setCur] = useState(null);
  const curRef = useRef(null);
  const v = useRef(new Animated.Value(0)).current;

  const open = (item) => {
    if (curRef.current) return queue.push(item);
    curRef.current = item;
    setCur(item);
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 260, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }).start();
  };
  useEffect(() => {
    show = open;
    if (queue.length) open(queue.shift());
    return () => {
      show = null;
    };
    // eslint-disable-next-line
  }, []);

  const close = (btn) => {
    Animated.timing(v, { toValue: 0, duration: 140, useNativeDriver: true }).start(() => {
      curRef.current = null;
      setCur(null);
      if (btn?.onPress) setTimeout(() => btn.onPress(), 30);
      if (queue.length) setTimeout(() => open(queue.shift()), 60);
    });
  };

  if (!cur) return null;
  const { icon, color } = pick(cur);
  const cancel = cur.buttons.find((b) => b.style === "cancel");
  const row = cur.buttons.length <= 2;
  return (
    <Modal visible transparent statusBarTranslucent animationType="none" onRequestClose={() => close(cancel)}>
      <Animated.View style={[st.back, { opacity: v }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => close(cancel)} />
        <Animated.View style={[st.card, { transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }]}>
          <View style={[st.glow, { backgroundColor: color }]} />
          <View style={[st.ic, { borderColor: color + "88", backgroundColor: color + "22" }]}>
            <Ionicons name={icon} size={30} color={color} />
          </View>
          {cur.title ? <Text style={st.title}>{cur.title}</Text> : null}
          {cur.message ? <Text style={st.msg}>{cur.message}</Text> : null}
          <View style={[st.btns, row && { flexDirection: "row" }]}>
            {cur.buttons.map((b, i) => {
              const bad = b.style === "destructive";
              const can = b.style === "cancel";
              const main = !can && (cur.buttons.length === 1 || i === cur.buttons.length - 1 || bad);
              return (
                <Pressable key={i} onPress={() => close(b)} style={[st.btn, row && { flex: 1 }, main ? { backgroundColor: bad ? "#ff3048" : RED } : st.btnGhost]}>
                  <Text style={[st.btnT, !main && { color: "#d6d9e6" }]}>{b.text || "OK"}</Text>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const st = StyleSheet.create({
  back: { flex: 1, backgroundColor: "#000000b8", alignItems: "center", justifyContent: "center", padding: 26 },
  card: { width: "100%", maxWidth: 380, borderRadius: 28, padding: 22, alignItems: "center", borderWidth: 1, borderColor: "#ffffff2a", overflow: "hidden", backgroundColor: "#171326f2" },
  glow: { position: "absolute", top: -70, width: 160, height: 160, borderRadius: 80, opacity: 0.22 },
  ic: { width: 62, height: 62, borderRadius: 31, borderWidth: 1.5, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  title: { color: "#fff", fontSize: 19, fontWeight: "900", textAlign: "center" },
  msg: { color: "#b8bdd0", fontSize: 14, lineHeight: 20, textAlign: "center", marginTop: 8 },
  btns: { alignSelf: "stretch", gap: 10, marginTop: 20 },
  btn: { paddingVertical: 13, borderRadius: 16, alignItems: "center" },
  btnGhost: { backgroundColor: "#ffffff16", borderWidth: 1, borderColor: "#ffffff22" },
  btnT: { color: "#fff", fontWeight: "900", fontSize: 15 },
});
