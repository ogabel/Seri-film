import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { supabase } from "./src/supabase";

// Global musiqa pleyeri (expo-audio). Butun ilova bitta pleyerdan foydalanadi.
// expo-audio hali o'rnatilmagan (eski build) bo'lsa, ilova buzilmaydi: available = false.

let Audio = null;
try {
  Audio = require("expo-audio");
  if (!Audio || !Audio.createAudioPlayer) Audio = null;
} catch (e) {
  Audio = null;
}

const PALETTE = ["#ff3048", "#ff7a18", "#ffc233", "#22c55e", "#22d3ee", "#3b82f6", "#a855f7", "#ec4899"];
// Qo'shiq nomiga qarab doim bir xil rang beradi (rang-barang fon uchun)
export function trackColor(t) {
  const str = (t && (t.title || "") + (t.artist || "")) || "x";
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}
export function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const Ctx = createContext(null);
export const usePlayer = () => useContext(Ctx);

export function PlayerProvider({ children }) {
  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState("off"); // off | all | one
  const [fullOpen, setFullOpen] = useState(false);
  const [error, setError] = useState("");
  const [menuTrack, setMenuTrack] = useState(null);
  const [plTick, setPlTick] = useState(0);

  const player = useRef(null);
  const sub = useRef(null);
  const st = useRef({ queue: [], index: -1, shuffle: false, repeat: "off" });
  const advance = useRef(() => {});
  st.current = { queue, index, shuffle, repeat };

  const track = index >= 0 ? queue[index] : null;

  // akkauntdan chiqilganda musiqa to'xtaydi va pleyer yo'qoladi
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((ev) => {
      if (ev !== "SIGNED_OUT") return;
      try {
        player.current?.pause();
      } catch (e) {}
      setPlaying(false);
      setFullOpen(false);
      setQueue([]);
      setIndex(-1);
      setPosition(0);
      setDuration(0);
    });
    return () => data?.subscription?.unsubscribe?.();
  }, []);

  // pleyerni bir marta yaratamiz
  const ensurePlayer = useCallback(() => {
    if (!Audio) return null;
    if (player.current) return player.current;
    try {
      Audio.setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        interruptionMode: "doNotMix",
      }).catch(() => {});
      const p = Audio.createAudioPlayer(null);
      sub.current = p.addListener("playbackStatusUpdate", (s) => {
        setPlaying(!!s.playing);
        setLoading(!!s.isBuffering && !s.playing);
        setPosition(s.currentTime || 0);
        if (s.duration > 0) setDuration(s.duration);
        if (s.didJustFinish) advance.current(true);
      });
      player.current = p;
      return p;
    } catch (e) {
      return null;
    }
  }, []);

  useEffect(
    () => () => {
      try {
        sub.current?.remove?.();
        player.current?.remove?.();
      } catch (e) {}
    },
    []
  );

  const load = useCallback(
    (t) => {
      const p = ensurePlayer();
      if (!p || !t) {
        setError("Pleyer hozircha mavjud emas (ilovani yangilang).");
        return;
      }
      setError("");
      setPosition(0);
      setDuration(t.duration_sec || 0);
      setLoading(true);
      try {
        p.replace({ uri: t.audio_url });
        p.play();
        p.setActiveForLockScreen?.(
          true,
          {
            title: t.title,
            artist: t.artist,
            albumTitle: t.album || undefined,
            artworkUrl: t.cover_url || undefined,
          },
          { showSeekBackward: true, showSeekForward: true }
        );
      } catch (e) {
        setError("Qo'shiqni ochib bo'lmadi.");
      }
      supabase.rpc("track_played", { p_track_id: t.id }).then(
        () => {},
        () => {}
      );
    },
    [ensurePlayer]
  );

  const playAt = useCallback(
    (list, i) => {
      if (!list[i]) return;
      setQueue(list);
      setIndex(i);
      st.current = { ...st.current, queue: list, index: i };
      load(list[i]);
    },
    [load]
  );

  // Qo'shiqni berilgan ro'yxat (navbat) bilan boshlash
  const playTrack = useCallback(
    (t, list) => {
      const l = list && list.length ? list : [t];
      const i = Math.max(0, l.findIndex((x) => x.id === t.id));
      playAt(l, i);
    },
    [playAt]
  );

  const pickNext = useCallback((auto) => {
    const { queue: q, index: i, shuffle: sh, repeat: rp } = st.current;
    if (!q.length) return -1;
    if (auto && rp === "one") return i;
    if (sh && q.length > 1) {
      let n = i;
      while (n === i) n = Math.floor(Math.random() * q.length);
      return n;
    }
    if (i + 1 < q.length) return i + 1;
    return rp === "all" || !auto ? 0 : -1;
  }, []);

  const next = useCallback(
    (auto = false) => {
      const n = pickNext(auto);
      if (n < 0) {
        setPlaying(false);
        try {
          player.current?.pause();
        } catch (e) {}
        return;
      }
      playAt(st.current.queue, n);
    },
    [pickNext, playAt]
  );
  advance.current = next;

  const prev = useCallback(() => {
    const { queue: q, index: i } = st.current;
    if (!q.length) return;
    if (position > 4) {
      player.current?.seekTo(0);
      return;
    }
    playAt(q, i > 0 ? i - 1 : q.length - 1);
  }, [playAt, position]);

  const toggle = useCallback(() => {
    const p = player.current;
    if (!p) return;
    try {
      if (p.playing) p.pause();
      else p.play();
    } catch (e) {}
  }, []);

  const playNow = useCallback(() => {
    try {
      player.current?.play();
    } catch (e) {}
  }, []);
  const pauseNow = useCallback(() => {
    try {
      player.current?.pause();
    } catch (e) {}
  }, []);

  const seek = useCallback((sec) => {
    try {
      player.current?.seekTo(Math.max(0, sec));
      setPosition(Math.max(0, sec));
    } catch (e) {}
  }, []);

  const value = useMemo(
    () => ({
      available: !!Audio,
      track,
      queue,
      index,
      playing,
      loading,
      position,
      duration,
      shuffle,
      repeat,
      fullOpen,
      error,
      menuTrack,
      plTick,
      openMenu: (t) => setMenuTrack(t),
      closeMenu: () => setMenuTrack(null),
      bumpPlaylists: () => setPlTick((n) => n + 1),
      playTrack,
      next: () => next(false),
      prev,
      toggle,
      playNow,
      pauseNow,
      seek,
      openFull: () => setFullOpen(true),
      closeFull: () => setFullOpen(false),
      toggleShuffle: () => setShuffle((v) => !v),
      cycleRepeat: () =>
        setRepeat((r) => (r === "off" ? "all" : r === "all" ? "one" : "off")),
    }),
    [track, queue, index, playing, loading, position, duration, shuffle, repeat, fullOpen, error, menuTrack, plTick, playTrack, next, prev, toggle, playNow, pauseNow, seek]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
