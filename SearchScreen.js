import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

// Animatsiyali qidiruv paneli (Glow + Float label + Focus ring uslubi).
// Qo'shimcha paket kerak emas -> faqat `eas update` yetadi.

const ACCENT = "#ff3048";
const BAR_H = 58;

export default function SearchScreen({ movies, renderCard, lang = "uz", darkMode = true }) {
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef(null);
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
  const iconBg = darkMode ? "#ffffff12" : "#00000010";

  // --- animatsiyalar ---
  const focusN = useRef(new Animated.Value(0)).current; // native: nur, ikonka, label
  const focusJ = useRef(new Animated.Value(0)).current; // JS: border rangi
  const breathe = useRef(new Animated.Value(0)).current; // fokusdagi "nafas"
  const lift = focusN.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

  const floated = focused || text.length > 0;
  const labelAnim = useRef(new Animated.Value(floated ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(focusN, {
        toValue: focused ? 1 : 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(focusJ, {
        toValue: focused ? 1 : 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();
  }, [focused]);

  useEffect(() => {
    Animated.timing(labelAnim, {
      toValue: floated ? 1 : 0,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [floated]);

  useEffect(() => {
    if (!focused) {
      breathe.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breathe, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [focused]);

  const glowPulse = breathe.interpolate({
    inputRange: [0, 1],
    outputRange: [0.75, 1.15],
  });
  const glow1 = Animated.multiply(
    focusN.interpolate({ inputRange: [0, 1], outputRange: [0, 0.22] }),
    glowPulse
  );
  const glow2 = Animated.multiply(
    focusN.interpolate({ inputRange: [0, 1], outputRange: [0, 0.1] }),
    glowPulse
  );

  const borderColor = focusJ.interpolate({
    inputRange: [0, 1],
    outputRange: [borderCol, ACCENT],
  });

  const label = isRu ? "Название, жанр или год" : "Nomi, janri yoki yili";

  return (
    <View style={s.screen}>
      <Text style={[s.title, { color: titleCol }]}>{isRu ? "Поиск" : "Qidiruv"}</Text>

      <View style={s.wrap}>
        {/* Yumshoq nur (ikki qatlam) */}
        <Animated.View
          pointerEvents="none"
          style={[s.glow, s.glowOuter, { opacity: glow2 }]}
        />
        <Animated.View
          pointerEvents="none"
          style={[s.glow, s.glowInner, { opacity: glow1 }]}
        />

        <Animated.View
          style={[
            s.bar,
            {
              backgroundColor: inputBg,
              borderColor,
              transform: [
                {
                  scale: lift.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.015],
                  }),
                },
              ],
            },
          ]}
        >
          {/* Chap ikonka (aylana ichida) */}
          <Animated.View
            style={[
              s.iconCircle,
              {
                backgroundColor: iconBg,
                transform: [
                  {
                    scale: focusN.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 1.08],
                    }),
                  },
                ],
              },
            ]}
          >
            <Ionicons
              name="search"
              size={20}
              color={focused ? ACCENT : placeholderCol}
            />
          </Animated.View>

          {/* Suzuvchi label */}
          <Animated.Text
            pointerEvents="none"
            numberOfLines={1}
            style={[
              s.floatLabel,
              {
                color: focused ? ACCENT : placeholderCol,
                transform: [
                  {
                    translateY: labelAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, -13],
                    }),
                  },
                  {
                    scale: labelAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 0.74],
                    }),
                  },
                ],
              },
            ]}
          >
            {label}
          </Animated.Text>

          <TextInput
            ref={inputRef}
            value={text}
            onChangeText={setText}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            selectionColor={ACCENT}
            returnKeyType="search"
            style={[s.input, { color: titleCol }]}
          />

          {/* O'ng tomonda: tozalash tugmasi */}
          {text.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setText("");
                inputRef.current?.focus();
              }}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={s.clear}
              accessibilityRole="button"
              accessibilityLabel={isRu ? "Очистить" : "Tozalash"}
            >
              <Ionicons name="close-circle" size={22} color={placeholderCol} />
            </TouchableOpacity>
          )}
        </Animated.View>
      </View>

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
  wrap: {
    marginHorizontal: 16,
    marginBottom: 16,
    height: BAR_H,
    justifyContent: "center",
  },
  glow: {
    position: "absolute",
    backgroundColor: ACCENT,
  },
  glowInner: {
    left: -4,
    right: -4,
    top: -4,
    bottom: -4,
    borderRadius: BAR_H / 2 + 4,
  },
  glowOuter: {
    left: -10,
    right: -10,
    top: -10,
    bottom: -10,
    borderRadius: BAR_H / 2 + 10,
  },
  bar: {
    height: BAR_H,
    borderRadius: BAR_H / 2,
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  floatLabel: {
    position: "absolute",
    left: 62,
    right: 50,
    fontSize: 16,
    transformOrigin: "left center",
  },
  input: {
    flex: 1,
    height: BAR_H,
    marginLeft: 12,
    paddingTop: 16,
    paddingBottom: 0,
    fontSize: 16,
  },
  clear: { paddingHorizontal: 8 },
  empty: { textAlign: "center", marginTop: 40 },
});
