import React, { useState } from "react";
import { Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "./src/supabase";
import { FadeIn, FloatOrb, GlassCard, PressScale, RED } from "./GlassUI";
import { AvatarFrame, FxName, ProfileBackground } from "./Cosmetics";
import { Viz } from "./Visualizers";

const TELEGRAM_USERNAME = "Maxsudov9657"; // almaz sotib olish uchun aloqa
const CYAN = "#22d3ee";
const KINDS = [
  ["frame", "Avatar ramkalari"],
  ["name_fx", "Nik effektlari"],
  ["bg", "Profil fonlari"],
  ["viz", "Pleyer vizualizatorlari"],
];

function Preview({ item, letter }) {
  if (item.kind === "frame") return <AvatarFrame size={52} frame={item.id} letter={letter} />;
  if (item.kind === "name_fx") return <FxName text="Nik" fx={item.id} size={22} />;
  if (item.kind === "viz")
    return (
      <View style={st.bgBox}>
        <Viz id={item.id} color={RED} compact />
      </View>
    );
  return (
    <View style={st.bgBox}>
      <ProfileBackground bg={item.id} compact />
    </View>
  );
}

function ItemCard({ item, owned, equipped, balance, busy, letter, onBuy, onEquip }) {
  const can = balance >= item.price;
  return (
    <View style={[st.item, equipped && { borderColor: CYAN, backgroundColor: CYAN + "14" }]}>
      <View style={st.prev}>
        <Preview item={item} letter={letter} />
      </View>
      <Text style={st.itemName} numberOfLines={1}>{item.name}</Text>
      <PressScale onPress={busy ? undefined : owned ? () => onEquip(item, equipped) : () => onBuy(item)} scaleTo={0.94}>
        <View style={[st.itemBtn, owned ? { backgroundColor: equipped ? "#ffffff18" : CYAN + "33", borderColor: CYAN } : { backgroundColor: can ? RED + "33" : "#ffffff10", borderColor: can ? RED : "#ffffff30" }]}>
          {owned ? (
            <Text style={st.btnTxt}>{equipped ? "Yechish" : "Kiyish"}</Text>
          ) : (
            <>
              <Ionicons name="diamond" size={13} color={CYAN} />
              <Text style={[st.btnTxt, { marginLeft: 5 }]}>{item.price}</Text>
            </>
          )}
        </View>
      </PressScale>
    </View>
  );
}

function AdminGrant({ onDone }) {
  const [email, setEmail] = useState("");
  const [amount, setAmount] = useState("");
  async function grant() {
    const n = parseInt(amount, 10);
    if (!email.trim() || !Number.isInteger(n) || n === 0) return Alert.alert("Xato", "Email va miqdorni kiriting.");
    const { data, error } = await supabase.rpc("admin_grant_diamonds", { p_email: email.trim(), p_amount: n });
    if (error || !data?.ok) return Alert.alert("Xato", error?.message || data?.error || "Bajarilmadi");
    Alert.alert("Tayyor", `Yangi balans: ${data.balance} almaz`);
    setEmail("");
    setAmount("");
    onDone();
  }
  return (
    <GlassCard style={{ padding: 14, marginTop: 14 }} tint={CYAN}>
      <Text style={st.h}>Admin: almaz berish</Text>
      <TextInput style={st.input} placeholder="Foydalanuvchi emaili" placeholderTextColor="#8f94a3" autoCapitalize="none" value={email} onChangeText={setEmail} />
      <TextInput style={st.input} placeholder="Miqdor (manfiy = ayirish)" placeholderTextColor="#8f94a3" keyboardType="numbers-and-punctuation" value={amount} onChangeText={setAmount} />
      <PressScale onPress={grant}>
        <View style={[st.itemBtn, { backgroundColor: CYAN + "33", borderColor: CYAN, marginTop: 10, paddingVertical: 11 }]}>
          <Text style={st.btnTxt}>Almaz berish</Text>
        </View>
      </PressScale>
    </GlassCard>
  );
}

export default function DiamondShop({ visible, onClose, user, profile, cos, letter }) {
  const [tab, setTab] = useState("items");
  const [busy, setBusy] = useState(false);
  const fx = cos.fx || {};
  const equippedOf = (k) => fx[k];

  async function buy(item) {
    if (cos.balance < item.price) {
      setTab("packs");
      return Alert.alert("Almaz yetarli emas", `Sizda ${cos.balance}, kerak ${item.price}. "Almaz olish" bo'limiga o'tdik.`);
    }
    Alert.alert("Sotib olish", `"${item.name}" ni ${item.price} almazga olasizmi?`, [
      { text: "Yo'q", style: "cancel" },
      {
        text: "Ha",
        onPress: async () => {
          setBusy(true);
          const { data, error } = await supabase.rpc("buy_item", { p_item_id: item.id });
          if (error || !data?.ok) Alert.alert("Xato", error?.message || data?.error || "Bajarilmadi");
          else await supabase.rpc("equip_item", { p_kind: item.kind, p_item_id: item.id });
          await cos.reload();
          setBusy(false);
        },
      },
    ]);
  }

  async function equip(item, isOn) {
    setBusy(true);
    const { data, error } = await supabase.rpc("equip_item", { p_kind: item.kind, p_item_id: isOn ? null : item.id });
    if (error || !data?.ok) Alert.alert("Xato", error?.message || data?.error || "Bajarilmadi");
    await cos.reload();
    setBusy(false);
  }

  function buyPack(p) {
    const text = `Salom! Seri Music uchun ${p.diamonds} almaz olmoqchiman (${p.price_text}). Email: ${user?.email || ""}`;
    Linking.openURL(`https://t.me/${TELEGRAM_USERNAME}?text=${encodeURIComponent(text)}`).catch(() => Alert.alert("Xato", "Telegramni ochib bo'lmadi."));
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={st.root}>
        <FloatOrb size={320} color={CYAN} base={0.35} drift={30} duration={5200} style={{ top: -110, right: -90 }} />
        <FloatOrb size={260} color="#a855f7" base={0.3} drift={26} duration={6400} delay={500} style={{ bottom: -60, left: -80 }} />
        <View style={st.top}>
          <Pressable onPress={onClose} hitSlop={12} style={st.round}>
            <Ionicons name="chevron-down" size={24} color="#fff" />
          </Pressable>
          <Text style={st.title}>Almaz do'koni</Text>
          <View style={st.bal}>
            <Ionicons name="diamond" size={16} color={CYAN} />
            <Text style={st.balTxt}>{cos.balance}</Text>
          </View>
        </View>

        <View style={st.tabs}>
          {[["items", "Bezaklar"], ["packs", "Almaz olish"]].map(([k, l]) => (
            <Pressable key={k} onPress={() => setTab(k)} style={[st.tab, tab === k && { backgroundColor: CYAN + "33", borderColor: CYAN }]}>
              <Text style={st.btnTxt}>{l}</Text>
            </Pressable>
          ))}
        </View>

        <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 60 }}>
          {cos.error ? <Text style={st.err}>Xato: {cos.error}. Supabase'da shop_setup.sql ni ishga tushiring.</Text> : null}
          {tab === "items" ? (
            KINDS.map(([kind, label]) => (
              <FadeIn key={kind}>
                <Text style={st.h}>{label}</Text>
                <View style={st.grid}>
                  {cos.items.filter((i) => i.kind === kind).map((i) => (
                    <ItemCard
                      key={i.id}
                      item={i}
                      letter={letter}
                      owned={cos.owned.includes(i.id)}
                      equipped={equippedOf(kind) === i.id}
                      balance={cos.balance}
                      busy={busy}
                      onBuy={buy}
                      onEquip={equip}
                    />
                  ))}
                </View>
              </FadeIn>
            ))
          ) : (
            <>
              <Text style={st.note}>Almaz avatar ramkasi, nik effekti va profil fonini ochadi. Almaz olish uchun Telegram orqali yozing, to'lovdan keyin u hisobingizga qo'shiladi.</Text>
              {cos.packs.map((p, i) => (
                <FadeIn key={p.id} delay={i * 80}>
                  <GlassCard style={{ padding: 14, marginTop: 12, flexDirection: "row", alignItems: "center" }} tint={CYAN}>
                    <Ionicons name="diamond" size={34} color={CYAN} />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={st.packN}>{p.diamonds} almaz</Text>
                      <Text style={st.note2}>{p.price_text}{p.bonus_text ? `  •  ${p.bonus_text}` : ""}</Text>
                    </View>
                    <PressScale onPress={() => buyPack(p)}>
                      <View style={[st.itemBtn, { backgroundColor: RED + "33", borderColor: RED, paddingHorizontal: 16, paddingVertical: 10 }]}>
                        <Text style={st.btnTxt}>Olish</Text>
                      </View>
                    </PressScale>
                  </GlassCard>
                </FadeIn>
              ))}
            </>
          )}
          {profile?.role === "admin" ? <AdminGrant onDone={cos.reload} /> : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#080a12", paddingTop: 46, overflow: "hidden" },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 },
  round: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#ffffff14", borderWidth: 1, borderColor: "#ffffff26", alignItems: "center", justifyContent: "center" },
  title: { color: "#fff", fontSize: 19, fontWeight: "900" },
  bal: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, height: 38, borderRadius: 19, backgroundColor: CYAN + "22", borderWidth: 1, borderColor: CYAN },
  balTxt: { color: "#fff", fontWeight: "900", marginLeft: 6 },
  tabs: { flexDirection: "row", gap: 10, paddingHorizontal: 14, marginTop: 14 },
  tab: { flex: 1, paddingVertical: 11, borderRadius: 16, alignItems: "center", backgroundColor: "#ffffff10", borderWidth: 1.2, borderColor: "#ffffff26" },
  h: { color: "#fff", fontSize: 17, fontWeight: "900", marginTop: 14, marginBottom: 10 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  item: { width: "31%", flexGrow: 1, padding: 8, borderRadius: 18, borderWidth: 1.2, borderColor: "#ffffff22", backgroundColor: "#ffffff0d", alignItems: "center" },
  prev: { height: 84, alignItems: "center", justifyContent: "center" },
  bgBox: { width: 92, height: 64, borderRadius: 12, overflow: "hidden", backgroundColor: "#0b0d18", borderWidth: 1, borderColor: "#ffffff22" },
  itemName: { color: "#fff", fontSize: 12, fontWeight: "700", marginTop: 4, marginBottom: 8 },
  itemBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, borderWidth: 1.2, minWidth: 74 },
  btnTxt: { color: "#fff", fontWeight: "800", fontSize: 13 },
  note: { color: "#a4a8b6", fontSize: 13, lineHeight: 19 },
  note2: { color: "#a4a8b6", fontSize: 13, marginTop: 3 },
  packN: { color: "#fff", fontSize: 18, fontWeight: "900" },
  err: { color: "#ffb84d", marginBottom: 8 },
  input: { color: "#fff", backgroundColor: "#ffffff10", borderColor: "#ffffff26", borderWidth: 1, borderRadius: 14, padding: 12, marginTop: 8 },
});
