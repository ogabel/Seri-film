import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "./src/supabase";
import { FadeIn, FloatOrb, GlassCard, PressScale, PulseText, RED } from "./GlassUI";
import {
  BAD,
  BigButton,
  Bob,
  CoinBurst,
  CountUp,
  GOLD,
  GREEN,
  OptionButton,
  ProgressDots,
  Q_SECONDS,
  TimerBar,
} from "./QuizParts";
import QuizShop from "./QuizShop";
import { quizText } from "./QuizText";

// SERI FILM — kunlik viktorina (mini o'yin).
// Savollar, tangalar va Premium narxlari serverda (Supabase) hisoblanadi.
// Yangi paket kerak emas -> faqat `eas update` yetadi.


function pad(n) {
  return String(n).padStart(2, "0");
}
function fmtClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

// =====================================================================
export default function QuizScreen({
  profile,
  lang = "uz",
  darkMode = true,
  onPremiumChanged,
}) {
  const isRu = lang === "ru";
  const t = quizText(isRu);

  const textCol = darkMode ? "#ffffff" : "#111318";
  const subCol = darkMode ? "#a4a8b6" : "#555b6e";

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [data, setData] = useState(null);
  const [phase, setPhase] = useState("intro"); // intro | play | result | shop
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState(null);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(Q_SECONDS);
  const [nextIn, setNextIn] = useState(0);
  const [burst, setBurst] = useState(0);
  const [bigBurst, setBigBurst] = useState(0);
  const [buying, setBuying] = useState(false);

  const lockedRef = useRef(false);
  const finishedRef = useRef(false);
  const nextTimer = useRef(null);
  const backPhase = useRef("intro");
  const badge = useRef(new Animated.Value(1)).current;
  const lastCoins = useRef(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const load = useCallback(async () => {
    setErr("");
    const { data: r, error } = await supabase.rpc("quiz_today");
    if (error) {
      setErr(error.message || "error");
      setLoading(false);
      return;
    }
    setData(r);
    setNextIn(r?.next_in || 0);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    return () => clearTimeout(nextTimer.current);
  }, []);

  const questions = data?.questions || [];
  const total = questions.length;
  const answeredCount = questions.filter((q) => q.answered).length;
  const correctCount = questions.filter((q) => q.answered && q.is_correct).length;
  const allDone = total > 0 && answeredCount >= total;
  const cur = questions[idx];
  const coins = data?.coins ?? 0;

  // Tangalar ko'paysa nishon "sakraydi"
  useEffect(() => {
    if (lastCoins.current !== null && coins > lastCoins.current) {
      badge.setValue(1.5);
      Animated.spring(badge, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }).start();
    }
    lastCoins.current = coins;
  }, [coins]);

  // Savol taymeri
  useEffect(() => {
    if (phase !== "play" || locked || !cur) return;
    setSecondsLeft(Q_SECONDS);
    const id = setInterval(() => setSecondsLeft((x) => x - 1), 1000);
    return () => clearInterval(id);
  }, [phase, locked, cur && cur.id]);

  useEffect(() => {
    if (phase === "play" && !locked && cur && secondsLeft === 0) submit(-1);
  }, [secondsLeft]);

  // Keyingi savollargacha sanoq
  useEffect(() => {
    if (!allDone || phase === "play") return;
    const id = setInterval(() => setNextIn((x) => Math.max(0, x - 1)), 1000);
    return () => clearInterval(id);
  }, [allDone, phase]);

  useEffect(() => {
    if (allDone && nextIn === 0 && data) {
      const id = setTimeout(load, 1500);
      return () => clearTimeout(id);
    }
  }, [allDone, nextIn]);

  useEffect(() => {
    if (phase === "result") setBigBurst((b) => b + 1);
  }, [phase]);

  function start() {
    const first = questions.findIndex((q) => !q.answered);
    setIdx(first < 0 ? 0 : first);
    setPicked(null);
    setFeedback(null);
    lockedRef.current = false;
    setLocked(false);
    setPhase("play");
  }

  function goNext() {
    clearTimeout(nextTimer.current);
    lockedRef.current = false;
    setLocked(false);
    setPicked(null);
    setFeedback(null);
    if (phaseRef.current !== "play") return;
    if (finishedRef.current) {
      setPhase("result");
    } else {
      setIdx((i) => i + 1);
    }
  }

  async function submit(choice) {
    if (lockedRef.current || !cur) return;
    lockedRef.current = true;
    setLocked(true);
    setPicked(choice);
    const qid = cur.id;
    const { data: r, error } = await supabase.rpc("quiz_answer", {
      p_question_id: qid,
      p_choice: choice,
    });
    if (error || !r || !r.ok) {
      lockedRef.current = false;
      setLocked(false);
      setPicked(null);
      Alert.alert("Xato", (error && error.message) || (r && r.error) || "Xatolik");
      if (r && r.error) load();
      return;
    }
    finishedRef.current = !!r.finished;
    setData((d) => ({
      ...d,
      coins: r.coins,
      questions: d.questions.map((q) =>
        q.id === qid
          ? { ...q, answered: true, chosen: choice, correct_index: r.correct_index, is_correct: r.correct }
          : q
      ),
    }));
    setFeedback(r);
    if (r.correct) setBurst((b) => b + 1);
    nextTimer.current = setTimeout(goNext, r.finished ? 2300 : 1800);
  }

  function openShop() {
    backPhase.current = phase === "play" ? "intro" : phase;
    setPhase("shop");
  }

  async function buy(plan) {
    if (buying) return;
    Alert.alert(t.confirm, `${plan.days} ${t.days} • ${plan.price} 🪙`, [
      { text: t.cancel, style: "cancel" },
      {
        text: t.buy,
        onPress: async () => {
          setBuying(true);
          const { data: r, error } = await supabase.rpc("buy_premium", { p_plan: plan.id });
          setBuying(false);
          if (error || !r || !r.ok) {
            return Alert.alert("Xato", (error && error.message) || (r && r.error) || "Xatolik");
          }
          setBigBurst((b) => b + 1);
          setData((d) => ({ ...d, coins: r.coins }));
          onPremiumChanged && onPremiumChanged();
          Alert.alert("🎉", r.message || "Premium faollashtirildi!");
        },
      },
    ]);
  }

  const earnedToday = correctCount * 10 + (allDone ? 20 + (correctCount === total ? 50 : 0) : 0);
  const isPremium = Boolean(profile?.is_premium);
  const premiumUntil = profile?.premium_until ? new Date(profile.premium_until) : null;

  // ------------------------- Tepa panel -------------------------
  const header = (
    <FadeIn delay={0}>
      <View style={s.headRow}>
        <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
          <Ionicons name="game-controller" size={24} color={RED} />
          <Text style={[s.headTitle, { color: textCol }]} numberOfLines={1}>
            {t.title}
          </Text>
        </View>
        <PressScale onPress={openShop}>
          <Animated.View style={[s.coinPill, { transform: [{ scale: badge }] }]}>
            <Text style={{ fontSize: 16 }}>🪙</Text>
            <CountUp value={coins} style={s.coinText} />
          </Animated.View>
        </PressScale>
      </View>
    </FadeIn>
  );

  // ------------------------- Yuklanish / xato -------------------------
  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator color={RED} size="large" />
      </View>
    );
  }
  if (err) {
    const missing = /quiz_today|function|schema cache|does not exist/i.test(err);
    return (
      <ScrollView contentContainerStyle={s.pad}>
        {header}
        <GlassCard darkMode={darkMode} style={{ padding: 20, marginTop: 14 }}>
          <Text style={[s.h2, { color: textCol }]}>⚠️</Text>
          <Text style={[s.sub, { color: subCol }]}>{missing ? t.setupErr : err}</Text>
          <View style={{ height: 14 }} />
          <BigButton
            title={t.retry}
            icon="refresh"
            onPress={() => {
              setLoading(true);
              load();
            }}
          />
        </GlassCard>
      </ScrollView>
    );
  }

  // ------------------------- Boshlang'ich ekran -------------------------
  if (phase === "intro" || (phase === "play" && !cur)) {
    return (
      <ScrollView contentContainerStyle={s.pad} showsVerticalScrollIndicator={false}>
        {header}
        <FadeIn delay={100}>
          <GlassCard
            darkMode={darkMode}
            shimmer
            style={{ marginTop: 14, padding: 22, alignItems: "center" }}
          >
            <FloatOrb size={220} color={RED} base={0.8} drift={14} duration={4200} style={{ top: -80, right: -70 }} />
            <FloatOrb size={160} color={GOLD} base={0.5} drift={12} duration={5200} delay={500} style={{ bottom: -60, left: -40 }} />
            <Bob>
              <Text style={{ fontSize: 64 }}>🏆</Text>
            </Bob>
            <Text style={[s.h1, { color: textCol }]}>{t.title}</Text>
            {allDone ? (
              <>
                <Text style={[s.sub, { color: subCol }]}>{t.doneToday}</Text>
                <Text style={[s.score, { color: GOLD }]}>
                  {correctCount}/{total}
                </Text>
                <Text style={[s.sub, { color: subCol }]}>{t.nextIn}</Text>
                <PulseText style={[s.clock, { color: textCol }]}>{fmtClock(nextIn)}</PulseText>
              </>
            ) : total === 0 ? (
              <Text style={[s.sub, { color: subCol }]}>{t.noQ}</Text>
            ) : (
              <View style={{ marginTop: 12, alignSelf: "stretch" }}>
                {t.rules.map((line, i) => (
                  <FadeIn key={i} delay={250 + i * 110} distance={14}>
                    <View style={s.ruleRow}>
                      <View style={s.ruleBullet} />
                      <Text style={[s.ruleText, { color: textCol }]}>{line}</Text>
                    </View>
                  </FadeIn>
                ))}
              </View>
            )}
          </GlassCard>
        </FadeIn>

        {total > 0 && (
          <FadeIn delay={400}>
            <View style={{ marginTop: 16, alignItems: "center" }}>
              <ProgressDots questions={questions} currentIndex={questions.findIndex((q) => !q.answered)} />
              <Text style={[s.sub, { color: subCol, marginTop: 8 }]}>
                {answeredCount}/{total}
              </Text>
            </View>
          </FadeIn>
        )}

        <FadeIn delay={520}>
          <View style={{ marginTop: 18 }}>
            {!allDone && total > 0 && (
              <BigButton
                pulse
                icon="play"
                title={answeredCount > 0 ? `${t.cont} (${answeredCount}/${total})` : t.start}
                onPress={start}
              />
            )}
            <View style={{ height: 12 }} />
            <BigButton tone="glass" icon="diamond" title={t.shop} onPress={openShop} />
          </View>
        </FadeIn>
      </ScrollView>
    );
  }

  // ------------------------- Savol ekrani -------------------------
  if (phase === "play" && cur) {
    const stateOf = (i) => {
      if (!feedback) return "idle";
      if (i === feedback.correct_index) return "correct";
      if (i === picked) return "wrong";
      return "dim";
    };
    const low = secondsLeft <= 5;
    return (
      <ScrollView contentContainerStyle={s.pad} showsVerticalScrollIndicator={false}>
        {header}

        <View style={{ marginTop: 12 }}>
          <ProgressDots questions={questions} currentIndex={idx} />
        </View>

        <View style={s.timerRow}>
          <Text style={[s.qNo, { color: subCol }]}>
            {t.question} {idx + 1}/{total}
          </Text>
          <Text style={[s.secs, { color: low ? BAD : textCol }]}>⏱ {Math.max(0, secondsLeft)}</Text>
        </View>
        <TimerBar running={phase === "play" && !locked} resetKey={cur.id} />

        <FadeIn key={cur.id} delay={0} distance={30} style={{ marginTop: 14 }}>
          <GlassCard darkMode={darkMode} style={{ padding: 20 }}>
            <FloatOrb size={150} color={RED} base={0.6} drift={10} duration={4000} style={{ top: -60, right: -40 }} />
            <View style={s.catChip}>
              <Text style={s.catText}>{cur.category}</Text>
            </View>
            <Text style={[s.question, { color: textCol }]}>{cur.question}</Text>
          </GlassCard>
        </FadeIn>

        <View key={"o" + cur.id} style={{ marginTop: 14 }}>
          {cur.options.map((opt, i) => (
            <View key={i} style={{ marginBottom: 10 }}>
              <OptionButton
                letter={"ABCD"[i]}
                text={opt}
                state={stateOf(i)}
                delay={150 + i * 90}
                darkMode={darkMode}
                textCol={textCol}
                onPress={() => submit(i)}
              />
            </View>
          ))}
        </View>

        {feedback && (
          <FadeIn key={"f" + cur.id} distance={14}>
            <GlassCard
              darkMode={darkMode}
              tint={feedback.correct ? GREEN : BAD}
              style={{ padding: 14, marginTop: 4 }}
            >
              <Text style={[s.feedback, { color: feedback.correct ? GREEN : BAD }]}>
                {feedback.correct
                  ? `✅ ${t.right}  +${feedback.earned} 🪙`
                  : picked === -1
                  ? `⏰ ${t.timeUp}`
                  : `❌ ${t.wrong}`}
              </Text>
              {feedback.bonus > 0 && (
                <Text style={[s.feedback, { color: GOLD, marginTop: 4 }]}>🎉 Bonus +{feedback.bonus} 🪙</Text>
              )}
            </GlassCard>
            <View style={{ height: 12 }} />
            <BigButton tone="glass" icon="arrow-forward" title={t.next} onPress={goNext} />
          </FadeIn>
        )}

        <CoinBurst burstKey={burst} />
      </ScrollView>
    );
  }

  // ------------------------- Natija -------------------------
  if (phase === "result") {
    return (
      <ScrollView contentContainerStyle={s.pad} showsVerticalScrollIndicator={false}>
        {header}
        <FadeIn delay={100}>
          <GlassCard darkMode={darkMode} shimmer style={{ marginTop: 14, padding: 24, alignItems: "center" }}>
            <FloatOrb size={230} color={GOLD} base={0.7} drift={14} duration={4500} style={{ top: -90, left: -70 }} />
            <FloatOrb size={200} color={RED} base={0.7} drift={14} duration={5000} delay={400} style={{ bottom: -80, right: -60 }} />
            <Bob>
              <Text style={{ fontSize: 70 }}>{correctCount >= total ? "👑" : correctCount >= total / 2 ? "🎉" : "💪"}</Text>
            </Bob>
            <Text style={[s.h1, { color: textCol }]}>{t.result}</Text>
            <Text style={[s.score, { color: GOLD }]}>
              {correctCount}/{total}
            </Text>
            <Text style={[s.sub, { color: subCol }]}>{t.earned}</Text>
            <View style={{ flexDirection: "row", alignItems: "center", marginTop: 4 }}>
              <Text style={{ fontSize: 30 }}>🪙 </Text>
              <CountUp value={earnedToday} duration={1400} style={s.bigCoins} />
            </View>
            <Text style={[s.sub, { color: subCol, marginTop: 14 }]}>{t.nextIn}</Text>
            <PulseText style={[s.clock, { color: textCol }]}>{fmtClock(nextIn)}</PulseText>
          </GlassCard>
        </FadeIn>
        <FadeIn delay={500}>
          <View style={{ marginTop: 18 }}>
            <BigButton pulse icon="diamond" title={t.shop} onPress={openShop} />
            <View style={{ height: 12 }} />
            <BigButton tone="glass" icon="home" title={t.back} onPress={() => setPhase("intro")} />
          </View>
        </FadeIn>
        <CoinBurst burstKey={bigBurst} count={32} big />
      </ScrollView>
    );
  }

  // ------------------------- Do'kon -------------------------
  return (
    <QuizShop
      header={header}
      darkMode={darkMode}
      t={t}
      coins={coins}
      isPremium={isPremium}
      premiumUntil={premiumUntil}
      buying={buying}
      onBuy={buy}
      bigBurst={bigBurst}
      onBack={() => setPhase(allDone && backPhase.current === "result" ? "result" : "intro")}
    />
  );
}

const s = StyleSheet.create({
  pad: { padding: 16, paddingBottom: 30 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  headRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headTitle: { fontSize: 22, fontWeight: "800", marginLeft: 8, flexShrink: 1 },
  coinPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#ffc23322",
    borderWidth: 1,
    borderColor: "#ffc23388",
  },
  coinText: { color: GOLD, fontWeight: "900", fontSize: 16, marginLeft: 6 },
  h1: { fontSize: 26, fontWeight: "900", marginTop: 10, textAlign: "center" },
  h2: { fontSize: 20, fontWeight: "800", marginTop: 8, textAlign: "center" },
  sub: { fontSize: 14, marginTop: 6, textAlign: "center" },
  score: { fontSize: 52, fontWeight: "900", marginVertical: 4 },
  clock: { fontSize: 30, fontWeight: "900", letterSpacing: 2, marginTop: 2 },
  bigCoins: { color: GOLD, fontSize: 40, fontWeight: "900" },
  ruleRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  ruleBullet: { width: 8, height: 8, borderRadius: 4, backgroundColor: RED, marginRight: 10 },
  ruleText: { fontSize: 15, fontWeight: "600", flex: 1 },
  timerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 14 },
  qNo: { fontSize: 13, fontWeight: "700" },
  secs: { fontSize: 15, fontWeight: "800" },
  catChip: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: RED + "33",
    borderWidth: 1,
    borderColor: RED + "88",
  },
  catText: { color: "#ffb3bc", fontSize: 11, fontWeight: "800", letterSpacing: 1 },
  question: { fontSize: 20, fontWeight: "800", marginTop: 12, lineHeight: 28 },
  feedback: { fontSize: 17, fontWeight: "800", textAlign: "center" },
});
