import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

// Kayfiyat radiosi: kalit, nom, rang, (belgi qo'yilmagan qo'shiqlar uchun zaxira janrlar)
export const MOODS = [
  { k: "happy", label: "😄 Xursand", color: "#ffc233", genres: ["pop", "estrada", "rep"] },
  { k: "sad", label: "🌧 G'amgin", color: "#6aa3ff", genres: ["lo-fi", "xalq"] },
  { k: "sport", label: "💪 Sport", color: "#ff3048", genres: ["rep", "rok"] },
  { k: "calm", label: "🌙 Tinch", color: "#a855f7", genres: ["lo-fi"] },
  { k: "love", label: "💘 Sevgi", color: "#ff5ea8", genres: ["estrada", "xalq", "pop"] },
  { k: "focus", label: "🎯 Fokus", color: "#22d3ee", genres: ["lo-fi", "rok"] },
];

// Admin uchun: bir nechta kayfiyatni tanlash
export function MoodPicker({ value = [], onChange }) {
  const toggle = (k) => onChange(value.includes(k) ? value.filter((x) => x !== k) : [...value, k]);
  return (
    <View>
      <Text style={st.lab}>Kayfiyat belgisi (kayfiyat radiosi uchun)</Text>
      <View style={st.row}>
        {MOODS.map((m) => {
          const on = value.includes(m.k);
          return (
            <Pressable key={m.k} onPress={() => toggle(m.k)} style={[st.chip, { borderColor: m.color + (on ? "ff" : "55"), backgroundColor: m.color + (on ? "44" : "14") }]}>
              <Text style={st.t}>{m.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  lab: { color: "#b5b9c8", fontWeight: "700", fontSize: 12, marginTop: 10, marginBottom: 6 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 6 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, borderWidth: 1.3 },
  t: { color: "#fff", fontWeight: "800", fontSize: 13 },
});
