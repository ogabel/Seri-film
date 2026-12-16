import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { FadeIn, PressScale, RED } from "./GlassUI";

// Viktorina uchun animatsiyali bo'laklar (QuizScreen.js ishlatadi).

export const Q_SECONDS = 20; // bir savolga vaqt
export const GOLD = "#ffc233";
export const GREEN = "#22c55e";
export const BAD = "#ef4444";

// ---------- Raqam sanab chiqish animatsiyasi ----------
export function CountUp({ value, style, duration = 900 }) {
  const v = useRef(new Animated.Value(value)).current;
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const id = v.addListener(({ value: x }) => setShown(Math.round(x)));
    return () => v.removeListener(id);
  }, []);
  useEffect(() => {
    Animated.timing(v, {
      toValue: value,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [value]);
  return <Text style={style}>{shown}</Text>;
}

// ---------- Tanga yomg'iri / portlash ----------
export function CoinBurst({ burstKey, count = 14, big = false, emoji = "🪙" }) {
  const spec = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const ang = (i / count) * Math.PI * 2 + Math.random() * 0.5;
        const dist = (big ? 120 : 70) + Math.random() * (big ? 130 : 60);
        return {
          x: Math.cos(ang) * dist,
          y: Math.sin(ang) * dist - 50,
          rot: (Math.random() - 0.5) * 720,
          size: 18 + Math.random() * 14,
        };
      }),
    [count, big]
  );
  const vals = useRef(Array.from({ length: 40 }, () => new Animated.Value(0))).current;

  useEffect(() => {
    if (!burstKey) return;
    const anims = spec.map((_, i) => {
      vals[i].setValue(0);
      return Animated.timing(vals[i], {
        toValue: 1,
        duration: 950 + (i % 5) * 90,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      });
    });
    Animated.stagger(18, anims).start();
  }, [burstKey]);

  return (
    <View pointerEvents="none" style={s.burstLayer}>
      {spec.map((p, i) => (
        <Animated.Text
          key={i}
          style={{
            position: "absolute",
            fontSize: p.size,
            opacity: vals[i].interpolate({
              inputRange: [0, 0.12, 0.7, 1],
              outputRange: [0, 1, 1, 0],
            }),
            transform: [
              {
                translateX: vals[i].interpolate({ inputRange: [0, 1], outputRange: [0, p.x] }),
              },
              {
                translateY: vals[i].interpolate({
                  inputRange: [0, 0.6, 1],
                  outputRange: [0, p.y, p.y + 70],
                }),
              },
              {
                rotate: vals[i].interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0deg", `${p.rot}deg`],
                }),
              },
              {
                scale: vals[i].interpolate({
                  inputRange: [0, 0.2, 1],
                  outputRange: [0.3, 1.2, 0.8],
                }),
              },
            ],
          }}
        >
          {emoji}
        </Animated.Text>
      ))}
    </View>
  );
}

// ---------- Tebranib turuvchi katta emoji ----------
export function Bob({ children, style }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(v, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <Animated.View
      style={[
        style,
        {
          transform: [
            { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [4, -8] }) },
            { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ["-5deg", "5deg"] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

// ---------- Katta tugma ----------
export function BigButton({ title, onPress, icon, pulse = false, disabled = false, tone = "red" }) {
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!pulse) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(p, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(p, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  const red = tone === "red";
  return (
    <PressScale onPress={disabled ? undefined : onPress}>
      <View style={{ justifyContent: "center" }}>
        {pulse && (
          <Animated.View
            pointerEvents="none"
            style={[
              s.btnPulse,
              {
                opacity: p.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0.32] }),
                transform: [
                  { scale: p.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1.05] }) },
                ],
              },
            ]}
          />
        )}
        <View
          style={[
            s.bigBtn,
            {
              backgroundColor: red ? RED + "33" : "#ffffff14",
              borderColor: red ? RED : "#ffffff40",
              opacity: disabled ? 0.45 : 1,
            },
          ]}
        >
          {icon ? <Ionicons name={icon} size={20} color="#fff" style={{ marginRight: 8 }} /> : null}
          <Text style={s.bigBtnText}>{title}</Text>
        </View>
      </View>
    </PressScale>
  );
}

// ---------- Progress nuqtasi ----------
export function Dot({ status }) {
  const pop = useRef(new Animated.Value(status === "pending" ? 1 : 1)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    pop.setValue(0.4);
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }).start();
  }, [status]);
  const color =
    status === "right" ? GREEN : status === "wrong" ? BAD : status === "current" ? GOLD : "#ffffff26";
  return (
    <Animated.View
      style={[
        s.dot,
        {
          backgroundColor: color,
          borderColor: status === "current" ? GOLD : "transparent",
          transform: [{ scale: status === "current" ? Animated.multiply(pop, 1.25) : pop }],
        },
      ]}
    />
  );
}

export function ProgressDots({ questions, currentIndex }) {
  return (
    <View style={s.dotsRow}>
      {questions.map((q, i) => {
        const status = q.answered
          ? q.is_correct
            ? "right"
            : "wrong"
          : i === currentIndex
          ? "current"
          : "pending";
        return <Dot key={q.id} status={status} />;
      })}
    </View>
  );
}

// ---------- To'ldiriluvchi chiziq (do'kon) ----------
export function FillBar({ value }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: Math.max(0, Math.min(1, value)),
      duration: 900,
      delay: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [value]);
  return (
    <View style={s.fillTrack}>
      <Animated.View style={[s.fillBar, { transform: [{ scaleX: v }] }]} />
    </View>
  );
}

// ---------- Taymer chizig'i ----------
export function TimerBar({ running, resetKey }) {
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (running) {
      v.setValue(1);
      Animated.timing(v, {
        toValue: 0,
        duration: Q_SECONDS * 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      }).start();
    } else {
      v.stopAnimation();
    }
  }, [running, resetKey]);
  return (
    <View style={s.timerTrack}>
      <Animated.View style={[s.timerBar, { transform: [{ scaleX: v }] }]} />
    </View>
  );
}

// ---------- Javob varianti ----------
export function OptionButton({ letter, text, state, onPress, delay, darkMode, textCol }) {
  const shake = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;
  const glow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (state === "wrong") {
      Animated.sequence(
        [1, -1, 0.8, -0.8, 0.4, 0].map((x) =>
          Animated.timing(shake, { toValue: x, duration: 60, useNativeDriver: true })
        )
      ).start();
      Animated.timing(glow, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    } else if (state === "correct") {
      Animated.sequence([
        Animated.spring(pop, { toValue: 1.06, friction: 4, tension: 200, useNativeDriver: true }),
        Animated.spring(pop, { toValue: 1, friction: 5, tension: 160, useNativeDriver: true }),
      ]).start();
      Animated.timing(glow, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    } else {
      glow.setValue(0);
    }
  }, [state]);

  const tint = state === "correct" ? GREEN : state === "wrong" ? BAD : null;
  const border = tint || (darkMode ? "#ffffff2e" : "#00000018");

  return (
    <FadeIn delay={delay} distance={18}>
      <PressScale onPress={onPress} scaleTo={0.97}>
        <Animated.View
          style={{
            opacity: state === "dim" ? 0.4 : 1,
            transform: [
              { translateX: shake.interpolate({ inputRange: [-1, 1], outputRange: [-10, 10] }) },
              { scale: pop },
            ],
          }}
        >
          <View
            style={[
              s.option,
              { borderColor: border, backgroundColor: darkMode ? "#ffffff10" : "#ffffffcc" },
            ]}
          >
            {tint ? (
              <Animated.View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  { backgroundColor: tint, opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0, 0.28] }) },
                ]}
              />
            ) : null}
            <View style={[s.letter, { backgroundColor: tint ? tint + "55" : "#ffffff14" }]}>
              <Text style={{ color: textCol, fontWeight: "800" }}>{letter}</Text>
            </View>
            <Text style={[s.optionText, { color: textCol }]}>{text}</Text>
            {state === "correct" ? <Ionicons name="checkmark-circle" size={24} color={GREEN} /> : null}
            {state === "wrong" ? <Ionicons name="close-circle" size={24} color={BAD} /> : null}
          </View>
        </Animated.View>
      </PressScale>
    </FadeIn>
  );
}


const s = StyleSheet.create({
  burstLayer: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 140,
    height: 200,
    alignItems: "center",
    justifyContent: "center",
  },
  btnPulse: {
    position: "absolute",
    left: -6,
    right: -6,
    top: -6,
    bottom: -6,
    borderRadius: 28,
    backgroundColor: RED,
  },
  bigBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 15,
    borderRadius: 22,
    borderWidth: 1.5,
  },
  bigBtnText: { color: "#fff", fontWeight: "800", fontSize: 16 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2 },
  dotsRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 7 },
  fillTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: "#ffffff1c",
    overflow: "hidden",
    marginTop: 12,
    marginBottom: 8,
  },
  fillBar: {
    height: 10,
    borderRadius: 5,
    backgroundColor: GOLD,
    transformOrigin: "left center",
  },
  timerTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "#ffffff1c",
    overflow: "hidden",
    marginTop: 6,
  },
  timerBar: {
    height: 8,
    borderRadius: 4,
    backgroundColor: RED,
    transformOrigin: "left center",
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 18,
    borderWidth: 1.5,
    overflow: "hidden",
  },
  letter: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  optionText: { flex: 1, fontSize: 16, fontWeight: "600" },
});
