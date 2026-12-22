import React, { useMemo, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from "react-native";
import { FadeIn, FloatOrb, GlassCard, GlassChip, GlassInput, PulseText, RED } from "./GlassUI";
import { usePlayer } from "./PlayerContext";
import { GENRES, TrackCard, TrackRow, useLikes, useTracks } from "./MusicParts";
import PlaylistsView from "./PlaylistsView";
import PeopleSearch from "./PeopleSearch";

const MUTED = "#a4a8b6";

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
  const textCol = darkMode ? "#fff" : "#111318";

  const list = useMemo(
    () => (genre === "Barchasi" ? tracks : tracks.filter((t) => (t.genres || []).some((g) => g.toLowerCase() === genre.toLowerCase()))),
    [tracks, genre]
  );
  const popular = useMemo(() => [...list].sort((a, b) => b.play_count - a.play_count).slice(0, 10), [list]);
  const play = (t, l) => p?.playTrack(t, l);

  return (
    <ScrollView
      contentContainerStyle={{ paddingBottom: 190 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={reload} tintColor={RED} />}
    >
      <FadeIn delay={60}>
        <GlassCard darkMode={darkMode} shimmer style={{ margin: 14, padding: 22, minHeight: 170, justifyContent: "center" }}>
          <FloatOrb size={200} color={RED} base={0.9} drift={14} duration={4200} style={{ top: -70, right: -60 }} />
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

          <Text style={{ color: textCol, fontSize: 19, fontWeight: "900", marginHorizontal: 14, marginTop: 22, marginBottom: 10 }}>Mashhur</Text>
          {popular.map((t, i) => (
            <TrackRow
              key={t.id}
              t={t}
              index={i}
              rank={i + 1}
              darkMode={darkMode}
              active={p?.track?.id === t.id}
              liked={ids.includes(t.id)}
              onLike={() => toggle(t.id)}
              onMore={() => p?.openMenu(t)}
              onPress={() => play(t, popular)}
            />
          ))}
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
