import React, { useState } from "react";
import { FlatList, StyleSheet, Text, TextInput, View } from "react-native";

export default function SearchScreen({ movies, renderCard }) {
  const [text, setText] = useState("");
  const q = text.trim().toLowerCase();

  const results = movies.filter((m) =>
    [m.title, ...(m.genres || []), String(m.release_year || "")]
      .join(" ")
      .toLowerCase()
      .includes(q)
  );

  return (
    <View style={s.screen}>
      <Text style={s.title}>Qidiruv</Text>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder="Nomi, janri yoki yili..."
        placeholderTextColor="#8f94a3"
        style={s.input}
      />
      <FlatList
        style={{ flex: 1 }}
        data={results}
        numColumns={2}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 12 }}
        renderItem={({ item }) => renderCard(item)}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Text style={s.empty}>Hech narsa topilmadi 😔</Text>}
      />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1 },
  title: { color: "#fff", fontSize: 26, fontWeight: "800", margin: 20, marginBottom: 12 },
  input: {
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 15,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#ffffff26",
    backgroundColor: "#191b24",
    color: "#fff",
    fontSize: 16,
  },
  empty: { color: "#8f94a3", textAlign: "center", marginTop: 40 },
});