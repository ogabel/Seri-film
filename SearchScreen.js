import React, { useState } from "react";
import { FlatList, StyleSheet, Text, TextInput, View } from "react-native";

export default function SearchScreen({ movies, renderCard, lang = "uz", darkMode = true }) {
  const [text, setText] = useState("");
  const q = text.trim().toLowerCase();
  const isRu = lang === "ru";

  const results = movies.filter((m) =>
    [m.title, ...(m.genres || []), String(m.release_year || "")]
      .join(" ")
      .toLowerCase()
      .includes(q)
  );

  const titleCol = darkMode ? "#ffffff" : "#111318";
  const inputBg = darkMode ? "#191b24" : "#f2f4f8";
  const borderCol = darkMode ? "#ffffff26" : "#00000018";
  const placeholderCol = darkMode ? "#8f94a3" : "#646b7d";

  return (
    <View style={s.screen}>
      <Text style={[s.title, { color: titleCol }]}>{isRu ? "Поиск" : "Qidiruv"}</Text>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={isRu ? "Название, жанр или год..." : "Nomi, janri yoki yili..."}
        placeholderTextColor={placeholderCol}
        style={[s.input, { backgroundColor: inputBg, borderColor: borderCol, color: titleCol }]}
      />
      <FlatList
        style={{ flex: 1 }}
        data={results}
        numColumns={2}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 12 }}
        renderItem={({ item }) => renderCard(item)}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <Text style={[s.empty, { color: placeholderCol }]}>
            {isRu ? "Ничего не найдено 😔" : "Hech narsa topilmadi 😔"}
          </Text>
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1 },
  title: { fontSize: 26, fontWeight: "800", margin: 20, marginBottom: 12 },
  input: {
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 15,
    borderRadius: 18,
    borderWidth: 1,
    fontSize: 16,
  },
  empty: { textAlign: "center", marginTop: 40 },
});