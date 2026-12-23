import React from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import TrackAdmin from "./TrackAdmin";

// Moderator paneli: faqat qo'shiq qo'shish va tahrirlash
export default function ModeratorPanel() {
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={s.title}>Moderator paneli</Text>
      <TrackAdmin />
    </ScrollView>
  );
}

const s = StyleSheet.create({ title: { color: "#fff", fontSize: 22, fontWeight: "900" } });
