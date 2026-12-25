import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

// "Glow Trail" tab bar: bosilgan tabga yorqin kometa uchib boradi
// va ortida so'nib boruvchi nur izi qoladi.
// Qo'shimcha paket kerak emas (faqat react-native Animated) -> EAS Update bilan ishlaydi.

const ACCENT = "#ff3048";
const TRAIL = 7; // iz nuqtalari soni
const HEAD = 7; // kometa boshi o'lchami
const HALO = 22; // kometa atrofidagi yorug'lik
const SLOT_H = 5; // kometa yuradigan qator balandligi

export default function TabBar({ tab, setTab, lang = "uz", darkMode = true }) {
  const isRu = lang === "ru";
  const items = [
    { key: "home", label: isRu ? "Главная" : "Asosiy", icon: "home" },
    { key: "search", label: isRu ? "Поиск" : "Qidiruv", icon: "search" },
    { key: "battle", label: "Battle", icon: "flash" },
    {
      key: "favorites",
      label: isRu ? "Избранное" : "Sevimlilar",
      icon: "heart",
    },
    { key: "game", label: isRu ? "Игра" : "O'yin", icon: "game-controller" },
    { key: "profile", label: isRu ? "Профиль" : "Profil", icon: "person" },
  ];

  const barBg = darkMode ? "#151824" : "#ffffff";
  const borderCol = darkMode ? "#ffffff1a" : "#00000018";
  const inactiveCol = darkMode ? "#9a9dab" : "#646b7d";

  const activeIndex = Math.max(
    0,
    items.findIndex((i) => i.key === tab)
  );

  const [barW, setBarW] = useState(0);
  const itemW = barW ? (barW - 2) / items.length : 0; // 2 = chap/o'ng border

  // Kometa boshi (0) va iz nuqtalari (1..TRAIL-1) uchun X pozitsiyalar
  const xs = useRef(
    Array.from({ length: TRAIL }, () => new Animated.Value(0))
  ).current;
  const trailOp = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const acts = useRef(
    items.map((_, i) => new Animated.Value(i === activeIndex ? 1 : 0))
  ).current;
  const prevIndex = useRef(activeIndex);

  const centerOf = (idx) => itemW * idx + itemW / 2;

  // O'lcham o'zgarganda (birinchi chizilish / burilish) kometani animatsiyasiz joylash
  useEffect(() => {
    if (!itemW) return;
    xs.forEach((x) => x.setValue(centerOf(activeIndex)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemW]);

  // Tab o'zgarganda: kometa uchadi, ikonka yorishadi
  useEffect(() => {
    if (prevIndex.current === activeIndex) return;
    prevIndex.current = activeIndex;

    acts.forEach((a, i) => {
      const on = i === activeIndex;
      Animated.timing(a, {
        toValue: on ? 1 : 0,
        duration: on ? 260 : 160,
        delay: on ? 170 : 0,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    });

    if (!itemW) return;
    const target = centerOf(activeIndex);

    trailOp.setValue(1);
    Animated.parallel([
      // Har bir keyingi nuqta sekinroq -> cho'zilgan nur izi hosil bo'ladi
      ...xs.map((x, i) =>
        Animated.timing(x, {
          toValue: target,
          duration: 330 + i * 48,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        })
      ),
      Animated.sequence([
        Animated.delay(140),
        Animated.timing(trailOp, {
          toValue: 0,
          duration: 560,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
      // yetib borganda kichik "chaqnash"
      Animated.sequence([
        Animated.delay(300),
        Animated.timing(pulse, {
          toValue: 1.9,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 260,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex]);

  return (
    <View
      style={[s.bar, { backgroundColor: barBg, borderColor: borderCol }]}
      onLayout={(e) => setBarW(e.nativeEvent.layout.width)}
    >
      {items.map(({ key, label, icon }, i) => {
        const act = acts[i];
        return (
          <TouchableOpacity
            key={key}
            style={s.item}
            onPress={() => setTab(key)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: i === activeIndex }}
          >
            <View style={s.iconBox}>
              <Animated.View
                style={[
                  s.iconGlow,
                  {
                    opacity: act.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, 0.2],
                    }),
                    transform: [
                      {
                        scale: act.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.5, 1],
                        }),
                      },
                    ],
                  },
                ]}
              />
              <Animated.View
                style={{
                  transform: [
                    {
                      scale: act.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, 1.15],
                      }),
                    },
                  ],
                }}
              >
                <Animated.View
                  style={{
                    opacity: act.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 0],
                    }),
                  }}
                >
                  <Ionicons
                    name={icon + "-outline"}
                    size={25}
                    color={inactiveCol}
                  />
                </Animated.View>
                <Animated.View style={[s.abs, { opacity: act }]}>
                  <Ionicons name={icon} size={25} color={ACCENT} />
                </Animated.View>
              </Animated.View>
            </View>

            <View style={s.labelBox}>
              <Animated.Text
                numberOfLines={1}
                style={[
                  s.label,
                  {
                    color: inactiveCol,
                    opacity: act.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 0],
                    }),
                  },
                ]}
              >
                {label}
              </Animated.Text>
              <Animated.Text
                numberOfLines={1}
                style={[s.label, s.abs, { color: ACCENT, opacity: act }]}
              >
                {label}
              </Animated.Text>
            </View>

            {/* kometa uchun joy (balandlik o'zgarmasligi uchun) */}
            <View style={{ height: SLOT_H, marginTop: 4 }} />
          </TouchableOpacity>
        );
      })}

      {/* Kometa: iz nuqtalari + yorqin bosh */}
      {itemW > 0 && (
        <View pointerEvents="none" style={s.cometLayer}>
          {xs
            .map((x, i) => ({ x, i }))
            .slice(1)
            .reverse()
            .map(({ x, i }) => {
              const size = Math.max(2.5, HEAD * (1 - i * 0.1));
              return (
                <Animated.View
                  key={"t" + i}
                  style={[
                    s.slot,
                    {
                      opacity: trailOp.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, 0.7 * (1 - i / TRAIL)],
                      }),
                      transform: [{ translateX: x }],
                    },
                  ]}
                >
                  <View
                    style={{
                      position: "absolute",
                      left: -size / 2,
                      top: (SLOT_H - size) / 2,
                      width: size,
                      height: size,
                      borderRadius: size / 2,
                      backgroundColor: ACCENT,
                    }}
                  />
                </Animated.View>
              );
            })}

          <Animated.View
            style={[s.slot, { transform: [{ translateX: xs[0] }] }]}
          >
            <Animated.View
              style={[
                s.halo,
                { width: HALO, height: HALO, borderRadius: HALO / 2 },
                {
                  left: -HALO / 2,
                  top: (SLOT_H - HALO) / 2,
                  transform: [{ scale: pulse }],
                },
              ]}
            />
            <View
              style={[
                s.head,
                {
                  left: -HEAD / 2,
                  top: (SLOT_H - HEAD) / 2,
                },
              ]}
            />
          </Animated.View>
        </View>
      )}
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
  iconBox: {
    width: 40,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  iconGlow: {
    position: "absolute",
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: ACCENT,
  },
  labelBox: { marginTop: 4, alignSelf: "stretch", justifyContent: "center" },
  label: { fontSize: 11, fontWeight: "600", textAlign: "center" },
  abs: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  // kometa qatlami: barning pastki qismida, kometa qatori bilan bir chiziqda
  cometLayer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 10,
    height: SLOT_H,
  },
  slot: { position: "absolute", left: 0, top: 0, width: 0, height: SLOT_H },
  halo: { position: "absolute", backgroundColor: ACCENT, opacity: 0.35 },
  head: {
    position: "absolute",
    width: HEAD,
    height: HEAD,
    borderRadius: HEAD / 2,
    backgroundColor: "#ff8a98",
    borderWidth: 1.5,
    borderColor: ACCENT,
  },
});
