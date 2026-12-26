import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "./src/supabase";
import { RED } from "./GlassUI";
import RoomScreen from "./RoomScreen";

const Ctx = createContext({ active: null, begin() {}, open() {}, minimize() {}, leave() {} });
export const useRoom = () => useContext(Ctx);

// Xona holatini butun ilova bo'ylab saqlaydi: xonadan chiqmasdan boshqa bo'limlarda yurish mumkin
export function RoomProvider({ children }) {
  const [active, setActive] = useState(null); // { id, initial, uid }
  const [minimized, setMinimized] = useState(false);
  const [info, setInfo] = useState({ count: 1, playing: false });
  const pulse = useRef(new Animated.Value(0)).current;

  // Ilova ochilganda eski (qolib ketgan) a'zolikni tozalash
  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (data?.session) {
        try {
          await supabase.rpc("room_leave");
        } catch (e) {}
      }
    })();
    const { data: sub } = supabase.auth.onAuthStateChange((ev) => {
      if (ev === "SIGNED_OUT") setActive(null);
    });
    return () => sub?.subscription?.unsubscribe?.();
  }, []);

  useEffect(() => {
    if (!active || !minimized) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [active, minimized, pulse]);

  const begin = useCallback((id, initial, uid) => {
    setInfo({ count: initial?.members?.length || 1, playing: !!initial?.room?.is_playing });
    setActive({ id, initial, uid });
    setMinimized(false);
  }, []);
  const open = useCallback(() => setMinimized(false), []);
  const minimize = useCallback(() => setMinimized(true), []);
  const exit = useCallback(() => {
    setActive(null);
    setMinimized(false);
  }, []);
  const onInfo = useCallback((count, playing) => setInfo((o) => (o.count === count && o.playing === playing ? o : { count, playing })), []);

  const value = useMemo(() => ({ active, minimized, begin, open, minimize, leave: exit }), [active, minimized, begin, open, minimize, exit]);
  const ring = { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] }) }] };

  return (
    <Ctx.Provider value={value}>
      {children}
      {active ? (
        <RoomScreen key={active.id} roomId={active.id} initial={active.initial} uid={active.uid} visible={!minimized} onMinimize={minimize} onExit={exit} onInfo={onInfo} />
      ) : null}
      {active && minimized ? (
        <View style={st.wrap} pointerEvents="box-none">
          <Animated.View style={[st.ring, ring]} pointerEvents="none" />
          <Pressable onPress={open} style={st.bubble}>
            <Ionicons name="headset" size={24} color="#fff" />
            <View style={st.badge}>
              <Text style={st.badgeT}>{info.count}</Text>
            </View>
          </Pressable>
        </View>
      ) : null}
    </Ctx.Provider>
  );
}

const st = StyleSheet.create({
  wrap: { position: "absolute", right: 14, bottom: 196, width: 56, height: 56, zIndex: 80, elevation: 80, alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute", width: 56, height: 56, borderRadius: 28, backgroundColor: RED },
  bubble: { width: 56, height: 56, borderRadius: 28, backgroundColor: RED, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#ffffff66", elevation: 8 },
  badge: { position: "absolute", top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: "#22c55e", alignItems: "center", justifyContent: "center", paddingHorizontal: 4, borderWidth: 1.5, borderColor: "#06040f" },
  badgeT: { color: "#fff", fontSize: 11, fontWeight: "900" },
});
