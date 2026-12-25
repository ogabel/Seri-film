import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "./src/supabase";
import { FadeIn, FloatOrb, RED } from "./GlassUI";
import { AvatarFrame, FxName } from "./Cosmetics";

const REASONS = ["Spam yoki reklama", "Haqorat yoki tahdid", "Nomaqbul kontent", "Boshqa sabab"];

function when(iso) {
  const d = new Date(iso);
  const now = new Date();
  const hm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  if (d.toDateString() === now.toDateString()) return hm;
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// ---------- Suhbat ----------
function Conversation({ peer, me, tick, onBack, onProfile, onRead }) {
  const [msgs, setMsgs] = useState([]); // yangisi birinchi (inverted)
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState({ can_send: false, i_blocked: false });
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sheet, setSheet] = useState(null); // null | "menu" | "report"

  const load = useCallback(async () => {
    const [h, s] = await Promise.all([
      supabase.rpc("chat_history", { p_peer: peer.peer_id, p_limit: 60 }),
      supabase.rpc("chat_status", { p_peer: peer.peer_id }),
    ]);
    setMsgs(h.data || []);
    if (s.data) setStatus(s.data);
    setLoading(false);
    await supabase.rpc("chat_mark_read", { p_peer: peer.peer_id });
    onRead && onRead();
  }, [peer.peer_id, onRead]);

  useEffect(() => {
    load();
  }, [load, tick]);

  async function send() {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    const { data, error } = await supabase.rpc("send_message", { p_to: peer.peer_id, p_body: body });
    setSending(false);
    if (error || !data?.ok) return Alert.alert("Yuborilmadi", error?.message || data?.error || "Xato");
    setText("");
    setMsgs((l) => [data.message, ...l]);
  }

  async function toggleBlock() {
    setSheet(null);
    const { data, error } = await supabase.rpc("toggle_chat_block", { p_user_id: peer.peer_id });
    if (error || !data?.ok) return Alert.alert("Xato", error?.message || data?.error || "Bajarilmadi");
    Alert.alert(data.blocked ? "Bloklandi" : "Blokdan chiqarildi", data.blocked ? "Bu foydalanuvchi sizga yoza olmaydi." : "Endi yana yozishingiz mumkin.");
    load();
  }

  async function report(reason) {
    setSheet(null);
    const { data, error } = await supabase.rpc("report_user", { p_user_id: peer.peer_id, p_reason: reason });
    if (error || !data?.ok) return Alert.alert("Xato", error?.message || data?.error || "Bajarilmadi");
    Alert.alert("Rahmat", "Shikoyat adminga yuborildi.");
  }

  const note = status.i_blocked ? "Siz bu foydalanuvchini bloklagansiz" : "Yozish uchun ikkalangiz bir-biringizga follow bosgan bo'lishingiz kerak";

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View style={st.top}>
        <Pressable onPress={onBack} hitSlop={12} style={st.round}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </Pressable>
        <Pressable onPress={() => onProfile(peer.peer_id)} style={st.peerHead}>
          <AvatarFrame uri={peer.avatar_url} size={34} pad={10} frame={peer.frame} letter={(peer.username?.[0] || "?").toUpperCase()} />
          <View style={{ marginLeft: 8 }}>
            <FxName text={peer.username} fx={peer.name_fx} size={16} badge={peer.badge} streak={peer.streak} />
          </View>
        </Pressable>
        <Pressable onPress={() => setSheet("menu")} hitSlop={12} style={st.round}>
          <Ionicons name="ellipsis-vertical" size={20} color="#fff" />
        </Pressable>
      </View>

      {loading ? <ActivityIndicator color={RED} style={{ marginTop: 40 }} /> : null}
      <FlatList
        style={{ flex: 1 }}
        data={msgs}
        inverted
        keyExtractor={(m) => String(m.id)}
        contentContainerStyle={{ padding: 12 }}
        ListEmptyComponent={!loading ? <Text style={[st.empty, { transform: [{ scaleY: -1 }] }]}>Hali xabar yo'q. Salom yozing! 👋</Text> : null}
        renderItem={({ item: m }) => {
          const mine = m.sender_id === me;
          return (
            <View style={[st.bubble, mine ? st.mine : st.theirs]}>
              <Text style={st.msg}>{m.body}</Text>
              <Text style={st.time}>{when(m.created_at)}{mine ? (m.read_at ? "  ✓✓" : "  ✓") : ""}</Text>
            </View>
          );
        }}
      />

      {status.can_send ? (
        <View style={st.inputBar}>
          <TextInput
            style={st.input}
            value={text}
            onChangeText={setText}
            placeholder="Xabar yozing..."
            placeholderTextColor="#7b8090"
            multiline
            maxLength={1000}
          />
          <Pressable onPress={send} style={[st.send, { backgroundColor: text.trim() ? RED : "#ffffff18" }]}>
            {sending ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="send" size={19} color="#fff" />}
          </Pressable>
        </View>
      ) : (
        <Text style={st.note}>{note}</Text>
      )}

      {sheet ? (
        <Pressable style={st.overlay} onPress={() => setSheet(null)}>
          <View style={st.sheet}>
            {sheet === "menu" ? (
              <>
                <Pressable style={st.opt} onPress={() => setSheet("report")}>
                  <Ionicons name="flag" size={20} color="#ffb84d" />
                  <Text style={st.optTxt}>Shikoyat qilish</Text>
                </Pressable>
                <Pressable style={st.opt} onPress={toggleBlock}>
                  <Ionicons name="ban" size={20} color="#ff6b7a" />
                  <Text style={st.optTxt}>{status.i_blocked ? "Blokdan chiqarish" : "Bloklash"}</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Text style={st.sheetH}>Shikoyat sababi</Text>
                {REASONS.map((r) => (
                  <Pressable key={r} style={st.opt} onPress={() => report(r)}>
                    <Text style={st.optTxt}>{r}</Text>
                  </Pressable>
                ))}
              </>
            )}
          </View>
        </Pressable>
      ) : null}
    </KeyboardAvoidingView>
  );
}

// ---------- Asosiy oyna: ro'yxat yoki suhbat ----------
export default function Chat({ visible, peerId, tick, onClose, onOpenProfile, onChanged }) {
  const [rows, setRows] = useState(null);
  const [peer, setPeer] = useState(null);
  const [me, setMe] = useState(null);
  const wanted = useRef(null);

  const loadList = useCallback(async () => {
    const { data } = await supabase.rpc("chat_list");
    setRows(data || []);
    return data || [];
  }, []);

  useEffect(() => {
    if (!visible) return;
    wanted.current = peerId;
    setPeer(null);
    supabase.auth.getUser().then(({ data }) => setMe(data?.user?.id || null));
    loadList().then((list) => {
      if (wanted.current) {
        const f = list.find((r) => r.peer_id === wanted.current);
        if (f) setPeer(f);
      }
    });
  }, [visible, peerId, loadList]);

  useEffect(() => {
    if (visible && !peer) loadList();
  }, [tick, visible, peer, loadList]);

  const handleRead = useCallback(() => {
    onChanged && onChanged();
  }, [onChanged]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={() => (peer ? setPeer(null) : onClose())} statusBarTranslucent>
      <View style={st.root}>
        <FloatOrb size={300} color="#3b82f6" base={0.25} drift={26} duration={5600} style={{ top: -100, right: -90 }} />
        <FloatOrb size={260} color={RED} base={0.25} drift={22} duration={6800} delay={500} style={{ bottom: -60, left: -80 }} />
        {peer ? (
          <Conversation
            peer={peer}
            me={me}
            tick={tick}
            onBack={() => {
              setPeer(null);
              loadList();
            }}
            onProfile={onOpenProfile}
            onRead={handleRead}
          />
        ) : (
          <View style={{ flex: 1 }}>
            <View style={st.top}>
              <Pressable onPress={onClose} hitSlop={12} style={st.round}>
                <Ionicons name="chevron-down" size={24} color="#fff" />
              </Pressable>
              <Text style={st.title}>Chat</Text>
              <View style={{ width: 42 }} />
            </View>
            <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 60 }}>
              {rows === null ? <ActivityIndicator color={RED} style={{ marginTop: 40 }} /> : null}
              {rows && rows.length === 0 ? (
                <Text style={st.empty}>Hali do'st yo'q. Odam qidirib follow bosing, u ham sizga follow bossa, yozishishingiz mumkin.</Text>
              ) : null}
              {(rows || []).map((r, i) => (
                <FadeIn key={r.peer_id} delay={Math.min(i, 8) * 40} distance={12}>
                  <Pressable onPress={() => setPeer(r)} style={st.row}>
                    <AvatarFrame uri={r.avatar_url} size={44} pad={12} frame={r.frame} letter={(r.username?.[0] || "?").toUpperCase()} />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <FxName text={r.username} fx={r.name_fx} size={16} badge={r.badge} streak={r.streak} />
                      <Text style={[st.prev, Number(r.unread) > 0 && { color: "#fff", fontWeight: "700" }]} numberOfLines={1}>
                        {r.last_body ? `${r.last_mine ? "Siz: " : ""}${r.last_body}` : "Yozishni boshlang"}
                      </Text>
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      {r.last_at ? <Text style={st.when}>{when(r.last_at)}</Text> : null}
                      {Number(r.unread) > 0 ? (
                        <View style={st.badge}>
                          <Text style={st.badgeTxt}>{String(r.unread)}</Text>
                        </View>
                      ) : null}
                    </View>
                  </Pressable>
                </FadeIn>
              ))}
            </ScrollView>
          </View>
        )}
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#080a12", paddingTop: 46, overflow: "hidden" },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, paddingBottom: 8 },
  round: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#ffffff14", borderWidth: 1, borderColor: "#ffffff26", alignItems: "center", justifyContent: "center" },
  title: { color: "#fff", fontSize: 19, fontWeight: "900" },
  peerHead: { flex: 1, flexDirection: "row", alignItems: "center", marginHorizontal: 10 },
  empty: { color: "#a4a8b6", textAlign: "center", marginTop: 40, paddingHorizontal: 24, lineHeight: 20 },
  row: { flexDirection: "row", alignItems: "center", padding: 10, marginBottom: 8, borderRadius: 16, borderWidth: 1, borderColor: "#ffffff1f", backgroundColor: "#ffffff0d" },
  prev: { color: "#a4a8b6", fontSize: 13, marginTop: 2 },
  when: { color: "#8f94a3", fontSize: 11 },
  badge: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: RED, alignItems: "center", justifyContent: "center", paddingHorizontal: 5, marginTop: 4 },
  badgeTxt: { color: "#fff", fontSize: 11, fontWeight: "900" },
  bubble: { maxWidth: "80%", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, marginVertical: 3, borderWidth: 1 },
  mine: { alignSelf: "flex-end", backgroundColor: RED + "55", borderColor: RED + "99", borderBottomRightRadius: 6 },
  theirs: { alignSelf: "flex-start", backgroundColor: "#ffffff14", borderColor: "#ffffff26", borderBottomLeftRadius: 6 },
  msg: { color: "#fff", fontSize: 15, lineHeight: 20 },
  time: { color: "#c9cddb", fontSize: 10, marginTop: 3, alignSelf: "flex-end" },
  inputBar: { flexDirection: "row", alignItems: "flex-end", padding: 10, paddingBottom: 14, borderTopWidth: 1, borderTopColor: "#ffffff14", backgroundColor: "#0b0d18" },
  input: { flex: 1, color: "#fff", backgroundColor: "#ffffff10", borderColor: "#ffffff26", borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 10, maxHeight: 110 },
  send: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", marginLeft: 8 },
  note: { color: "#a4a8b6", textAlign: "center", padding: 16, paddingBottom: 26, lineHeight: 19, backgroundColor: "#0b0d18" },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "#000000aa", justifyContent: "flex-end" },
  sheet: { backgroundColor: "#12141f", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 16, paddingBottom: 30 },
  sheetH: { color: "#fff", fontWeight: "900", fontSize: 16, marginBottom: 6 },
  opt: { flexDirection: "row", alignItems: "center", paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "#ffffff12" },
  optTxt: { color: "#fff", fontWeight: "700", fontSize: 15, marginLeft: 12 },
});
