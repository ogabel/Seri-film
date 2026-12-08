import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "./src/supabase";

// O'zingizning Telegram username'ingizni (@ belgisiz) yozing:
const TELEGRAM_USERNAME = "Maxsudov9657";

export default function PremiumScreen({
  visible,
  onClose,
  profile,
  onPremiumActivated,
  darkMode = true,
  lang = "uz",
}) {
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isRu = lang === "ru";
  const isPremium = Boolean(profile?.is_premium || profile?.role === "admin");

  const t = {
    title: "Premium",
    contact: isRu ? "Связаться" : "Bog'lanish",
    close: isRu ? "Закрыть" : "Yopish",
    statusLabel: isRu ? "Статус профиля:" : "Profil holati:",
    premiumUser: "Premium",
    normalUser: isRu ? "Обычный user" : "Oddiy user",
    desc: isRu
      ? "Введите код, который вы получили у администратора, чтобы активировать Premium."
      : "Premium olish uchun yuqoridagi Bog'lanish tugmasi orqali admin bilan bog'laning va olgan kodingizni shu yerga kiriting.",
    placeholder: isRu ? "Введите код..." : "Kodni kiriting (masalan: SERI-VIP-100)",
    activate: isRu ? "Активировать" : "Faollashtirish",
    activeMsg: isRu
      ? "У вас уже активен Premium статус."
      : "Sizda allaqachon Premium faol!",
  };

  function handleContactTelegram() {
    const url = `https://t.me/${TELEGRAM_USERNAME}`;
    Linking.openURL(url).catch(() => {
      Alert.alert("Xato", "Telegramni ochib bo'lmadi.");
    });
  }

  async function handleActivateCode() {
    if (submitting) return;
    const trimmed = code.trim();
    if (!trimmed) {
      return Alert.alert("Xato", "Iltimos, kodni kiriting.");
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc("redeem_premium_code", {
        p_code: trimmed,
      });

      if (error) {
        return Alert.alert("Xato", error.message);
      }

      if (!data?.ok) {
        return Alert.alert("Xato", data?.error || "Kod noto'g'ri.");
      }

      setCode("");
      await onPremiumActivated?.();
      Alert.alert("Tabriklaymiz!", data.message || "Premium faollashtirildi!");
      onClose?.();
    } catch (e) {
      Alert.alert("Xato", e.message);
    } finally {
      setSubmitting(false);
    }
  }

  const bg = darkMode ? "#0b0e18" : "#f7f8fc";
  const cardBg = darkMode ? "#151824" : "#ffffff";
  const textCol = darkMode ? "#ffffff" : "#111318";
  const subCol = darkMode ? "#9a9dab" : "#555b6e";
  const borderCol = darkMode ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.12)";

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={[s.screen, { backgroundColor: bg }]}>
        {/* Tepada o'ng tarafda Bog'lanish tugmasi */}
        <View style={s.header}>
          <TouchableOpacity onPress={onClose} style={[s.smallBtn, { backgroundColor: cardBg, borderColor: borderCol }]}>
            <Ionicons name="close" size={18} color={textCol} />
            <Text style={[s.smallBtnText, { color: textCol }]}>{t.close}</Text>
          </TouchableOpacity>

          <Text style={[s.headerTitle, { color: textCol }]}>{t.title}</Text>

          <TouchableOpacity
            onPress={handleContactTelegram}
            style={s.contactBtn}
          >
            <Ionicons name="paper-plane" size={16} color="#fff" />
            <Text style={s.contactBtnText}>{t.contact}</Text>
          </TouchableOpacity>
        </View>

        <View style={[s.card, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <View style={s.statusRow}>
            <Text style={[s.statusLabel, { color: subCol }]}>{t.statusLabel}</Text>
            <View style={[s.badge, isPremium ? s.badgeVip : s.badgeFree]}>
              <Ionicons
                name={isPremium ? "diamond" : "person"}
                size={14}
                color={isPremium ? "#ffd166" : textCol}
              />
              <Text
                style={[
                  s.badgeText,
                  { color: isPremium ? "#ffd166" : textCol },
                ]}
              >
                {isPremium ? t.premiumUser : t.normalUser}
              </Text>
            </View>
          </View>

          <Text style={[s.desc, { color: subCol }]}>{t.desc}</Text>

          {isPremium ? (
            <View style={s.alreadyBox}>
              <Ionicons name="checkmark-circle" size={20} color="#6ef2a5" />
              <Text style={s.alreadyText}>{t.activeMsg}</Text>
            </View>
          ) : (
            <>
              <TextInput
                value={code}
                onChangeText={setCode}
                placeholder={t.placeholder}
                placeholderTextColor={subCol}
                autoCapitalize="characters"
                style={[
                  s.input,
                  { color: textCol, borderColor: borderCol, backgroundColor: bg },
                ]}
              />

              <TouchableOpacity
                onPress={handleActivateCode}
                disabled={submitting}
                style={[s.activateBtn, submitting && { opacity: 0.6 }]}
              >
                {submitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="sparkles" size={18} color="#fff" />
                    <Text style={s.activateText}>{t.activate}</Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, padding: 16 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
    gap: 8,
  },
  headerTitle: { fontSize: 20, fontWeight: "800" },
  smallBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  smallBtnText: { fontWeight: "700", fontSize: 13 },
  contactBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#ff3048",
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
  },
  contactBtnText: { color: "#fff", fontWeight: "800", fontSize: 13 },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statusLabel: { fontSize: 14, fontWeight: "600" },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  badgeVip: {
    backgroundColor: "rgba(255, 209, 102, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(255, 209, 102, 0.5)",
  },
  badgeFree: {
    backgroundColor: "rgba(154, 157, 171, 0.16)",
  },
  badgeText: { fontWeight: "800", fontSize: 13 },
  desc: { fontSize: 14, lineHeight: 20, marginTop: 14 },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    fontSize: 15,
    marginTop: 16,
    fontWeight: "700",
  },
  activateBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#ff3048",
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 14,
  },
  activateText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  alreadyBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 16,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "rgba(31, 157, 85, 0.16)",
  },
  alreadyText: { color: "#6ef2a5", fontWeight: "700", fontSize: 14 },
});