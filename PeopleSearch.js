import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, TextInput, View } from "react-native";
import { supabase } from "./src/supabase";
import { UserRow, useSocial } from "./Social";

// Qidiruv -> Odamlar: nik bo'yicha izlash va follow bosish
export default function PeopleSearch() {
  const social = useSocial();
  const [q, setQ] = useState("");
  const [rows, setRows] = useState(null);
  const [loading, setLoading] = useState(false);
  const timer = useRef(null);
  const clean = q.trim();

  useEffect(() => {
    clearTimeout(timer.current);
    if (clean.length < 2) {
      setRows(null);
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    timer.current = setTimeout(async () => {
      const { data } = await supabase.rpc("search_users", { p_query: clean });
      setRows(data || []);
      setLoading(false);
    }, 350);
    return () => clearTimeout(timer.current);
  }, [clean]);

  return (
    <View>
      <TextInput
        style={{ color: "#fff", backgroundColor: "#ffffff10", borderColor: "#ffffff28", borderWidth: 1.2, borderRadius: 16, marginHorizontal: 14, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 12 }}
        value={q}
        onChangeText={setQ}
        placeholder="Nik bo'yicha odam qidirish..."
        placeholderTextColor="#7b8090"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <View style={{ paddingHorizontal: 14 }}>
        {loading ? <ActivityIndicator color="#ff3048" style={{ marginTop: 16 }} /> : null}
        {!loading && rows === null ? <Text style={{ color: "#a4a8b6", textAlign: "center", marginTop: 24 }}>Kamida 2 ta belgi yozing</Text> : null}
        {!loading && rows && rows.length === 0 ? <Text style={{ color: "#a4a8b6", textAlign: "center", marginTop: 24 }}>Hech kim topilmadi</Text> : null}
        {(rows || []).map((u) => (
          <UserRow key={u.user_id} u={u} onPress={() => social?.openProfile(u.user_id)} />
        ))}
      </View>
    </View>
  );
}
