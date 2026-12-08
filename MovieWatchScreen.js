import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useVideoPlayer, VideoView } from "expo-video";
import { supabase } from "./src/supabase";

export default function MovieWatchScreen({
  movie,
  user,
  profile,
  lang = "uz",
  darkMode = true,
  onBack,
}) {
  const [likes, setLikes] = useState(0);
  const [dislikes, setDislikes] = useState(0);
  const [myReaction, setMyReaction] = useState(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [favLoading, setFavLoading] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [episodes, setEpisodes] = useState([]);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [activeEpisode, setActiveEpisode] = useState(null);

  const resumeAppliedRef = useRef(false);
  const savedProgressRef = useRef(0);
  const lastSavedSecRef = useRef(0);

  const isRu = lang === "ru";
  const t = {
    back: isRu ? "Назад" : "Orqaga",
    noVideo: isRu ? "Видео ещё не добавлено." : "Video havolasi hali qo'shilmagan.",
    noDesc: isRu ? "Описание отсутствует." : "Tavsif mavjud emas.",
    commentsTitle: isRu ? "Комментарии" : "Izohlar",
    placeholder: isRu ? "Напишите комментарий..." : "Izoh yozing...",
    emptyComments: isRu ? "Пока нет комментариев." : "Hozircha izohlar yo'q.",
    deleteTitle: isRu ? "Удалить комментарий?" : "Izoh o'chirilsinmi?",
    yes: isRu ? "Удалить" : "O'chirish",
    no: isRu ? "Отмена" : "Yo'q",
    seasonsTitle: isRu ? "Сезоны и серии" : "Fasllar va qismlar",
    seasonLabel: isRu ? "сезон" : "-fasl",
    episodeLabel: isRu ? "серия" : "-qism",
    noEpisodes: isRu
      ? "Серии пока не добавлены."
      : "Bu serialga hali qismlar qo'shilmagan.",
    playingNow: isRu ? "Сейчас играет:" : "Hozir ijro etilmoqda:",
  };

  const currentVideoUrl = activeEpisode?.video_url || movie?.video_url || null;

  const player = useVideoPlayer(currentVideoUrl, (p) => {
    p.loop = false;
  });

  const loadEpisodes = useCallback(async () => {
    if (!movie?.is_series || !movie?.id) {
      setEpisodes([]);
      setActiveEpisode(null);
      return;
    }

    setLoadingEpisodes(true);
    const { data, error } = await supabase
      .from("episodes")
      .select("*")
      .eq("movie_id", movie.id)
      .order("season_number", { ascending: true })
      .order("episode_number", { ascending: true });
    setLoadingEpisodes(false);

    if (!error && data && data.length > 0) {
      setEpisodes(data);
      const firstEp = data[0];
      setSelectedSeason(firstEp.season_number || 1);
      setActiveEpisode(firstEp);
    } else {
      setEpisodes([]);
      setActiveEpisode(null);
    }
  }, [movie?.id, movie?.is_series]);

  const seasons = useMemo(() => {
    const nums = Array.from(
      new Set(episodes.map((ep) => Number(ep.season_number || 1)))
    );
    return nums.sort((a, b) => a - b);
  }, [episodes]);

  const seasonEpisodes = useMemo(() => {
    return episodes.filter(
      (ep) => Number(ep.season_number || 1) === Number(selectedSeason)
    );
  }, [episodes, selectedSeason]);

  const loadWatchProgress = useCallback(async () => {
    if (!user?.id || !movie?.id || movie?.is_series) return;
    const { data, error } = await supabase
      .from("watch_progress")
      .select("progress_seconds, duration_seconds")
      .eq("user_id", user.id)
      .eq("movie_id", movie.id)
      .maybeSingle();

    if (!error && data?.progress_seconds > 0) {
      const dur = Number(data.duration_seconds || 0);
      const sec = Number(data.progress_seconds || 0);
      if (dur > 0 && sec >= dur * 0.95) {
        savedProgressRef.current = 0;
      } else {
        savedProgressRef.current = sec;
      }
    } else {
      savedProgressRef.current = 0;
    }
    resumeAppliedRef.current = false;
  }, [movie?.id, movie?.is_series, user?.id]);

  const saveWatchProgress = useCallback(
    async (force = false) => {
      if (!user?.id || !movie?.id || !player) return;

      const currentSec = Math.floor(Number(player.currentTime || 0));
      const durationSec = Math.floor(Number(player.duration || 0));

      if (currentSec <= 0) return;
      if (!force && Math.abs(currentSec - lastSavedSecRef.current) < 10) {
        return;
      }

      lastSavedSecRef.current = currentSec;

      await supabase.from("watch_progress").upsert(
        {
          user_id: user.id,
          movie_id: movie.id,
          progress_seconds: currentSec,
          duration_seconds: durationSec > 0 ? durationSec : 0,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,movie_id" }
      );
    },
    [movie?.id, player, user?.id]
  );

  useEffect(() => {
    if (!player || resumeAppliedRef.current || movie?.is_series) return;

    const interval = setInterval(() => {
      if (resumeAppliedRef.current) {
        clearInterval(interval);
        return;
      }
      const targetSec = savedProgressRef.current;
      if (targetSec > 2 && Number(player.duration || 0) > 0) {
        try {
          player.currentTime = targetSec;
          resumeAppliedRef.current = true;
          clearInterval(interval);
        } catch (_) {}
      }
    }, 500);

    return () => clearInterval(interval);
  }, [player, movie?.id, movie?.is_series]);

  useEffect(() => {
    const timer = setInterval(() => {
      saveWatchProgress(false);
    }, 10000);

    return () => {
      clearInterval(timer);
      saveWatchProgress(true);
    };
  }, [saveWatchProgress]);

  const loadData = useCallback(async () => {
    setLoading(true);
    const promises = [
      supabase.from("movie_reactions").select("*").eq("movie_id", movie.id),
      supabase
        .from("movie_comments")
        .select("*")
        .eq("movie_id", movie.id)
        .order("created_at", { ascending: false }),
    ];

    if (user?.id) {
      promises.push(
        supabase
          .from("favorites")
          .select("movie_id")
          .eq("user_id", user.id)
          .eq("movie_id", movie.id)
          .maybeSingle()
      );
    }

    const [rRes, cRes, fRes] = await Promise.all(promises);
    setLoading(false);

    if (rRes?.data) {
      setLikes(rRes.data.filter((x) => x.reaction === "like").length);
      setDislikes(rRes.data.filter((x) => x.reaction === "dislike").length);
      const mine = rRes.data.find((x) => x.user_id === user?.id);
      setMyReaction(mine ? mine.reaction : null);
    }
    if (cRes?.data) setComments(cRes.data);
    if (user?.id) {
      setIsFavorite(Boolean(fRes?.data));
    } else {
      setIsFavorite(false);
    }
  }, [movie.id, user?.id]);

  useEffect(() => {
    loadData();
    loadEpisodes();
    loadWatchProgress();
  }, [loadData, loadEpisodes, loadWatchProgress]);

  function handleSelectEpisode(ep) {
    lastSavedSecRef.current = 0;
    setActiveEpisode(ep);
  }

  async function toggleFavorite() {
    if (!user?.id || favLoading) return;
    setFavLoading(true);

    if (isFavorite) {
      const { error } = await supabase
        .from("favorites")
        .delete()
        .eq("user_id", user.id)
        .eq("movie_id", movie.id);
      setFavLoading(false);
      if (error) return Alert.alert("Xato", error.message);
      setIsFavorite(false);
    } else {
      const { error } = await supabase.from("favorites").insert({
        user_id: user.id,
        movie_id: movie.id,
      });
      setFavLoading(false);
      if (error) return Alert.alert("Xato", error.message);
      setIsFavorite(true);
    }
  }

  async function toggleReaction(type) {
    if (!user?.id) return;
    if (myReaction === type) {
      const { error } = await supabase
        .from("movie_reactions")
        .delete()
        .eq("movie_id", movie.id)
        .eq("user_id", user.id);
      if (error) return Alert.alert("Xato", error.message);
    } else {
      const { error } = await supabase.from("movie_reactions").upsert(
        { movie_id: movie.id, user_id: user.id, reaction: type },
        { onConflict: "movie_id,user_id" }
      );
      if (error) return Alert.alert("Xato", error.message);
    }
    loadData();
  }

  async function addComment() {
    if (sending) return;
    const text = commentText.trim();
    if (!text) return;

    setSending(true);
    const label =
      profile?.display_name || user?.email?.split("@")[0] || "Foydalanuvchi";
    const { error } = await supabase.from("movie_comments").insert({
      movie_id: movie.id,
      user_id: user.id,
      user_label: label,
      body: text,
    });
    setSending(false);

    if (error) return Alert.alert("Xato", error.message);
    setCommentText("");
    loadData();
  }

  function removeComment(item) {
    Alert.alert(t.deleteTitle, item.body, [
      { text: t.no, style: "cancel" },
      {
        text: t.yes,
        style: "destructive",
        onPress: async () => {
          const { error } = await supabase
            .from("movie_comments")
            .delete()
            .eq("id", item.id);
          if (error) return Alert.alert("Xato", error.message);
          setComments((prev) => prev.filter((c) => c.id !== item.id));
        },
      },
    ]);
  }

  async function handleBackPress() {
    await saveWatchProgress(true);
    if (onBack) onBack();
  }

  const bg = darkMode ? "#080a12" : "#ffffff";
  const cardBg = darkMode ? "#151824" : "#f2f4f8";
  const textCol = darkMode ? "#ffffff" : "#111318";
  const subCol = darkMode ? "#9a9dab" : "#555b6e";
  const borderCol = darkMode ? "#ffffff1a" : "#00000018";

  const glassBg = darkMode
    ? "rgba(255, 255, 255, 0.06)"
    : "rgba(17, 19, 24, 0.04)";
  const glassBorder = darkMode
    ? "rgba(255, 255, 255, 0.16)"
    : "rgba(17, 19, 24, 0.12)";
  const likeGlassBg = "rgba(31, 157, 85, 0.28)";
  const likeGlassBorder = "rgba(68, 224, 134, 0.65)";
  const dislikeGlassBg = "rgba(255, 48, 72, 0.28)";
  const dislikeGlassBorder = "rgba(255, 110, 127, 0.7)";

  return (
    <View style={[s.screen, { backgroundColor: bg }]}>
      <View style={s.topBar}>
        <TouchableOpacity
          onPress={handleBackPress}
          style={[s.backBtn, { backgroundColor: cardBg, borderColor: borderCol }]}
        >
          <Ionicons name="arrow-back" size={18} color={textCol} />
          <Text style={[s.backText, { color: textCol }]}>{t.back}</Text>
        </TouchableOpacity>

        <Text style={[s.movieTitle, { color: textCol }]} numberOfLines={1}>
          {movie.title}
        </Text>

        <TouchableOpacity
          onPress={toggleFavorite}
          disabled={favLoading}
          style={[
            s.favBtn,
            { backgroundColor: cardBg, borderColor: borderCol },
            isFavorite && s.favActive,
          ]}
        >
          <Ionicons
            name={isFavorite ? "heart" : "heart-outline"}
            size={20}
            color={isFavorite ? "#fff" : "#ff3048"}
          />
        </TouchableOpacity>
      </View>

      {currentVideoUrl ? (
        <VideoView
          style={s.video}
          player={player}
          allowsFullscreen
          allowsPictureInPicture
          nativeControls
        />
      ) : (
        <View style={[s.video, s.noVideo, { backgroundColor: cardBg }]}>
          <Text style={{ color: subCol }}>{t.noVideo}</Text>
        </View>
      )}

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 34 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={s.titleRow}>
          <Text style={[s.heading, { color: textCol, flex: 1 }]}>
            {movie.title}
          </Text>
        </View>

        {activeEpisode && (
          <Text style={s.nowPlaying}>
            {t.playingNow} {activeEpisode.season_number}
            {t.seasonLabel}, {activeEpisode.episode_number}
            {t.episodeLabel} — {activeEpisode.title}
          </Text>
        )}

        <Text style={[s.meta, { color: subCol }]}>
          {movie.release_year || "—"} • {(movie.genres || []).join(", ")}
        </Text>
        <Text style={[s.desc, { color: subCol }]}>
          {movie.description || t.noDesc}
        </Text>

        {movie.is_series && (
          <View style={s.seriesSection}>
            <Text style={[s.sectionTitle, { color: textCol, marginTop: 18 }]}>
              {t.seasonsTitle}
            </Text>

            {loadingEpisodes ? (
              <ActivityIndicator color="#ff3048" style={{ marginVertical: 12 }} />
            ) : episodes.length === 0 ? (
              <Text style={[s.empty, { color: subCol }]}>{t.noEpisodes}</Text>
            ) : (
              <>
                {seasons.length > 1 && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={{ marginBottom: 12 }}
                  >
                    {seasons.map((sn) => {
                      const active = Number(selectedSeason) === Number(sn);
                      return (
                        <TouchableOpacity
                          key={sn}
                          onPress={() => setSelectedSeason(sn)}
                          style={[
                            s.seasonChip,
                            { backgroundColor: cardBg, borderColor: borderCol },
                            active && s.seasonChipActive,
                          ]}
                        >
                          <Text
                            style={{
                              color: active ? "#fff" : textCol,
                              fontWeight: "700",
                            }}
                          >
                            {sn}
                            {t.seasonLabel}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                )}

                <View style={s.episodesGrid}>
                  {seasonEpisodes.map((ep) => {
                    const isPlaying = activeEpisode?.id === ep.id;
                    return (
                      <TouchableOpacity
                        key={ep.id}
                        onPress={() => handleSelectEpisode(ep)}
                        style={[
                          s.epBtn,
                          { backgroundColor: cardBg, borderColor: borderCol },
                          isPlaying && s.epBtnActive,
                        ]}
                      >
                        <Ionicons
                          name={isPlaying ? "play-circle" : "play-outline"}
                          size={18}
                          color={isPlaying ? "#fff" : "#ff3048"}
                        />
                        <Text
                          numberOfLines={1}
                          style={[
                            s.epBtnText,
                            { color: isPlaying ? "#fff" : textCol },
                          ]}
                        >
                          {ep.episode_number}
                          {t.episodeLabel} • {ep.title}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}
          </View>
        )}

        <View style={s.reactionRow}>
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => toggleReaction("like")}
            style={[
              s.glassReactionBtn,
              {
                backgroundColor: myReaction === "like" ? likeGlassBg : glassBg,
                borderColor:
                  myReaction === "like" ? likeGlassBorder : glassBorder,
              },
            ]}
          >
            <Ionicons
              name={myReaction === "like" ? "thumbs-up" : "thumbs-up-outline"}
              size={20}
              color={myReaction === "like" ? "#6ef2a5" : textCol}
            />
            <Text
              style={[
                s.reactText,
                { color: myReaction === "like" ? "#ffffff" : textCol },
              ]}
            >
              {likes}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => toggleReaction("dislike")}
            style={[
              s.glassReactionBtn,
              {
                backgroundColor:
                  myReaction === "dislike" ? dislikeGlassBg : glassBg,
                borderColor:
                  myReaction === "dislike" ? dislikeGlassBorder : glassBorder,
              },
            ]}
          >
            <Ionicons
              name={
                myReaction === "dislike"
                  ? "thumbs-down"
                  : "thumbs-down-outline"
              }
              size={20}
              color={myReaction === "dislike" ? "#ff7a8a" : textCol}
            />
            <Text
              style={[
                s.reactText,
                { color: myReaction === "dislike" ? "#ffffff" : textCol },
              ]}
            >
              {dislikes}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[s.sectionTitle, { color: textCol }]}>
          {t.commentsTitle} ({comments.length})
        </Text>

        <View
          style={[
            s.composerBox,
            { backgroundColor: glassBg, borderColor: glassBorder },
          ]}
        >
          <TextInput
            value={commentText}
            onChangeText={setCommentText}
            placeholder={t.placeholder}
            placeholderTextColor={subCol}
            style={[s.glassInput, { color: textCol }]}
          />
          <TouchableOpacity
            onPress={addComment}
            disabled={sending}
            activeOpacity={0.85}
            style={[s.glassSendBtn, sending && { opacity: 0.5 }]}
          >
            <Ionicons name="sparkles" size={16} color="#fff" />
            <Ionicons name="send" size={15} color="#fff" />
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator color="#ff3048" style={{ marginTop: 16 }} />
        ) : comments.length === 0 ? (
          <View
            style={[
              s.emptyBox,
              { backgroundColor: glassBg, borderColor: glassBorder },
            ]}
          >
            <Text style={[s.empty, { color: subCol, marginTop: 0 }]}>
              {t.emptyComments}
            </Text>
          </View>
        ) : (
          comments.map((c) => {
            const canDelete =
              c.user_id === user?.id || profile?.role === "admin";
            const initial = (c.user_label || "F").trim().charAt(0).toUpperCase();
            return (
              <View
                key={c.id}
                style={[
                  s.glassCommentCard,
                  { backgroundColor: glassBg, borderColor: glassBorder },
                ]}
              >
                <View style={s.commentTop}>
                  <View style={s.authorRow}>
                    <View style={s.avatarBadge}>
                      <Text style={s.avatarText}>{initial}</Text>
                    </View>
                    <Text style={[s.commentAuthor, { color: textCol }]}>
                      {c.user_label || "Foydalanuvchi"}
                    </Text>
                  </View>
                  {canDelete && (
                    <TouchableOpacity
                      onPress={() => removeComment(c)}
                      style={s.deleteChip}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={15}
                        color="#ff5c70"
                      />
                    </TouchableOpacity>
                  )}
                </View>
                <Text style={[s.commentBody, { color: textCol }]}>
                  {c.body}
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  backText: { fontWeight: "700", fontSize: 13 },
  movieTitle: { flex: 1, fontSize: 16, fontWeight: "800" },
  favBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  favActive: {
    backgroundColor: "#ff3048",
    borderColor: "#ff3048",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  nowPlaying: {
    color: "#ff3048",
    fontSize: 13,
    fontWeight: "700",
    marginTop: 6,
  },
  video: { width: "100%", height: 220, backgroundColor: "#000" },
  noVideo: { alignItems: "center", justifyContent: "center" },
  heading: { fontSize: 22, fontWeight: "800" },
  meta: { fontSize: 13, marginTop: 4 },
  desc: { fontSize: 14, marginTop: 8, lineHeight: 20 },
  seriesSection: { marginTop: 4 },
  seasonChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    marginRight: 8,
  },
  seasonChipActive: {
    backgroundColor: "#ff3048",
    borderColor: "#ff3048",
  },
  episodesGrid: {
    gap: 8,
  },
  epBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  epBtnActive: {
    backgroundColor: "#ff3048",
    borderColor: "#ff3048",
  },
  epBtnText: {
    flex: 1,
    fontWeight: "700",
    fontSize: 14,
  },
  reactionRow: { flexDirection: "row", gap: 12, marginTop: 18 },
  glassReactionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  reactText: { fontWeight: "800", fontSize: 15 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    marginTop: 22,
    marginBottom: 12,
  },
  composerBox: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    padding: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 14,
  },
  glassInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
  },
  glassSendBtn: {
    flexDirection: "row",
    gap: 4,
    backgroundColor: "rgba(255, 48, 72, 0.88)",
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 145, 158, 0.55)",
  },
  emptyBox: {
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    marginTop: 6,
  },
  empty: { textAlign: "center", marginTop: 16 },
  glassCommentCard: {
    borderRadius: 18,
    borderWidth: 1,
    borderLeftWidth: 3,
    borderLeftColor: "rgba(255, 48, 72, 0.75)",
    padding: 13,
    marginBottom: 10,
  },
  commentTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  avatarBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(255, 48, 72, 0.25)",
    borderWidth: 1,
    borderColor: "rgba(255, 48, 72, 0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#ff5c70",
    fontSize: 12,
    fontWeight: "800",
  },
  commentAuthor: { fontWeight: "700", fontSize: 13 },
  deleteChip: {
    padding: 6,
    borderRadius: 10,
    backgroundColor: "rgba(255, 48, 72, 0.14)",
  },
  commentBody: {
    marginTop: 7,
    fontSize: 14,
    lineHeight: 20,
    opacity: 0.92,
  },
});