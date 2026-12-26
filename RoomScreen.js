import React, { useCallback, useEffect, useRef, useState } from "react";
import { Alert, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "./src/supabase";
import { PressScale, RED } from "./GlassUI";
import { Cover } from "./MiniPlayer";
import { FxName } from "./Cosmetics";
import { usePlayer } from "./PlayerContext";
import RoomMenus from "./RoomMenus";
import { EMOJIS, MemberStrip, ReactionLayer, RoomBackground, fmt, useReactions } from "./RoomParts";

// Birga tinglash xonasi: sinxron ijro, umumiy chat, a'zolar, reaksiyalar
export default function RoomScreen({ roomId, initial, uid, visible, onMinimize, onExit, onInfo }) {
  const p = usePlayer();
  const pRef = useRef(p);
  pRef.current = p;
  const [room, setRoom] = useState(initial?.room || null);
  const [members, setMembers] = useState(initial?.members || []);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState("");
  const [picker, setPicker] = useState(false);
  const [menu, setMenu] = useState(false);
  const [pwBox, setPwBox] = useState(false);
  const [pw, setPw] = useState("");
  const [all, setAll] = useState([]);
  const [reacts, addReact] = useReactions();
  const offset = useRef(initial?.server_now ? new Date(initial.server_now).getTime() - Date.now() : 0);
  const roomRef = useRef(room);
  roomRef.current = room;
  const membersRef = useRef(members);
  membersRef.current = members;
  const chRef = useRef(null);
  const listRef = useRef(null);
  const advancing = useRef(false);
  const isHost = room?.host_id === uid;
  useEffect(() => {
    onInfo && onInfo(members.length, !!room?.is_playing);
  }, [members.length, room?.is_playing]); // eslint-disable-line
  const track = all.find((t) => t.id === room?.track_id) || null;

  const target = useCallback((r) => {
    if (!r) return 0;
    const base = (r.position_ms || 0) / 1000;
    if (!r.is_playing) return base;
    return base + (Date.now() + offset.current - new Date(r.updated_at).getTime()) / 1000;
  }, []);

  // Xona holatiga ijroni moslash
  const sync0 = useCallback(
    async (r, tracks) => {
      const pl = pRef.current;
      if (!pl || !r) return;
      if (!r.track_id) {
        pl.pauseNow();
        return;
      }
      const tr = (tracks || []).find((t) => t.id === r.track_id);
      if (!tr) return;
      if (pl.track?.id !== r.track_id) {
        pl.playTrack(tr, [tr]);
        await new Promise((res) => setTimeout(res, 900));
      }
      const q = pRef.current;
      const tg = target(r);
      if (!q.duration || tg < q.duration - 0.5) {
        if (r.is_playing && Math.abs((q.position || 0) - tg) > 1.2) q.seek(tg);
        if (!r.is_playing) q.seek(tg);
      }
      if (r.is_playing && (!q.duration || tg < q.duration - 0.5)) pRef.current.playNow();
      if (!r.is_playing) pRef.current.pauseNow();
    },
    [target]
  );

  const syncing = useRef(false);
  const pending = useRef(null);
  const sync = useCallback(
    async (r, tracks) => {
      if (syncing.current) {
        pending.current = [r, tracks];
        return;
      }
      syncing.current = true;
      try {
        await sync0(r, tracks);
      } catch (e) {}
      syncing.current = false;
      const n = pending.current;
      pending.current = null;
      if (n) sync(n[0], n[1]);
    },
    [sync0]
  );

  const applyState = useCallback((s) => {
    if (s?.server_now) offset.current = new Date(s.server_now).getTime() - Date.now();
    if (s?.room) setRoom(s.room);
    if (s?.members) setMembers(s.members);
  }, []);

  const allRef = useRef([]);
  const leave = useCallback(
    async (silent) => {
      try {
        await supabase.rpc("room_leave");
      } catch (e) {}
      const pl = pRef.current;
      pl?.pauseNow();
      if (!silent) onExit();
    },
    [onExit]
  );

  // Boshlang'ich yuklash + realtime
  useEffect(() => {
    let alive = true;
    (async () => {
      const { data: tr } = await supabase.from("tracks").select("*").eq("published", true);
      if (!alive) return;
      allRef.current = tr || [];
      setAll(tr || []);
      const { data: h } = await supabase.rpc("room_history", { p_room: roomId, p_limit: 50 });
      if (alive && Array.isArray(h)) setMsgs(h);
      sync(roomRef.current, tr || []);
    })();

    const ch = supabase
      .channel(`room-${roomId}`, { config: { broadcast: { self: true } } })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "rooms", filter: `id=eq.${roomId}` }, (pl) => {
        setRoom(pl.new);
        sync(pl.new, allRef.current);
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "rooms", filter: `id=eq.${roomId}` }, () => {
        Alert.alert("Xona yopildi");
        leave();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "room_members", filter: `room_id=eq.${roomId}` }, async () => {
        const { data } = await supabase.rpc("room_state", { p_room: roomId });
        if (data?.ok) applyState(data);
        else if (data?.error === "not_member") {
          Alert.alert("Siz xonadan chiqarildingiz");
          leave(true);
          onExit();
        }
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "room_messages", filter: `room_id=eq.${roomId}` }, (pl) => {
        const m = pl.new;
        const u = membersRef.current.find((x) => x.user_id === m.user_id);
        setMsgs((a) => (a.some((x) => x.id === m.id) ? a : [...a.slice(-99), { ...m, username: u?.username }]));
      })
      .on("broadcast", { event: "react" }, ({ payload }) => addReact(payload?.e || "🔥"))
      .subscribe();
    chRef.current = ch;

    // yurak urishi + qayta moslash
    const hb = setInterval(async () => {
      const { data } = await supabase.rpc("room_state", { p_room: roomId });
      if (!alive) return;
      if (data?.ok) {
        applyState(data);
        const r = data.room;
        const q = pRef.current;
        const tg = target(r);
        if (r.track_id && q?.track?.id === r.track_id) {
          if (r.is_playing && !q.playing && (!q.duration || tg < q.duration - 0.5)) q.playNow();
          if (r.is_playing && q.playing && Math.abs((q.position || 0) - tg) > 2.5) q.seek(tg);
          if (!r.is_playing) q.pauseNow();
        } else if (r.track_id) sync(r, allRef.current);
      } else if (data?.error === "not_member") {
        Alert.alert("Siz xonadan chiqarildingiz");
        leave(true);
        onExit();
      }
    }, 20000);

    return () => {
      alive = false;
      clearInterval(hb);
      supabase.removeChannel(ch);
    };
    // eslint-disable-next-line
  }, [roomId]);

  useEffect(() => {
    if (msgs.length) setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  }, [msgs.length]);

  async function setPlayback(trackId, playing, posMs) {
    const { data } = await supabase.rpc("room_set_playback", { p_room: roomId, p_track_id: trackId, p_playing: playing, p_position_ms: Math.round(posMs) });
    if (data?.ok) {
      applyState(data);
      sync(data.room, allRef.current);
    } else if (data?.error) Alert.alert("Xato", data.error);
  }
  const pickTrack = (t) => {
    setPicker(false);
    setPlayback(t.id, true, 0);
  };
  const nextRandom = useCallback(() => {
    const pool = allRef.current.filter((t) => t.id !== roomRef.current?.track_id);
    if (pool.length) setPlayback(pool[Math.floor(Math.random() * pool.length)].id, true, 0);
    // eslint-disable-next-line
  }, []);
  const hostToggle = () => {
    if (!room?.track_id) return setPicker(true);
    setPlayback(room.track_id, !room.is_playing, room.is_playing ? target(room) * 1000 : room.position_ms);
  };

  // Host: qo'shiq tugasa keyingisini avtomatik qo'yadi
  useEffect(() => {
    if (!isHost || !room?.is_playing || !p?.track || p.track.id !== room.track_id) return;
    if (!p.playing && p.duration > 1 && p.position >= p.duration - 1.5 && !advancing.current) {
      advancing.current = true;
      nextRandom();
      setTimeout(() => (advancing.current = false), 4000);
    }
  }, [isHost, room, p?.playing, p?.position, p?.duration, p?.track, nextRandom]);

  async function send() {
    const b = text.trim();
    if (!b) return;
    setText("");
    const { data } = await supabase.rpc("room_send", { p_room: roomId, p_body: b });
    if (data && !data.ok) Alert.alert("", data.error || "Yuborilmadi");
  }
  function react(e) {
    chRef.current?.send({ type: "broadcast", event: "react", payload: { e } });
  }
  function memberMenu(m) {
    if (m.user_id === uid) return;
    const opts = [
      { text: "Shikoyat qilish", onPress: () => reportUser(m) },
      ...(isHost ? [{ text: "Xonadan chiqarish", style: "destructive", onPress: () => supabase.rpc("room_kick", { p_room: roomId, p_user: m.user_id }) }] : []),
      { text: "Bekor", style: "cancel" },
    ];
    Alert.alert(m.username || "Foydalanuvchi", "", opts);
  }
  function reportUser(m) {
    Alert.alert("Shikoyat", "Sababi?", [
      { text: "Haqorat / spam", onPress: () => doReport(m, "Haqorat yoki spam") },
      { text: "Nomaqbul kontent", onPress: () => doReport(m, "Nomaqbul kontent") },
      { text: "Bekor", style: "cancel" },
    ]);
  }
  async function doReport(m, reason) {
    const { data } = await supabase.rpc("room_report", { p_room: roomId, p_user: m.user_id, p_reason: reason });
    Alert.alert(data?.ok ? "Yuborildi" : "Xato", data?.ok ? "Shikoyat adminga yuborildi." : data?.error || "");
  }

  function askLeave() {
    setMenu(false);
    Alert.alert("Xonadan chiqasizmi?", "", [{ text: "Qolish", style: "cancel" }, { text: "Chiqish", style: "destructive", onPress: () => leave() }]);
  }
  async function savePw(clear) {
    const val = clear ? "" : pw.trim();
    if (!clear && val.length < 3) return Alert.alert("", "Parol kamida 3 belgi bo'lsin");
    const { data, error } = await supabase.rpc("room_set_password", { p_room: roomId, p_password: val });
    if (error || !data?.ok) return Alert.alert("Xato", error?.message || data?.error || "");
    applyState(data);
    setPw("");
    setPwBox(false);
    setMenu(false);
    Alert.alert(clear ? "Parol olib tashlandi" : "Parol qo'yildi", clear ? "Endi xonaga hamma kira oladi." : "Yangi kirmoqchi bo'lganlardan parol so'raladi.");
  }

  const pos = p?.track?.id === room?.track_id ? p?.position || 0 : 0;
  const dur = p?.track?.id === room?.track_id ? p?.duration || 0 : 0;

  return (
    <Modal visible={!!visible} animationType="slide" onRequestClose={onMinimize} statusBarTranslucent>
      <View style={st.root}>
        <RoomBackground playing={!!room?.is_playing} />
        <View style={{ flex: 1, paddingTop: 44 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          <View style={st.head}>
            <Pressable onPress={onMinimize} hitSlop={10} style={st.back}>
              <Ionicons name="chevron-down" size={22} color="#fff" />
            </Pressable>
            <View style={{ flex: 1, marginHorizontal: 10 }}>
              <Text style={st.name} numberOfLines={1}>{room?.name}</Text>
              <Text style={st.sub}>{room?.has_password ? "🔒 " : ""}{members.length}/10 kishi • {isHost ? "siz xona egasisiz" : "xona egasi boshqaradi"}</Text>
            </View>
            <Pressable onPress={() => setMenu((v) => !v)} hitSlop={10} style={st.back}>
              <Ionicons name="ellipsis-horizontal" size={22} color="#fff" />
            </Pressable>
          </View>

          <MemberStrip members={members} playing={!!room?.is_playing} onPress={memberMenu} />

          <View style={st.now}>
            {track ? <Cover track={track} size={64} radius={16} /> : <View style={st.noCover}><Ionicons name="musical-notes" size={26} color="#ffffff88" /></View>}
            <View style={{ flex: 1, marginHorizontal: 12 }}>
              <Text style={st.tt} numberOfLines={1}>{track?.title || "Qo'shiq tanlanmagan"}</Text>
              <Text style={st.ta} numberOfLines={1}>{track?.artist || (isHost ? "Pastdagi tugma bilan tanlang" : "Xona egasi qo'shiq tanlaydi")}</Text>
              <View style={st.bar}><View style={[st.fill, { width: `${dur ? Math.min(100, (pos / dur) * 100) : 0}%` }]} /></View>
              <Text style={st.time}>{fmt(pos)} / {fmt(dur)}</Text>
            </View>
            {isHost ? (
              <View style={{ alignItems: "center", gap: 8 }}>
                <PressScale onPress={hostToggle}>
                  <View style={st.play}><Ionicons name={room?.is_playing ? "pause" : "play"} size={22} color="#fff" /></View>
                </PressScale>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <Pressable onPress={nextRandom} hitSlop={8}><Ionicons name="play-skip-forward" size={20} color="#fff" /></Pressable>
                  <Pressable onPress={() => setPicker(true)} hitSlop={8}><Ionicons name="list" size={20} color="#fff" /></Pressable>
                </View>
              </View>
            ) : null}
          </View>

          <FlatList
            ref={listRef}
            data={msgs}
            keyExtractor={(m) => String(m.id)}
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: 12, paddingBottom: 6 }}
            renderItem={({ item }) => {
              const mine = item.user_id === uid;
              const u = members.find((x) => x.user_id === item.user_id);
              return (
                <View style={[st.bub, mine ? st.mine : st.other]}>
                  {!mine ? <FxName text={item.username || u?.username || "?"} fx={u?.name_fx} size={12} badge={u?.badge} streak={u?.streak} /> : null}
                  <Text style={st.body}>{item.body}</Text>
                </View>
              );
            }}
          />

          <View style={st.reactRow}>
            {EMOJIS.map((e) => (
              <Pressable key={e} onPress={() => react(e)} hitSlop={4}>
                <Text style={{ fontSize: 26 }}>{e}</Text>
              </Pressable>
            ))}
          </View>
          <View style={st.inputRow}>
            <TextInput style={st.input} value={text} onChangeText={setText} placeholder="Xonada yozing…" placeholderTextColor="#8a8fa3" maxLength={300} onSubmitEditing={send} returnKeyType="send" />
            <PressScale onPress={send}>
              <View style={st.send}><Ionicons name="send" size={18} color="#fff" /></View>
            </PressScale>
          </View>
        </KeyboardAvoidingView>
        </View>
        <ReactionLayer items={reacts} />

        <RoomMenus menu={menu} setMenu={setMenu} pwBox={pwBox} setPwBox={setPwBox} pw={pw} setPw={setPw} isHost={isHost} hasPassword={!!room?.has_password} onSave={savePw} onLeave={askLeave} />

        {picker ? (
          <View style={st.picker}>
            <View style={st.pickHead}>
              <Text style={st.name}>Qo'shiq tanlang</Text>
              <Pressable onPress={() => setPicker(false)} hitSlop={10}><Ionicons name="close" size={24} color="#fff" /></Pressable>
            </View>
            <FlatList
              data={all}
              keyExtractor={(t) => String(t.id)}
              renderItem={({ item }) => (
                <Pressable onPress={() => pickTrack(item)} style={st.prow}>
                  <Cover track={item} size={44} radius={10} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={st.tt} numberOfLines={1}>{item.title}</Text>
                    <Text style={st.ta} numberOfLines={1}>{item.artist}</Text>
                  </View>
                </Pressable>
              )}
            />
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#06040f" },
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingBottom: 8 },
  back: { width: 38, height: 38, borderRadius: 19, backgroundColor: "#ffffff1c", alignItems: "center", justifyContent: "center" },
  name: { color: "#fff", fontSize: 18, fontWeight: "900" },
  sub: { color: "#b8bdd0", fontSize: 12, marginTop: 1 },
  now: { flexDirection: "row", alignItems: "center", marginHorizontal: 12, marginTop: 8, padding: 12, borderRadius: 20, backgroundColor: "#ffffff14", borderWidth: 1, borderColor: "#ffffff26" },
  noCover: { width: 64, height: 64, borderRadius: 16, backgroundColor: "#ffffff14", alignItems: "center", justifyContent: "center" },
  tt: { color: "#fff", fontWeight: "800", fontSize: 15 },
  ta: { color: "#b8bdd0", fontSize: 12, marginTop: 2 },
  bar: { height: 4, borderRadius: 2, backgroundColor: "#ffffff25", marginTop: 8, overflow: "hidden" },
  fill: { height: 4, backgroundColor: RED },
  time: { color: "#9aa0b6", fontSize: 10, marginTop: 3 },
  play: { width: 48, height: 48, borderRadius: 24, backgroundColor: RED, alignItems: "center", justifyContent: "center" },
  bub: { maxWidth: "82%", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, marginBottom: 6 },
  mine: { alignSelf: "flex-end", backgroundColor: "#ff3048aa" },
  other: { alignSelf: "flex-start", backgroundColor: "#ffffff1c" },
  body: { color: "#fff", fontSize: 14, lineHeight: 19 },
  reactRow: { flexDirection: "row", justifyContent: "space-around", paddingVertical: 6, paddingHorizontal: 8 },
  inputRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingBottom: 14, paddingTop: 4, gap: 10 },
  input: { flex: 1, color: "#fff", backgroundColor: "#ffffff18", borderRadius: 22, paddingHorizontal: 16, paddingVertical: 11, borderWidth: 1, borderColor: "#ffffff22" },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: RED, alignItems: "center", justifyContent: "center" },
  picker: { position: "absolute", left: 0, right: 0, bottom: 0, top: 90, backgroundColor: "#0b0914f2", borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 14 },
  pickHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  prow: { flexDirection: "row", alignItems: "center", paddingVertical: 8 },
});
