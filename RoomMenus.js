import React from "react";
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PressScale, RED } from "./GlassUI";

// Xona ichidagi ⋯ menyu va parol oynasi
export default function RoomMenus({ menu, setMenu, pwBox, setPwBox, pw, setPw, isHost, hasPassword, onSave, onLeave }) {
  return (
    <>
      <Modal visible={!!menu} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setMenu(false)}>
        <Pressable style={st.menuBack} onPress={() => setMenu(false)}>
          <View style={st.menu}>
            {isHost ? (
              <Pressable style={st.mi} onPress={() => { setMenu(false); setPwBox(true); }}>
                <Ionicons name="lock-closed" size={18} color="#fff" />
                <Text style={st.mt}>{hasPassword ? "Parolni o'zgartirish" : "Parol qo'yish"}</Text>
              </Pressable>
            ) : null}
            {isHost && hasPassword ? (
              <Pressable style={st.mi} onPress={() => onSave(true)}>
                <Ionicons name="lock-open" size={18} color="#fff" />
                <Text style={st.mt}>Parolni olib tashlash</Text>
              </Pressable>
            ) : null}
            <Pressable style={st.mi} onPress={onLeave}>
              <Ionicons name="log-out" size={18} color="#ff6b6b" />
              <Text style={[st.mt, { color: "#ff6b6b" }]}>Chiqish</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
      <Modal visible={!!pwBox} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setPwBox(false)}>
        <Pressable style={st.pwBack} onPress={() => setPwBox(false)}>
          <Pressable style={st.pwBox} onPress={() => {}}>
            <Text style={st.name}>Xona paroli</Text>
            <TextInput style={st.pwIn} value={pw} onChangeText={setPw} placeholder="3–20 belgi" placeholderTextColor="#8a8fa3" maxLength={20} autoFocus autoCapitalize="none" />
            <PressScale onPress={() => onSave(false)}>
              <View style={st.pwGo}><Text style={st.pwGoT}>Saqlash</Text></View>
            </PressScale>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const st = StyleSheet.create({
  name: { color: "#fff", fontSize: 18, fontWeight: "900" },
  menuBack: { ...StyleSheet.absoluteFillObject },
  menu: { position: "absolute", top: 92, right: 12, backgroundColor: "#171326", borderRadius: 16, borderWidth: 1, borderColor: "#ffffff26", paddingVertical: 6, minWidth: 200, elevation: 20 },
  mi: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 13 },
  mt: { color: "#fff", fontWeight: "700", fontSize: 15 },
  pwBack: { ...StyleSheet.absoluteFillObject, backgroundColor: "#000000aa", paddingHorizontal: 24, paddingTop: 140 },
  pwBox: { backgroundColor: "#12101e", borderRadius: 22, padding: 18, borderWidth: 1, borderColor: "#ffffff22" },
  pwIn: { color: "#fff", borderWidth: 1, borderColor: "#ffffff30", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, marginTop: 14, backgroundColor: "#00000040" },
  pwGo: { marginTop: 14, backgroundColor: RED, borderRadius: 16, paddingVertical: 13, alignItems: "center" },
  pwGoT: { color: "#fff", fontWeight: "900", fontSize: 15 },
});
