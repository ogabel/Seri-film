import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function TabBar({ tab, setTab, lang = "uz", darkMode = true }) {
  const isRu = lang === "ru";
  const items = [
    { key: "home", label: isRu ? "Главная" : "Asosiy", icon: "home" },
    { key: "search", label: isRu ? "Поиск" : "Qidiruv", icon: "search" },
    {
      key: "favorites",
      label: isRu ? "Избранное" : "Sevimlilar",
      icon: "heart",
    },
    { key: "profile", label: isRu ? "Профиль" : "Profil", icon: "person" },
  ];

  const barBg = darkMode ? "#151824" : "#ffffff";
  const borderCol = darkMode ? "#ffffff1a" : "#00000018";
  const inactiveCol = darkMode ? "#9a9dab" : "#646b7d";

  return (
    <View style={[s.bar, { backgroundColor: barBg, borderColor: borderCol }]}>
      {items.map(({ key, label, icon }) => {
        const active = tab === key;
        return (
          <TouchableOpacity
            key={key}
            style={s.item}
            onPress={() => setTab(key)}
            activeOpacity={0.7}
          >
            <Ionicons
              name={active ? icon : icon + "-outline"}
              size={active ? 27 : 24}
              color={active ? "#ff3048" : inactiveCol}
            />
            <Text
              numberOfLines={1}
              style={[s.label, { color: active ? "#ff3048" : inactiveCol }]}
            >
              {label}
            </Text>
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
    marginHorizontal: 14,
    marginBottom: 14,
    paddingVertical: 10,
    borderRadius: 28,
    borderWidth: 1,
    elevation: 12,
  },
  item: { flex: 1, alignItems: "center", paddingHorizontal: 2 },
  label: { fontSize: 11, marginTop: 4, fontWeight: "600" },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#ff3048",
    marginTop: 4,
  },
});