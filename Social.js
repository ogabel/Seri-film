import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "./src/supabase";
import { FadeIn, PressScale, RED } from "./GlassUI";
import { AvatarFrame, FxName, ProfileBackground } from "./Cosmetics";
import Leaderboard from "./Leaderboard";
import Chat from "./Chat";

const Ctx = createContext(null);
export const useSocial = () => useContext(Ctx);

// Tepadagi chat tugmasi (o'qilmagan xabarlar soni bilan)
export function ChatButton() {
  const s = useContext(Ctx);
  return (
    <Pressable onPress={() => s?.openChat()} hitSlop={10} style={{ padding: 4 }}>
      <Ionicons name="chatbubble-ellipses" size={24} color="#fff" />
      {s?.unread > 0 ? (
        <View style={st.ub}>
          <Text style={st.ubTxt}>{s.unread > 99 ? "99+" : String(s.unread)}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

// Follow tugmasi (qatorlarda va profilda)
export function FollowBtn({ userId, following, onChange, small }) {
  const [busy, setBusy] = useState(false);
  async function press() {
    if (busy) return;
    setBusy(true);
    const { data, error } = await supabase.rpc("toggle_follow", { p_user_id: userId });
    setBusy(false);
    if (error || !data?.ok) return Alert.alert("Xato", error?.message || data?.error || "Bajarilmadi");
    onChange && onChange(data);
  }
  return (
    <Pressable onPress={press} style={[st.fbtn, small && st.fbtnS, following ? st.fOn : st.fOff]}>
      {busy ? <ActivityIndicator size="small" color="#fff" /> : <Text style={st.fTxt}>{following ? "Following" : "Follow"}</Text>}
    </Pressable>
  );
}

// Odam qatori: avatar, nik, (ixtiyoriy) follow tugmasi
export function UserRow({ u, onPress, showFollow = true, right }) {
  const [on, setOn] = useState(!!u.i_follow);
  useEffect(() => setOn(!!u.i_follow), [u.i_follow]);
  return (
    <Pressable onPress={onPress} style={st.row}>
      <AvatarFrame uri={u.avatar_url} size={40} pad={12} frame={u.frame} letter={(u.username?.[0] || "?").toUpperCase()} />
      <View style={{ flex: 1, marginLeft: 10 }}>
        <FxName text={u.username} fx={u.name_fx} size={16} badge={u.badge} streak={u.streak} />
      </View>
      {right || null}
      {showFollow ? <FollowBtn small userId={u.user_id} following={on} onChange={(d) => setOn(d.following)} /> : null}
    </Pressable>
  );
}

function ListModal({ list, onClose, onOpen }) {
  const [rows, setRows] = useState(null);
  useEffect(() => {
    if (!list) return;
    setRows(null);
    supabase.rpc("list_follows", { p_user_id: list.userId, p_kind: list.kind }).then(({ data }) => setRows(data || []));
  }, [list]);
  return (
    <Modal visible={!!list} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={st.root}>
        <View style={st.top}>
          <Pressable onPress={onClose} hitSlop={12} style={st.round}>
            <Ionicons name="chevron-down" size={24} color="#fff" />
          </Pressable>
          <Text style={st.title}>{list?.kind === "followers" ? "Followers" : "Following"}</Text>
          <View style={{ width: 42 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 60 }}>
          {rows === null ? <ActivityIndicator color={RED} style={{ marginTop: 30 }} /> : null}
          {rows && rows.length === 0 ? <Text style={st.empty}>Hali hech kim yo'q</Text> : null}
          {(rows || []).map((u) => (
            <UserRow key={u.user_id} u={u} onPress={() => onOpen(u.user_id)} />
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}

function ProfileModal({ id, onClose, onList, onChat }) {
  const [p, setP] = useState(null);
  useEffect(() => {
    if (!id) return;
    setP(null);
    supabase.rpc("get_profile", { p_user_id: id }).then(({ data }) => setP(data || { ok: false }));
  }, [id]);
  const letter = (p?.username?.[0] || "?").toUpperCase();
  const mutual = p?.i_follow && p?.follows_me;
  return (
    <Modal visible={!!id} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={st.root}>
        {p?.ok ? <ProfileBackground bg={p.bg} /> : null}
        <View style={st.top}>
          <Pressable onPress={onClose} hitSlop={12} style={st.round}>
            <Ionicons name="chevron-down" size={24} color="#fff" />
          </Pressable>
          <Text style={st.title}>Profil</Text>
          <View style={{ width: 42 }} />
        </View>
        {!p ? <ActivityIndicator color={RED} style={{ marginTop: 60 }} /> : null}
        {p && !p.ok ? <Text style={st.empty}>{p.error || "Topilmadi"}</Text> : null}
        {p?.ok ? (
          <FadeIn>
            <View style={{ alignItems: "center", marginTop: 20 }}>
              <AvatarFrame uri={p.avatar_url} size={104} frame={p.frame} letter={letter} />
              <FxName text={p.username} fx={p.name_fx} size={26} badge={p.badge} streak={p.streak} style={{ marginTop: 10 }} />
              {mutual ? <Text style={st.badge}>Do'stlar</Text> : p.follows_me ? <Text style={st.badge}>Sizga follow bosgan</Text> : null}
              <View style={st.stats}>
                <Pressable style={st.stat} onPress={() => onList({ userId: p.user_id, kind: "followers" })}>
                  <Text style={st.statN}>{p.followers}</Text>
                  <Text style={st.statL}>Followers</Text>
                </Pressable>
                <Pressable style={st.stat} onPress={() => onList({ userId: p.user_id, kind: "following" })}>
                  <Text style={st.statN}>{p.following}</Text>
                  <Text style={st.statL}>Following</Text>
                </Pressable>
                <View style={st.stat}>
                  <Text style={st.statN}>{p.plays}</Text>
                  <Text style={st.statL}>Tinglagan</Text>
                </View>
              </View>
              <FollowBtn
                userId={p.user_id}
                following={p.i_follow}
                onChange={(d) => setP((x) => ({ ...x, i_follow: d.following, followers: d.followers }))}
              />
              {mutual ? (
                <Pressable onPress={() => onChat(p.user_id)} style={[st.fbtn, st.fOn, { marginTop: 12, flexDirection: "row" }]}>
                  <Ionicons name="chatbubble-ellipses" size={16} color="#fff" />
                  <Text style={[st.fTxt, { marginLeft: 8 }]}>Chat</Text>
                </Pressable>
              ) : null}
            </View>
          </FadeIn>
        ) : null}
      </View>
    </Modal>
  );
}

export function SocialProvider({ children }) {
  const [profileId, setProfileId] = useState(null);
  const [list, setList] = useState(null);
  const [lb, setLb] = useState(false);
  const [chat, setChat] = useState(null); // null | { peer }
  const [unread, setUnread] = useState(0);
  const [tick, setTick] = useState(0);
  const [uid, setUid] = useState(null);

  const refreshUnread = useCallback(async () => {
    const { data } = await supabase.rpc("chat_unread_total");
    setUnread(Number(data) || 0);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUid(data?.session?.user?.id || null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setUid(s?.user?.id || null));
    return () => sub?.subscription?.unsubscribe();
  }, []);

  // Yangi xabar real vaqtda keladi
  useEffect(() => {
    if (!uid) {
      setUnread(0);
      return undefined;
    }
    refreshUnread();
    const ch = supabase
      .channel(`chat-${uid}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `receiver_id=eq.${uid}` }, () => {
        setTick((n) => n + 1);
        refreshUnread();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [uid, refreshUnread]);
  const openProfile = useCallback((id) => {
    setList(null);
    setProfileId(id);
  }, []);
  const value = useMemo(
    () => ({
      openProfile,
      openFollows: (userId, kind) => setList({ userId, kind }),
      openLeaderboard: () => setLb(true),
      openChat: (peerId) => setChat({ peer: peerId || null }),
      unread,
    }),
    [openProfile, unread]
  );
  return (
    <Ctx.Provider value={value}>
      {children}
      <Leaderboard visible={lb} onClose={() => setLb(false)} onOpen={openProfile} />
      <ProfileModal id={profileId} onClose={() => setProfileId(null)} onList={setList} onChat={(id) => setChat({ peer: id })} />
      <Chat visible={!!chat} peerId={chat?.peer} tick={tick} onClose={() => { setChat(null); refreshUnread(); }} onOpenProfile={openProfile} onChanged={refreshUnread} />
      <ListModal list={list} onClose={() => setList(null)} onOpen={openProfile} />
    </Ctx.Provider>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#080a12", paddingTop: 46, overflow: "hidden" },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 },
  round: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#ffffff14", borderWidth: 1, borderColor: "#ffffff26", alignItems: "center", justifyContent: "center" },
  title: { color: "#fff", fontSize: 19, fontWeight: "900" },
  empty: { color: "#a4a8b6", textAlign: "center", marginTop: 40, paddingHorizontal: 30 },
  row: { flexDirection: "row", alignItems: "center", padding: 10, marginBottom: 8, borderRadius: 16, borderWidth: 1, borderColor: "#ffffff1f", backgroundColor: "#ffffff0d" },
  fbtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 16, borderWidth: 1.3, alignItems: "center", justifyContent: "center", minWidth: 96 },
  fbtnS: { paddingHorizontal: 12, paddingVertical: 7, minWidth: 84, borderRadius: 14 },
  fOn: { backgroundColor: "#ffffff14", borderColor: "#ffffff40" },
  fOff: { backgroundColor: RED + "44", borderColor: RED },
  fTxt: { color: "#fff", fontWeight: "800", fontSize: 13 },
  badge: { color: "#22c55e", fontWeight: "800", fontSize: 12, marginTop: 6 },
  stats: { flexDirection: "row", gap: 28, marginVertical: 22 },
  ub: { position: "absolute", right: -4, top: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: RED, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  ubTxt: { color: "#fff", fontSize: 10, fontWeight: "900" },
  stat: { alignItems: "center", minWidth: 70 },
  statN: { color: "#fff", fontSize: 22, fontWeight: "900" },
  statL: { color: "#a4a8b6", fontSize: 12, marginTop: 2 },
});
