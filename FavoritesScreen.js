import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { supabase } from "./src/supabase";

export default function FavoritesScreen({
  movies = [],
  user,
  renderCard,
  lang = "uz",
  darkMode = true,
  refreshKey = 0,
}) {
  const [favIds, setFavIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const isRu = lang === "ru";
  const titleCol = darkMode ? "#ffffff" : "#111318";
  const mutedCol = darkMode ? "#8f94a3" : "#646b7d";

  const loadFavorites = useCallback(async () => {
    if (!user?.id) {
      setFavIds([]);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("favorites")
      .select("movie_id, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (!error && data) {
      setFavIds(data.map((row) => String(row.movie_id)));
    }
    setLoading(false);
    setRefreshing(false);
  }, [user?.id]);

  useEffect(() => {
    setLoading(true);
    loadFavorites();
  }, [loadFavorites, refreshKey]);

  const favMovies = favIds
    .map((id) => movies.find((m) => String(m.id) === String(id)))
    .filter(Boolean);

  return (
    <View style={s.screen}>
      <Text style={[s.title, { color: titleCol }]}>
        {isRu ? "Избранное" : "Sevimlilar"}
      </Text>

      {loading ? (
        <ActivityIndicator color="#ff3048" style={{ marginTop: 30 }} />
      ) : (
        <FlatList
          style={{ flex: 1 }}
          data={favMovies}
          numColumns={2}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 20 }}
          renderItem={({ item }) => renderCard(item)}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadFavorites();
              }}
              tintColor="#ff3048"
            />
          }
          ListEmptyComponent={
            <Text style={[s.empty, { color: mutedCol }]}>
              {isRu
                ? "В избранном пока пусто. Нажмите сердечко на фильме."
                : "Sevimlilar hozircha bo‘sh. Filmdagi yurakcha tugmasini bosing."}
            </Text>
          }
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1 },
  title: { fontSize: 26, fontWeight: "800", margin: 20, marginBottom: 12 },
  empty: { textAlign: "center", marginTop: 40, paddingHorizontal: 24, lineHeight: 20 },
});