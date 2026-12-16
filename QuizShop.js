import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { FadeIn, FloatOrb, GlassCard, RED } from "./GlassUI";
import { BigButton, Bob, CoinBurst, CountUp, FillBar, GOLD, GREEN } from "./QuizParts";
import { PLANS } from "./QuizText";

function pad(n) {
  return String(n).padStart(2, "0");
}

// Premium do'koni: tangaga Premium olish.
export default function QuizShop({
  header,
  darkMode,
  t,
  coins,
  isPremium,
  premiumUntil,
  buying,
  onBuy,
  bigBurst,
  onBack,
}) {
  const textCol = darkMode ? "#ffffff" : "#111318";
  const subCol = darkMode ? "#a4a8b6" : "#555b6e";
  return (
    <ScrollView contentContainerStyle={s.pad} showsVerticalScrollIndicator={false}>
      {header}
      <FadeIn delay={80}>
        <GlassCard darkMode={darkMode} shimmer style={{ marginTop: 14, padding: 20, alignItems: "center" }}>
          <FloatOrb size={200} color={GOLD} base={0.6} drift={12} duration={4600} style={{ top: -70, right: -50 }} />
          <Bob>
            <Text style={{ fontSize: 54 }}>💎</Text>
          </Bob>
          <Text style={[s.h2, { color: textCol }]}>{t.shopTitle}</Text>
          <Text style={[s.sub, { color: subCol }]}>{t.balance}</Text>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text style={{ fontSize: 26 }}>🪙 </Text>
            <CountUp value={coins} style={s.bigCoins} />
          </View>
          {isPremium && (
            <Text style={[s.sub, { color: GREEN, marginTop: 8, textAlign: "center" }]}>
              {premiumUntil
                ? `${t.premiumOn} ${pad(premiumUntil.getDate())}.${pad(premiumUntil.getMonth() + 1)}.${premiumUntil.getFullYear()}`
                : t.premiumForever}
            </Text>
          )}
        </GlassCard>
      </FadeIn>

      {PLANS.map((plan, i) => {
        const can = coins >= plan.price;
        return (
          <FadeIn key={plan.id} delay={250 + i * 150}>
            <GlassCard
              darkMode={darkMode}
              tint={plan.best ? GOLD : RED}
              style={{ marginTop: 14, padding: 18 }}
            >
              {plan.best && (
                <View style={s.bestTag}>
                  <Text style={s.bestText}>⭐ {t.best}</Text>
                </View>
              )}
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text style={[s.planDays, { color: textCol }]}>
                  {plan.days} {t.days}
                </Text>
                <Text style={[s.planPrice, { color: GOLD }]}>{plan.price} 🪙</Text>
              </View>
              <FillBar value={coins / plan.price} />
              <Text style={[s.sub, { color: subCol, marginBottom: 12 }]}>
                {can ? "✅" : `${t.need} ${plan.price - coins} 🪙`}
              </Text>
              <BigButton
                tone={can ? "red" : "glass"}
                pulse={can}
                disabled={!can || buying}
                icon="diamond"
                title={buying ? "..." : t.buy}
                onPress={() => onBuy(plan)}
              />
            </GlassCard>
          </FadeIn>
        );
      })}

      <FadeIn delay={650}>
        <View style={{ marginTop: 16 }}>
          <BigButton
            tone="glass"
            icon="arrow-back"
            title={t.back}
            onPress={onBack}
          />
        </View>
      </FadeIn>
      <CoinBurst burstKey={bigBurst} count={32} big emoji="💎" />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  pad: { padding: 16, paddingBottom: 30 },
  h2: { fontSize: 20, fontWeight: "800", marginTop: 8, textAlign: "center" },
  sub: { fontSize: 14, marginTop: 6, textAlign: "center" },
  bigCoins: { color: GOLD, fontSize: 40, fontWeight: "900" },
  planDays: { fontSize: 22, fontWeight: "900" },
  planPrice: { fontSize: 22, fontWeight: "900" },
  bestTag: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: GOLD + "33",
    borderWidth: 1,
    borderColor: GOLD + "99",
    marginBottom: 8,
  },
  bestText: { color: GOLD, fontWeight: "800", fontSize: 12 },
});
