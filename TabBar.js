import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

const ITEMS = [
  { key: "home", label: "Asosiy", icon: "home" },
  { key: "search", label: "Qidiruv", icon: "search" },
  { key: "profile", label: "Profil", icon: "person" },
];

export default function TabBar({ tab, setTab }) {
  return (
    <View style={s.bar}>
      {ITEMS.map(({ key, label, icon }) => {
        const active = tab === key;
        return (
          <TouchableOpacity key={key} style={s.item} onPress={() => setTab(key)} activeOpacity={0.7}>
            <Ionicons
              name={active ? icon : icon + "-outline"}
              size={active ? 27 : 24}
              color={active ? "#ff3048" : "#9a9dab"}
            />
            <Text style={[s.label, active && s.labelActive]}>{label}</Text>
            <View style={[s.dot, { opacity: active ? 1 : 0 }]} />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: "auto",
    marginHorizontal: 16,
    marginBottom: 14,
    paddingVertical: 10,
    backgroundColor: "#151824",
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "#ffffff1a",
    elevation: 12,
  },
  item: { flex: 1, alignItems: "center" },
  label: { color: "#9a9dab", fontSize: 12, marginTop: 4, fontWeight: "600" },
  labelActive: { color: "#ff3048" },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: "#ff3048", marginTop: 4 },
});