import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

// SERI FILM — "shisha" (glass) dizayn bo'laklari.
// Faqat react-native Animated ishlatilgan -> yangi paket kerak emas, `eas update` yetadi.

export const RED = "#ff3048";

// ---------- Yumshoq nur doirasi (blur o'rniga bir nechta qatlam) ----------
export function FloatOrb({
  size = 200,
  color = RED,
  style,
  base = 0.3,
  drift = 20,
  duration = 6000,
  delay = 0,
}) {
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const anim = Animated.sequence([
      Animated.delay(delay),
      Animated.loop(
        Animated.sequence([
          Animated.timing(t, {
            toValue: 1,
            duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(t, {
            toValue: 0,
            duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ])
      ),
    ]);
    anim.start();
    return () => anim.stop();
  }, []);

  const layers = [
    { k: 1, o: 0.1 },
    { k: 0.74, o: 0.14 },
    { k: 0.5, o: 0.2 },
    { k: 0.28, o: 0.3 },
  ];

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: "absolute", width: size, height: size },
        style,
        {
          transform: [
            {
              translateX: t.interpolate({
                inputRange: [0, 1],
                outputRange: [-drift, drift],
              }),
            },
            {
              translateY: t.interpolate({
                inputRange: [0, 1],
                outputRange: [drift * 0.6, -drift * 0.6],
              }),
            },
            {
              scale: t.interpolate({
                inputRange: [0, 1],
                outputRange: [0.92, 1.1],
              }),
            },
          ],
        },
      ]}
    >
      {layers.map((l, i) => {
        const d = size * l.k;
        return (
          <View
            key={i}
            style={{
              position: "absolute",
              left: (size - d) / 2,
              top: (size - d) / 2,
              width: d,
              height: d,
              borderRadius: d / 2,
              backgroundColor: color,
              opacity: Math.min(1, l.o * base * 2),
            }}
          />
        );
      })}
    </Animated.View>
  );
}

// ---------- Butun ekran orqa foni: suzib yuruvchi rangli nurlar ----------
export function AnimatedBackground({ darkMode = true }) {
  const k = darkMode ? 1 : 0.45;
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}
    >
      <FloatOrb
        size={340}
        color={RED}
        base={0.5 * k}
        drift={26}
        duration={7000}
        style={{ top: -110, right: -120 }}
      />
      <FloatOrb
        size={380}
        color="#c4124f"
        base={0.42 * k}
        drift={30}
        duration={9000}
        delay={600}
        style={{ bottom: 60, left: -170 }}
      />
      <FloatOrb
        size={300}
        color="#4b2bd6"
        base={0.3 * k}
        drift={24}
        duration={8000}
        delay={1200}
        style={{ top: "42%", right: -150 }}
      />
    </View>
  );
}

// ---------- Paydo bo'lish animatsiyasi ----------
export function FadeIn({ children, delay = 0, distance = 26, style }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 520,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, []);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: v,
          transform: [
            {
              translateY: v.interpolate({
                inputRange: [0, 1],
                outputRange: [distance, 0],
              }),
            },
            {
              scale: v.interpolate({
                inputRange: [0, 1],
                outputRange: [0.96, 1],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

// ---------- Bosganda prujinadek qisilish ----------
export function PressScale({ onPress, children, style, scaleTo = 0.96 }) {
  const sc = useRef(new Animated.Value(1)).current;
  const to = (v) =>
    Animated.spring(sc, {
      toValue: v,
      friction: 5,
      tension: 220,
      useNativeDriver: true,
    }).start();
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => to(scaleTo)}
      onPressOut={() => to(1)}
    >
      <Animated.View style={[style, { transform: [{ scale: sc }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

// ---------- Yaltirab o'tuvchi nur ----------
function Shimmer() {
  const x = useRef(new Animated.Value(-120)).current;
  const [w, setW] = useState(0);

  useEffect(() => {
    if (!w) return;
    x.setValue(-120);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(x, {
          toValue: w + 120,
          duration: 1500,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.delay(2600),
        Animated.timing(x, {
          toValue: -120,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [w]);

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
    >
      <Animated.View
        style={{
          position: "absolute",
          top: -80,
          bottom: -80,
          width: 46,
          backgroundColor: "#ffffff",
          opacity: 0.09,
          transform: [{ translateX: x }, { rotate: "18deg" }],
        }}
      />
    </View>
  );
}

// ---------- Shisha karta ----------
export function GlassCard({
  children,
  style,
  darkMode = true,
  shimmer = false,
  tint = RED,
}) {
  return (
    <View
      style={[
        gl.card,
        {
          backgroundColor: darkMode ? tint + "16" : "#ffffffb8",
          borderColor: darkMode ? "#ffffff2e" : "#00000014",
        },
        style,
      ]}
    >
      {children}
      {/* yuqoridagi yorug' chiziq (shisha qirrasi) */}
      <View pointerEvents="none" style={gl.rim} />
      {shimmer && <Shimmer />}
    </View>
  );
}

// ---------- Miltillovchi yozuv ----------
export function PulseText({ children, style }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, {
          toValue: 1,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(v, {
          toValue: 0,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <Animated.Text
      style={[
        style,
        { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) },
      ]}
    >
      {children}
    </Animated.Text>
  );
}

// ---------- Shisha qidiruv paneli ----------
export function GlassInput({
  value,
  onChangeText,
  placeholder,
  darkMode = true,
  textCol = "#fff",
  mutedCol = "#a4a8b6",
}) {
  const f = useRef(new Animated.Value(0)).current; // JS (border rangi)
  const g = useRef(new Animated.Value(0)).current; // native (nur, masshtab)

  const go = (to) =>
    Animated.parallel([
      Animated.timing(f, {
        toValue: to,
        duration: 240,
        useNativeDriver: false,
      }),
      Animated.timing(g, {
        toValue: to,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

  const borderColor = f.interpolate({
    inputRange: [0, 1],
    outputRange: [darkMode ? "#ffffff2e" : "#00000018", RED],
  });

  return (
    <View style={gl.inputWrap}>
      <Animated.View
        pointerEvents="none"
        style={[
          gl.inputGlow,
          { opacity: g.interpolate({ inputRange: [0, 1], outputRange: [0, 0.22] }) },
        ]}
      />
      <Animated.View
        style={{
          transform: [
            {
              scale: g.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 1.012],
              }),
            },
          ],
        }}
      >
      <Animated.View
        style={[
          gl.inputBar,
          {
            backgroundColor: darkMode ? "#ffffff12" : "#ffffffbb",
            borderColor,
          },
        ]}
      >
        <Ionicons name="search" size={20} color={mutedCol} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={mutedCol}
          selectionColor={RED}
          onFocus={() => go(1)}
          onBlur={() => go(0)}
          style={[gl.inputText, { color: textCol }]}
        />
        {value ? (
          <Ionicons
            name="close-circle"
            size={20}
            color={mutedCol}
            onPress={() => onChangeText("")}
          />
        ) : null}
      </Animated.View>
      </Animated.View>
    </View>
  );
}

// ---------- Shisha chip (kategoriya tugmasi) ----------
export function GlassChip({ label, active, onPress, darkMode = true, textCol }) {
  const a = useRef(new Animated.Value(active ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(a, {
      toValue: active ? 1 : 0,
      friction: 6,
      tension: 140,
      useNativeDriver: true,
    }).start();
  }, [active]);

  return (
    <PressScale onPress={onPress} style={{ marginRight: 8 }} scaleTo={0.92}>
      <View
        style={[
          gl.chip,
          {
            backgroundColor: darkMode ? "#ffffff10" : "#ffffffaa",
            borderColor: active ? RED : darkMode ? "#ffffff26" : "#00000018",
          },
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: RED,
              opacity: a.interpolate({ inputRange: [0, 1], outputRange: [0, 0.32] }),
              transform: [
                {
                  scale: a.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.5, 1],
                  }),
                },
              ],
            },
          ]}
        />
        <Text
          style={{
            color: active ? "#fff" : textCol,
            fontWeight: active ? "700" : "500",
          }}
        >
          {label}
        </Text>
      </View>
    </PressScale>
  );
}

// ---------- Poster ustidagi yaltiroq qatlam + yil belgisi ----------
export function PosterGloss({ year }) {
  return (
    <>
      <View pointerEvents="none" style={gl.gloss} />
      {["12%", "24%", "36%", "48%"].map((h) => (
        <View
          key={h}
          pointerEvents="none"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: h,
            backgroundColor: "#000",
            opacity: 0.12,
          }}
        />
      ))}
      {year ? (
        <View style={gl.badge}>
          <Text style={gl.badgeText}>{year}</Text>
        </View>
      ) : null}
    </>
  );
}

// ---------- Parallaks scroll: banner pastga siljiganda kichrayib so'nadi ----------
export function ParallaxScroll({ header, children, contentContainerStyle }) {
  const y = useRef(new Animated.Value(0)).current;
  return (
    <Animated.ScrollView
      contentContainerStyle={contentContainerStyle}
      scrollEventThrottle={16}
      showsVerticalScrollIndicator={false}
      onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], {
        useNativeDriver: true,
      })}
    >
      <Animated.View
        style={{
          opacity: y.interpolate({
            inputRange: [0, 240],
            outputRange: [1, 0.3],
            extrapolate: "clamp",
          }),
          transform: [
            {
              translateY: y.interpolate({
                inputRange: [0, 300],
                outputRange: [0, 14],
                extrapolate: "clamp",
              }),
            },
            {
              scale: y.interpolate({
                inputRange: [-200, 0, 300],
                outputRange: [1.08, 1, 0.94],
                extrapolate: "clamp",
              }),
            },
          ],
        }}
      >
        {header}
      </Animated.View>
      {children}
    </Animated.ScrollView>
  );
}

const gl = StyleSheet.create({
  card: {
    borderRadius: 26,
    borderWidth: 1,
    overflow: "hidden",
  },
  rim: {
    position: "absolute",
    top: 0,
    left: 22,
    right: 22,
    height: 1,
    backgroundColor: "#ffffff66",
  },
  inputWrap: { marginHorizontal: 14, marginVertical: 8, justifyContent: "center" },
  inputGlow: {
    position: "absolute",
    left: -6,
    right: -6,
    top: -6,
    bottom: -6,
    borderRadius: 26,
    backgroundColor: RED,
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1.5,
  },
  inputText: { flex: 1, paddingVertical: 14, paddingHorizontal: 10, fontSize: 15 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
  },
  gloss: {
    position: "absolute",
    top: -50,
    left: -10,
    width: 60,
    height: 300,
    backgroundColor: "#ffffff",
    opacity: 0.07,
    transform: [{ rotate: "24deg" }],
  },
  badge: {
    position: "absolute",
    top: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: "#00000066",
    borderWidth: 1,
    borderColor: "#ffffff33",
  },
  badgeText: { color: "#fff", fontSize: 11, fontWeight: "700" },
});
