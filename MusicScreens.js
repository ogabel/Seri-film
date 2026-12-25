import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Image, RefreshControl, ScrollView, Text, View } from "react-native";
import { supabase } from "./src/supabase";
import { Cover } from "./MiniPlayer";
import { openArtist, artistKey } from "./artistBus";
import { FadeIn, FloatOrb, GlassCard, GlassChip, GlassInput, PressScale, PulseText, RED } from "./GlassUI";
import { usePlayer } from "./PlayerContext";
import { GENRES, TrackCard, TrackRow, useLikes, useTracks } from "./MusicParts";
import PlaylistsView from "./PlaylistsView";
import PeopleSearch from "./PeopleSearch";

const MUTED = "#a4a8b6";

// Kayfiyat radiosi: kayfiyat -> janrlar (qo'shiqlardagi janr yorlig'i bo'yicha)
const MOODS = [
  { k: "happy", label: "😄 Xursand", color: "#ffc233", genres: ["pop", "estrada", "rep"] },
  { k: "sad", label: "🌧 G'amgin", color: "#6aa3ff", genres: ["lo-fi", "xalq"] },
  { k: "sport", label: "💪 Sport", color: "#ff3048", genres: ["rep", "rok"] },
  { k: "calm", label: "🌙 Tinch", color: "#a855f7", genres: ["lo-fi"] },
  { k: "love", label: "💘 Sevgi", color: "#ff5ea8", genres: ["estrada", "xalq", "pop"] },
  { k: "focus", label: "🎯 Fokus", color: "#22d3ee", genres: ["lo-fi", "rok"] },
];
const shuffle = (a) => {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
};

function Empty({ text }) {
  return <Text style={{ color: MUTED, textAlign: "center", marginTop: 30, paddingHorizontal: 30 }}>{text}</Text>;
}

function Warn({ error, available }) {
  if (error) return <Empty text={`Xato: ${error}`} />;
  if (available === false)
    return <Text style={{ color: "#ffb84d", textAlign: "center", fontSize: 12, marginBottom: 6 }}>Musiqa pleyeri uchun ilovaning yangi versiyasi kerak.</Text>;
  return null;
}

// ---------- BOSH SAHIFA ----------
export function MusicHome({ user, darkMode = true }) {
  const p = usePlayer();
  const { tracks, loading, error, reload } = useTracks();
  const { ids, toggle } = useLikes(user?.id);
  const [genre, setGenre] = useState("Barchasi");
  const [mood, setMood] = useState(null);
  const textCol = darkMode ? "#fff" : "#111318";
  const moodObj = MOODS.find((m) => m.k === mood);
  const startRadio = (m) => {
    setMood(m.k);
    let l = tracks.filter((t) => (t.genres || []).some((g) => m.genres.includes((g || "").toLowerCase())));
    if (l.length < 3) l = tracks;
    l = shuffle(l);
    if (l.length) play(l[0], l);
  };

  const list = useMemo(
    () => (genre === "Barchasi" ? tracks : tracks.filter((t) => (t.genres || []).some((g) => g.toLowerCase() === genre.toLowerCase()))),
    [tracks, genre]
  );
  const [weekly, setWeekly] = useState(null); // [{track_id, plays}]
  useEffect(() => {
    supabase.rpc("weekly_top", { p_limit: 10 }).then(({ data }) => setWeekly(Array.isArray(data) ? data : []));
  }, [tracks.length]);
  const popular = useMemo(() => {
    const byId = new Map(tracks.map((t) => [t.id, t]));
    const fromWeek = (weekly || []).map((w) => byId.get(w.track_id)).filter(Boolean);
    return fromWeek.length >= 3 ? fromWeek : [...tracks].sort((a, b) => b.play_count - a.play_count).slice(0, 10);
  }, [weekly, tracks]);
  const weekPlays = useMemo(() => new Map((weekly || []).map((w) => [w.track_id, w.plays])), [weekly]);
  const dayTrack = useMemo(() => {
    if (!tracks.length) return null;
    const d = new Date();
    const key = d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
    const sorted = [...tracks].sort((a, b) => a.id - b.id);
    return sorted[key % sorted.length];
  }, [tracks]);
  const [photos, setPhotos] = useState({});
  useEffect(() => {
    supabase.from("artist_photos").select("artist_key, photo_url").then(({ data }) => {
      const m = {};
      (data || []).forEach((r) => (m[r.artist_key] = r.photo_url));
      setPhotos(m);
    });
  }, [tracks.length]);
  const artists = useMemo(() => {
    const m = new Map();
    tracks.forEach((t) => {
      const k = artistKey(t.artist);
      if (!m.has(k)) m.set(k, { name: t.artist, t, n: 0 });
      m.get(k).n += 1;
    });
    return [...m.values()].sort((a, b) => b.n - a.n).slice(0, 20);
  }, [tracks]);
  const play = (t, l) => p?.playTrack(t, l);

  return (
    <ScrollView
      contentContainerStyle={{ paddingBottom: 190 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={reload} tintColor={RED} />}
    >
      <FadeIn delay={60}>
        <GlassCard darkMode={darkMode} shimmer style={{ margin: 14, padding: 22, minHeight: 170, justifyContent: "center" }}>
          <FloatOrb size={200} color={moodObj ? moodObj.color : RED} base={0.9} drift={14} duration={4200} style={{ top: -70, right: -60 }} />
          <FloatOrb size={150} color="#a855f7" base={0.55} drift={12} duration={5200} delay={300} style={{ bottom: -60, left: -30 }} />
          <FloatOrb size={110} color="#22d3ee" base={0.45} drift={10} duration={6100} delay={700} style={{ top: 10, left: 110 }} />
          <PulseText style={{ color: RED, fontWeight: "900", letterSpacing: 2, fontSize: 12 }}>SERI MUSIC</PulseText>
          <Text style={{ color: textCol, fontSize: 26, fontWeight: "900", marginTop: 6 }}>Musiqa — sizning kayfiyatingiz</Text>
          <Text style={{ color: MUTED, marginTop: 6 }}>Yangi qo'shiqlarni tinglang va sevimlilaringizni saqlang</Text>
        </GlassCard>
      </FadeIn>

      <FadeIn delay={200}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ paddingHorizontal: 14, marginVertical: 8 }}>
          {GENRES.map((g) => (
            <GlassChip key={g} label={g} active={genre === g} onPress={() => setGenre(g)} darkMode={darkMode} textCol={textCol} />
          ))}
        </ScrollView>
      </FadeIn>

      <FadeIn delay={230}>
        <Text style={{ color: textCol, fontSize: 19, fontWeight: "900", marginHorizontal: 14, marginTop: 8, marginBottom: 4 }}>🎭 Kayfiyat radiosi</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ paddingHorizontal: 14, marginVertical: 6 }}>
          {MOODS.map((m) => (
            <PressScale key={m.k} onPress={() => startRadio(m)} scaleTo={0.92}>
              <View style={{ marginRight: 10, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 18, borderWidth: 1.4, borderColor: m.color + (mood === m.k ? "ff" : "66"), backgroundColor: m.color + (mood === m.k ? "44" : "18") }}>
                <Text style={{ color: textCol, fontWeight: "800" }}>{m.label}</Text>
              </View>
            </PressScale>
          ))}
        </ScrollView>
      </FadeIn>

      {dayTrack ? (
        <FadeIn delay={260}>
          <PressScale onPress={() => play(dayTrack, tracks)}>
            <GlassCard darkMode={darkMode} style={{ marginHorizontal: 14, marginTop: 6, padding: 14, flexDirection: "row", alignItems: "center" }}>
              <FloatOrb size={130} color="#ffc233" base={0.5} drift={10} duration={4800} style={{ top: -40, right: -30 }} />
              <Cover track={dayTrack} size={84} radius={18} />
              <View style={{ flex: 1, marginHorizontal: 14 }}>
                <Text style={{ color: "#ffc233", fontWeight: "900", fontSize: 11, letterSpacing: 1.5 }}>⭐ KUN QO'SHIG'I</Text>
                <Text style={{ color: textCol, fontSize: 18, fontWeight: "900", marginTop: 4 }} numberOfLines={1}>{dayTrack.title}</Text>
                <Text style={{ color: MUTED, marginTop: 2 }} numberOfLines={1} onPress={() => openArtist(dayTrack.artist)}>{dayTrack.artist}</Text>
              </View>
              <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: RED, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ color: "#fff", fontSize: 18 }}>▶</Text>
              </View>
            </GlassCard>
          </PressScale>
        </FadeIn>
      ) : null}

      <Warn error={error} available={p?.available} />
      {loading ? <ActivityIndicator color={RED} style={{ marginTop: 30 }} /> : null}
      {!loading && !error && list.length === 0 ? <Empty text="Hozircha qo'shiq yo'q. Admin panelidan qo'shiq qo'shing." /> : null}

      {list.length > 0 ? (
        <>
          <Text style={{ color: textCol, fontSize: 19, fontWeight: "900", marginHorizontal: 14, marginTop: 8, marginBottom: 10 }}>Yangi qo'shiqlar</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14 }}>
            {list.slice(0, 12).map((t, i) => (
              <TrackCard key={t.id} t={t} index={i} darkMode={darkMode} active={p?.track?.id === t.id} onPress={() => play(t, list)} />
            ))}
          </ScrollView>

          <Text style={{ color: textCol, fontSize: 19, fontWeight: "900", marginHorizontal: 14, marginTop: 22, marginBottom: 10 }}>🔥 Haftalik top 10</Text>
          {popular.map((t, i) => (
            <TrackRow
              key={t.id}
              t={t}
              index={i}
              rank={i + 1}
              right={weekPlays.get(t.id) ? <Text style={{ color: MUTED, fontSize: 11, marginRight: 10 }}>▶ {weekPlays.get(t.id)}</Text> : null}
              darkMode={darkMode}
              active={p?.track?.id === t.id}
              liked={ids.includes(t.id)}
              onLike={() => toggle(t.id)}
              onMore={() => p?.openMenu(t)}
              onPress={() => play(t, popular)}
            />
          ))}

          {artists.length > 0 ? (
            <>
              <Text style={{ color: textCol, fontSize: 19, fontWeight: "900", marginHorizontal: 14, marginTop: 22, marginBottom: 10 }}>Ijrochilar</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14 }}>
                {artists.map((a) => (
                  <PressScale key={a.name} onPress={() => openArtist(a.name)}>
                    <View style={{ width: 88, alignItems: "center", marginRight: 10 }}>
                      {photos[artistKey(a.name)] ? (
                        <Image source={{ uri: photos[artistKey(a.name)] }} style={{ width: 72, height: 72, borderRadius: 36 }} />
                      ) : (
                        <Cover track={a.t} size={72} radius={36} />
                      )}
                      <Text style={{ color: textCol, fontWeight: "700", fontSize: 12, marginTop: 6 }} numberOfLines={1}>{a.name}</Text>
                      <Text style={{ color: MUTED, fontSize: 11 }}>{a.n} ta qo'shiq</Text>
                    </View>
                  </PressScale>
                ))}
              </ScrollView>
            </>
          ) : null}
        </>
      ) : null}
    </ScrollView>
  );
}

// ---------- QIDIRUV ----------
export function MusicSearch({ user, darkMode = true }) {
  const p = usePlayer();
  const { tracks, loading, error } = useTracks();
  const { ids, toggle } = useLikes(user?.id);
  const [q, setQ] = useState("");
  const [mode, setMode] = useState("songs");
  const textCol = darkMode ? "#fff" : "#111318";

  const found = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return tracks;
    return tracks.filter((t) =>
      [t.title, t.artist, t.album, ...(t.genres || [])].some((x) => (x || "").toLowerCase().includes(s))
    );
  }, [tracks, q]);

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 190 }} keyboardShouldPersistTaps="handled">
      <FadeIn delay={40}>
        <Text style={{ color: textCol, fontSize: 24, fontWeight: "900", marginHorizontal: 14, marginTop: 10 }}>Qidiruv</Text>
        <View style={{ flexDirection: "row", gap: 10, marginHorizontal: 14, marginTop: 12 }}>
          {[["songs", "Qo'shiqlar"], ["people", "Odamlar"]].map(([k, l]) => (
            <GlassChip key={k} label={l} active={mode === k} onPress={() => setMode(k)} darkMode={darkMode} textCol={textCol} />
          ))}
        </View>
        {mode === "songs" ? (
          <GlassInput value={q} onChangeText={setQ} placeholder="Qo'shiq, ijrochi yoki janr..." darkMode={darkMode} textCol={textCol} mutedCol={MUTED} />
        ) : null}
      </FadeIn>
      {mode === "people" ? <View style={{ marginTop: 12 }}><PeopleSearch /></View> : null}
      {mode === "songs" ? <Warn error={error} /> : null}
      {mode === "songs" && loading ? <ActivityIndicator color={RED} style={{ marginTop: 30 }} /> : null}
      {mode === "songs" && !loading && !error && found.length === 0 ? <Empty text="Hech narsa topilmadi" /> : null}
      <View style={{ marginTop: 10 }}>
        {(mode === "songs" ? found : []).map((t, i) => (
          <TrackRow
            key={t.id}
            t={t}
            index={i}
            darkMode={darkMode}
            active={p?.track?.id === t.id}
            liked={ids.includes(t.id)}
            onLike={() => toggle(t.id)}
              onMore={() => p?.openMenu(t)}
            onPress={() => p?.playTrack(t, found)}
          />
        ))}
      </View>
    </ScrollView>
  );
}

// ---------- SEVIMLILAR ----------
export function MusicFavorites({ user, darkMode = true }) {
  const p = usePlayer();
  const { tracks, loading, error } = useTracks();
  const { ids, toggle } = useLikes(user?.id);
  const textCol = darkMode ? "#fff" : "#111318";
  const favs = useMemo(() => tracks.filter((t) => ids.includes(t.id)), [tracks, ids]);
  const [seg, setSeg] = useState("likes");

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 190 }}>
      <FadeIn delay={40}>
        <Text style={{ color: textCol, fontSize: 24, fontWeight: "900", marginHorizontal: 14, marginTop: 10, marginBottom: 12 }}>
          Sevimlilar
        </Text>
        <View style={{ flexDirection: "row", gap: 10, marginHorizontal: 14, marginBottom: 14 }}>
          {[["likes", `Yoqtirganlar (${favs.length})`], ["pl", "Playlistlar"]].map(([k, l]) => (
            <GlassChip key={k} label={l} active={seg === k} onPress={() => setSeg(k)} darkMode={darkMode} textCol={textCol} />
          ))}
        </View>
      </FadeIn>
      {seg === "pl" ? <PlaylistsView darkMode={darkMode} /> : null}
      {seg === "pl" ? null : <Warn error={error} />}
      {seg === "likes" && loading ? <ActivityIndicator color={RED} style={{ marginTop: 30 }} /> : null}
      {seg === "likes" && !loading && !error && favs.length === 0 ? <Empty text="Hali sevimli qo'shiq yo'q. Qo'shiqdagi yurakchani bosing." /> : null}
      {(seg === "likes" ? favs : []).map((t, i) => (
        <TrackRow
          key={t.id}
          t={t}
          index={i}
          darkMode={darkMode}
          active={p?.track?.id === t.id}
          liked
          onLike={() => toggle(t.id)}
              onMore={() => p?.openMenu(t)}
          onPress={() => p?.playTrack(t, favs)}
        />
      ))}
    </ScrollView>
  );
}
