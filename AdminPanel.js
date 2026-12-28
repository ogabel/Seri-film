import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "./src/supabase";
import * as ImagePicker from "expo-image-picker";

import TrackAdmin from "./TrackAdmin";
import ChatAdmin from "./ChatAdmin";
import StatsAdmin from "./StatsAdmin";
import GuardAdmin from "./GuardAdmin";
import AnnounceAdmin from "./AnnounceAdmin";

const CODE_TTL_SECONDS = 300; // 5 daqiqa

const EMPTY = {
  title: "",
  description: "",
  poster_url: "",
  video_url: "",
  release_year: "",
  genres: "Drama",
  is_series: false,
}; 

const EMPTY_EPISODE = {
  season_number: "1",
  episode_number: "1",
  title: "",
  video_url: "",
};

const FIELDS = [
  ["title", "Kino / Serial nomi"],
  ["description", "Tavsif"],
  ["poster_url", "Poster URL"],
  ["video_url", "Treyler / 1-video URL (ixtiyoriy)"],
  ["release_year", "Yili"],
  ["genres", "Janr (vergul bilan)"],
];

function Button({ title, onPress, red, disabled }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      style={[s.btn, red && s.red, disabled && s.disabled]}
    >
      <Text style={s.btnText}>{title}</Text>
    </TouchableOpacity>
  );
}

function formatTimer(sec) {
  const m = Math.floor(sec / 60);
  const r = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export default function AdminPanel({ onRefresh }) {
  const [page, setPage] = useState("tracks");
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [movies, setMovies] = useState([]);
  const [users, setUsers] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingEpisodeVideo, setUploadingEpisodeVideo] = useState(false);
  const [busyUserId, setBusyUserId] = useState(null);

  // 5 daqiqalik Premium kod holatlari
  const [generatingCode, setGeneratingCode] = useState(false);
  const [activeCode, setActiveCode] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);

  // Seriallar qismlari (episodes) holatlari
  const [selectedSeries, setSelectedSeries] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [epForm, setEpForm] = useState(EMPTY_EPISODE);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);
  const [savingEpisode, setSavingEpisode] = useState(false);

  const scroll = useRef(null);
  const selectedSeriesIdRef = useRef(null);
  const prevPremiumIdsRef = useRef(new Set());

  useEffect(() => {
    selectedSeriesIdRef.current = selectedSeries?.id || null;
  }, [selectedSeries]);

  const activeUsers = users.filter((u) => !u.blocked);
  const blockedUsers = users.filter((u) => Boolean(u.blocked));

  const loadEpisodes = useCallback(async (seriesId) => {
    if (!seriesId) {
      setEpisodes([]);
      return;
    }
    setLoadingEpisodes(true);
    try {
      const { data, error } = await supabase
        .from("episodes")
        .select("*")
        .eq("movie_id", seriesId)
        .order("season_number", { ascending: true })
        .order("episode_number", { ascending: true });
      if (error) {
        Alert.alert("Xato", error.message);
        return;
      }
      setEpisodes(data || []);
    } catch (e) {
      Alert.alert("Xato", e.message);
    } finally {
      setLoadingEpisodes(false);
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [m, u, c] = await Promise.all([
        supabase.from("movies").select("*").order("created_at", { ascending: false }),
        supabase.from("profiles").select("*"),
        supabase.from("complaints").select("*").order("created_at", { ascending: false }),
      ]);

      if (m.error || u.error || c.error) {
        Alert.alert("Xato", (m.error || u.error || c.error).message);
      }

      const list = m.data || [];
      const userList = u.data || [];
      setMovies(list);
      setUsers(userList);
      setComplaints(c.data || []);

      // Agar biror foydalanuvchi kod orqali Premium olgan bo'lsa, kod ekrandan yo'qolsin
      const currentPremiumIds = new Set(
        userList.filter((item) => Boolean(item.is_premium)).map((item) => item.id)
      );
      const newlyActivated = Array.from(currentPremiumIds).some(
        (id) => !prevPremiumIdsRef.current.has(id)
      );
      prevPremiumIdsRef.current = currentPremiumIds;

      if (newlyActivated && activeCode) {
        setActiveCode("");
        setSecondsLeft(0);
      }

      const activeId = selectedSeriesIdRef.current;
      if (activeId) {
        const fresh = list.find((item) => item.id === activeId);
        if (fresh) {
          setSelectedSeries(fresh);
          loadEpisodes(fresh.id);
        } else {
          setSelectedSeries(null);
          setEpisodes([]);
        }
      }
    } catch (e) {
      Alert.alert("Xato", e.message);
    } finally {
      setLoading(false);
    }
  }, [activeCode, loadEpisodes]);

  useEffect(() => {
    load();
  }, [load]);

  const generatePremiumCode = useCallback(
    async ({ replaceExisting = null, silent = false } = {}) => {
      if (generatingCode) return;
      setGeneratingCode(true);
      try {
        if (replaceExisting) {
          await supabase
            .from("premium_codes")
            .delete()
            .eq("code", replaceExisting)
            .eq("is_used", false);
        }

        const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
        const newCode = `SERI-${rand}`;
        const expiresAt = new Date(Date.now() + CODE_TTL_SECONDS * 1000).toISOString();

        const { error } = await supabase.from("premium_codes").insert({
          code: newCode,
          expires_at: expiresAt,
        });

        if (error) {
          if (!silent) Alert.alert("Xato", error.message);
          return;
        }

        setActiveCode(newCode);
        setSecondsLeft(CODE_TTL_SECONDS);
        if (!silent) {
          Alert.alert("Yangi kod yaratildi", `Kod: ${newCode}\n5 daqiqa amal qiladi.`);
        }
      } catch (e) {
        if (!silent) Alert.alert("Xato", e.message);
      } finally {
        setGeneratingCode(false);
      }
    },
    [generatingCode]
  );

  // 5 daqiqalik taymer: tugasa kod o'chadi va yangi kod yaratiladi
  useEffect(() => {
    if (!activeCode || secondsLeft <= 0) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          const expiredCode = activeCode;
          setActiveCode("");
          generatePremiumCode({ replaceExisting: expiredCode, silent: true });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeCode, generatePremiumCode, secondsLeft]);

  function handleCopyCode() {
    if (!activeCode) return;
    // Ulashish oynasi ochiladi: undan "Copy" (Nusxalash) ni tanlang.
    Share.share({ message: activeCode }).catch(() => {});
  }

  function reset() {
    setForm(EMPTY);
    setEditId(null);
  }

  async function uploadFileToVideosBucket(asset, prefix = "movie") {
    const response = await fetch(asset.uri);
    const blob = await response.blob();
    const ext = (asset.uri.split(".").pop() || "mp4").split("?")[0];
    const filePath = `${prefix}_${Date.now()}.${ext}`;

    const { error: upErr } = await supabase.storage
      .from("videos")
      .upload(filePath, blob, {
        contentType: asset.mimeType || "video/mp4",
        upsert: false,
      });
    if (upErr) throw upErr;

    const { data } = supabase.storage.from("videos").getPublicUrl(filePath);
    return data.publicUrl;
  }

  async function pickAndUploadVideo() {
    if (uploadingVideo) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      return Alert.alert("Ruxsat kerak", "Galereyaga kirishga ruxsat bering.");
    }

    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["videos"],
      quality: 1,
    });
    if (res.canceled || !res.assets?.[0]?.uri) return;

    setUploadingVideo(true);
    try {
      const publicUrl = await uploadFileToVideosBucket(res.assets[0], "movie");
      setForm((f) => ({ ...f, video_url: publicUrl }));
      Alert.alert("Tayyor", "Video yuklandi, havola joylandi.");
    } catch (e) {
      Alert.alert("Video yuklanmadi", e.message);
    } finally {
      setUploadingVideo(false);
    }
  }

  async function pickAndUploadEpisodeVideo() {
    if (uploadingEpisodeVideo) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      return Alert.alert("Ruxsat kerak", "Galereyaga kirishga ruxsat bering.");
    }

    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["videos"],
      quality: 1,
    });
    if (res.canceled || !res.assets?.[0]?.uri) return;

    setUploadingEpisodeVideo(true);
    try {
      const publicUrl = await uploadFileToVideosBucket(res.assets[0], "episode");
      setEpForm((f) => ({ ...f, video_url: publicUrl }));
      Alert.alert("Tayyor", "Qism videosi yuklandi.");
    } catch (e) {
      Alert.alert("Video yuklanmadi", e.message);
    } finally {
      setUploadingEpisodeVideo(false);
    }
  }

  async function save() {
    if (saving) return;

    const title = form.title.trim();
    if (!title) {
      return Alert.alert("Xato", "Kino yoki serial nomini kiriting.");
    }

    let releaseYear = null;
    if (form.release_year.trim()) {
      const parsed = Number(form.release_year.trim());
      if (!Number.isInteger(parsed) || parsed < 1888 || parsed > 2100) {
        return Alert.alert("Xato", "Yilni to'g'ri kiriting (masalan, 2024).");
      }
      releaseYear = parsed;
    }

    setSaving(true);
    try {
      const row = {
        title,
        description: form.description.trim() || null,
        poster_url: form.poster_url.trim() || null,
        video_url: form.video_url.trim() || null,
        release_year: releaseYear,
        is_series: Boolean(form.is_series),
        genres: form.genres
          .split(",")
          .map((g) => g.trim())
          .filter(Boolean),
      };

      const { data: savedData, error } = editId
        ? await supabase.from("movies").update(row).eq("id", editId).select().single()
        : await supabase.from("movies").insert({ ...row, published: true }).select().single();

      if (error) {
        return Alert.alert("Saqlanmadi", error.message);
      }

      Alert.alert(
        "Tayyor",
        editId
          ? "O'zgarish saqlandi."
          : form.is_series
          ? "Serial qo'shildi. Endi qismlarini qo'shishingiz mumkin."
          : "Kino qo'shildi."
      );

      if (form.is_series && savedData) {
        setSelectedSeries(savedData);
        loadEpisodes(savedData.id);
      }

      reset();
      load();
      onRefresh?.();
    } catch (e) {
      Alert.alert("Xato", e.message);
    } finally {
      setSaving(false);
    }
  }

  async function addEpisode() {
    if (!selectedSeries?.id || savingEpisode) return;

    const seasonNum = Number(epForm.season_number.trim() || "1");
    const episodeNum = Number(epForm.episode_number.trim() || "1");
    const epTitle = epForm.title.trim() || `${episodeNum}-qism`;
    const epVideo = epForm.video_url.trim();

    if (!Number.isInteger(seasonNum) || seasonNum < 1) {
      return Alert.alert("Xato", "Fasl raqamini to'g'ri kiriting (masalan, 1).");
    }
    if (!Number.isInteger(episodeNum) || episodeNum < 1) {
      return Alert.alert("Xato", "Qism raqamini to'g'ri kiriting (masalan, 1).");
    }
    if (!epVideo) {
      return Alert.alert("Xato", "Qism video havolasini kiriting yoki video yuklang.");
    }

    setSavingEpisode(true);
    try {
      const { error } = await supabase.from("episodes").insert({
        movie_id: selectedSeries.id,
        season_number: seasonNum,
        episode_number: episodeNum,
        title: epTitle,
        video_url: epVideo,
      });

      if (error) {
        return Alert.alert("Xato", error.message);
      }

      setEpForm({
        season_number: String(seasonNum),
        episode_number: String(episodeNum + 1),
        title: `${episodeNum + 1}-qism`,
        video_url: "",
      });
      loadEpisodes(selectedSeries.id);
      Alert.alert("Tayyor", "Yangi qism qo'shildi.");
    } catch (e) {
      Alert.alert("Xato", e.message);
    } finally {
      setSavingEpisode(false);
    }
  }

  function deleteEpisode(ep) {
    Alert.alert(
      "Qism o'chirilsinmi?",
      `${ep.season_number}-fasl, ${ep.episode_number}-qism (${ep.title})`,
      [
        { text: "Yo'q", style: "cancel" },
        {
          text: "O'chirish",
          style: "destructive",
          onPress: async () => {
            const { error } = await supabase.from("episodes").delete().eq("id", ep.id);
            if (error) return Alert.alert("Xato", error.message);
            setEpisodes((prev) => prev.filter((item) => item.id !== ep.id));
          },
        },
      ]
    );
  }

  function edit(m) {
    setEditId(m.id);
    setForm({
      title: m.title || "",
      description: m.description || "",
      poster_url: m.poster_url || "",
      video_url: m.video_url || "",
      release_year: m.release_year ? String(m.release_year) : "",
      genres: Array.isArray(m.genres) ? m.genres.join(", ") : "",
      is_series: Boolean(m.is_series),
    });
    if (m.is_series) {
      setSelectedSeries(m);
      loadEpisodes(m.id);
    }
    scroll.current?.scrollTo({ y: 0, animated: true });
  }

  function remove(m) {
    Alert.alert("O'chirilsinmi?", m.title, [
      { text: "Yo'q", style: "cancel" },
      {
        text: "O'chirish",
        style: "destructive",
        onPress: async () => {
          const { error } = await supabase.from("movies").delete().eq("id", m.id);
          if (error) {
            return Alert.alert("Xato", error.message);
          }
          if (editId === m.id) reset();
          if (selectedSeries?.id === m.id) {
            setSelectedSeries(null);
            setEpisodes([]);
          }
          load();
          onRefresh?.();
        },
      },
    ]);
  }

  async function toggleBlock(user, nextBlocked) {
    if (busyUserId) return;
    setBusyUserId(user.id);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ blocked: nextBlocked })
        .eq("id", user.id);

      if (error) {
        return Alert.alert("Xato", error.message);
      }

      setUsers((prev) =>
        prev.map((item) =>
          item.id === user.id ? { ...item, blocked: nextBlocked } : item
        )
      );
      Alert.alert(
        "Tayyor",
        nextBlocked ? "Foydalanuvchi bloklandi." : "Foydalanuvchi blokdan chiqarildi."
      );
    } catch (e) {
      Alert.alert("Xato", e.message);
    } finally {
      setBusyUserId(null);
    }
  }

  function confirmToggleBlock(user, nextBlocked) {
    const label = user.display_name || user.email || String(user.id).slice(0, 8);
    Alert.alert(
      nextBlocked ? "Bloklansinmi?" : "Blokdan chiqarilsinmi?",
      label,
      [
        { text: "Yo'q", style: "cancel" },
        {
          text: nextBlocked ? "Bloklash" : "Chiqarish",
          style: nextBlocked ? "destructive" : "default",
          onPress: () => toggleBlock(user, nextBlocked),
        },
      ]
    );
  }

  async function togglePremium(user, nextPremium) {
    if (busyUserId) return;
    setBusyUserId(user.id);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ is_premium: nextPremium })
        .eq("id", user.id);

      if (error) {
        return Alert.alert("Xato", error.message);
      }

      setUsers((prev) =>
        prev.map((item) =>
          item.id === user.id ? { ...item, is_premium: nextPremium } : item
        )
      );
      if (nextPremium && activeCode) {
        setActiveCode("");
        setSecondsLeft(0);
      }
      Alert.alert(
        "Tayyor",
        nextPremium
          ? "Foydalanuvchiga Premium berildi."
          : "Foydalanuvchidan Premium olib tashlandi."
      );
    } catch (e) {
      Alert.alert("Xato", e.message);
    } finally {
      setBusyUserId(null);
    }
  }

  function deleteComplaint(item) {
    Alert.alert("Shikoyat o'chirilsinmi?", item.message, [
      { text: "Yo'q", style: "cancel" },
      {
        text: "O'chirish",
        style: "destructive",
        onPress: async () => {
          const { error } = await supabase.from("complaints").delete().eq("id", item.id);
          if (error) return Alert.alert("Xato", error.message);
          setComplaints((prev) => prev.filter((c) => c.id !== item.id));
        },
      },
    ]);
  }

  function renderUserCard(u, isBlockedList) {
    const isBusy = busyUserId === u.id;
    const isUserPremium = Boolean(u.is_premium);
    return (
      <View key={u.id} style={s.card}>
        <Text style={s.name}>
          {u.display_name || u.email || String(u.id).slice(0, 8)}
        </Text>
        {u.email ? <Text style={s.sub}>{u.email}</Text> : null}
        <Text style={s.sub}>Rol: {u.role || "user"}</Text>
        <Text
          style={[
            s.sub,
            {
              color: isUserPremium ? "#ffd166" : "#9a9dab",
              fontWeight: "700",
            },
          ]}
        >
          Profil: {isUserPremium ? "Premium" : "Oddiy user"}
        </Text>

        <View style={s.row}>
          {isBlockedList ? (
            <Button
              title={isBusy ? "Bajarilmoqda..." : "Blokdan chiqarish"}
              disabled={isBusy}
              onPress={() => confirmToggleBlock(u, false)}
            />
          ) : (
            <Button
              red
              title={isBusy ? "Bajarilmoqda..." : "Bloklash"}
              disabled={isBusy}
              onPress={() => confirmToggleBlock(u, true)}
            />
          )}

          {isUserPremium ? (
            <Button
              title={isBusy ? "Bajarilmoqda..." : "Premiumni olib tashlash"}
              disabled={isBusy}
              onPress={() => togglePremium(u, false)}
            />
          ) : (
            <Button
              title={isBusy ? "Bajarilmoqda..." : "Premium berish"}
              disabled={isBusy}
              onPress={() => togglePremium(u, true)}
            />
          )}
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      ref={scroll}
      style={{ flex: 1 }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={s.title}>Admin panel</Text>
      <View style={s.row}>
         <Button
          title="Qo'shiqlar"
          red={page === "tracks"}
          onPress={() => setPage("tracks")}
        />
        <Button
          title="Qo'riqchi va rollar"
          red={page === "guard"}
          onPress={() => setPage("guard")}
        />
        <Button
          title="Statistika"
          red={page === "stats"}
          onPress={() => setPage("stats")}
        />
        <Button
          title="E'lon yuborish"
          red={page === "announce"}
          onPress={() => setPage("announce")}
        />
        <Button
          title="Chat shikoyatlari"
          red={page === "chat"}
          onPress={() => setPage("chat")}
        />
      
        <Button
          title={`Foydalanuvchilar (${activeUsers.length})`}
          red={page === "users"}
          onPress={() => setPage("users")}
        />
        <Button
          title={`Bloklanganlar (${blockedUsers.length})`}
          red={page === "blocked"}
          onPress={() => setPage("blocked")}
        />
        <Button
          title={`Shikoyatlar (${complaints.length})`}
          red={page === "complaints"}
          onPress={() => setPage("complaints")}
        />
      </View>

      {loading ? (
        <ActivityIndicator color="#fff" style={{ marginTop: 24 }} />
      ) : page === "tracks" ? (
        <TrackAdmin />
      ) : page === "chat" ? (
        <ChatAdmin />
      ) : page === "stats" ? (
        <StatsAdmin />
      ) : page === "guard" ? (
        <GuardAdmin />
      ) : page === "announce" ? (
        <AnnounceAdmin />
      ) : page === "movies" ? (
        <>
          <View style={s.row}>
            <Button
              title="Oddiy kino"
              red={!form.is_series}
              onPress={() => setForm((f) => ({ ...f, is_series: false }))}
            />
            <Button
              title="Serial"
              red={form.is_series}
              onPress={() => setForm((f) => ({ ...f, is_series: true }))}
            />
          </View>

          {FIELDS.map(([key, label]) => (
            <TextInput
              key={key}
              style={s.input}
              placeholder={label}
              placeholderTextColor="#888"
              keyboardType={key === "release_year" ? "number-pad" : "default"}
              multiline={key === "description"}
              value={form[key]}
              onChangeText={(v) => setForm((f) => ({ ...f, [key]: v }))}
            />
          ))}

          <Button
            title={uploadingVideo ? "Video yuklanmoqda..." : "Telefondan video tanlash"}
            disabled={uploadingVideo || saving}
            onPress={pickAndUploadVideo}
          />

          <Button
            title={
              saving
                ? "Saqlanmoqda..."
                : editId
                ? "O'zgarishni saqlash"
                : form.is_series
                ? "Serialni joylash"
                : "Kinoni joylash"
            }
            disabled={saving || uploadingVideo}
            onPress={save}
          />

          {editId && <Button title="Bekor qilish" disabled={saving} onPress={reset} />}

          {selectedSeries && (
            <View style={s.seriesBox}>
              <View style={s.seriesHeader}>
                <Text style={s.seriesTitle}>
                  Qismlar: {selectedSeries.title}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    setSelectedSeries(null);
                    setEpisodes([]);
                  }}
                >
                  <Text style={s.closeText}>Yopish</Text>
                </TouchableOpacity>
              </View>

              <View style={s.row}>
                <TextInput
                  style={[s.input, s.halfInput]}
                  placeholder="Fasl (1)"
                  placeholderTextColor="#888"
                  keyboardType="number-pad"
                  value={epForm.season_number}
                  onChangeText={(v) => setEpForm((f) => ({ ...f, season_number: v }))}
                />
                <TextInput
                  style={[s.input, s.halfInput]}
                  placeholder="Qism (1)"
                  placeholderTextColor="#888"
                  keyboardType="number-pad"
                  value={epForm.episode_number}
                  onChangeText={(v) => setEpForm((f) => ({ ...f, episode_number: v }))}
                />
              </View>

              <TextInput
                style={s.input}
                placeholder="Qism nomi (masalan, 1-qism)"
                placeholderTextColor="#888"
                value={epForm.title}
                onChangeText={(v) => setEpForm((f) => ({ ...f, title: v }))}
              />

              <TextInput
                style={s.input}
                placeholder="Qism Video URL"
                placeholderTextColor="#888"
                value={epForm.video_url}
                onChangeText={(v) => setEpForm((f) => ({ ...f, video_url: v }))}
              />

              <Button
                title={
                  uploadingEpisodeVideo
                    ? "Qism videosi yuklanmoqda..."
                    : "Qism uchun video tanlash"
                }
                disabled={uploadingEpisodeVideo || savingEpisode}
                onPress={pickAndUploadEpisodeVideo}
              />

              <Button
                red
                title={savingEpisode ? "Qo'shilmoqda..." : "Qism qo'shish"}
                disabled={savingEpisode || uploadingEpisodeVideo}
                onPress={addEpisode}
              />

              {loadingEpisodes ? (
                <ActivityIndicator color="#fff" style={{ marginVertical: 12 }} />
              ) : episodes.length === 0 ? (
                <Text style={s.sub}>Bu serialga hali qism qo'shilmagan.</Text>
              ) : (
                episodes.map((ep) => (
                  <View key={ep.id} style={s.epCard}>
                    <Text style={s.name}>
                      {ep.season_number}-fasl • {ep.episode_number}-qism — {ep.title}
                    </Text>
                    <Text style={s.sub} numberOfLines={1}>
                      {ep.video_url}
                    </Text>
                    <View style={s.row}>
                      <Button title="Qismni o'chirish" red onPress={() => deleteEpisode(ep)} />
                    </View>
                  </View>
                ))
              )}
            </View>
          )}

          {movies.map((m) => (
            <View key={m.id} style={s.card}>
              <Text style={s.name}>
                {m.title} {m.is_series ? "[SERIAL]" : ""}
              </Text>
              {m.release_year ? <Text style={s.sub}>Yili: {m.release_year}</Text> : null}
              <View style={s.row}>
                {m.is_series && (
                  <Button
                    title="Qismlar"
                    onPress={() => {
                      setSelectedSeries(m);
                      loadEpisodes(m.id);
                      scroll.current?.scrollTo({ y: 200, animated: true });
                    }}
                  />
                )}
                <Button title="Tahrirlash" onPress={() => edit(m)} />
                <Button title="O'chirish" red onPress={() => remove(m)} />
              </View>
            </View>
          ))}
        </>
      ) : page === "users" ? (
        <>
          <Button
            red
            title={generatingCode ? "Kod yaratilmoqda..." : "Yangi Premium kod yaratish"}
            disabled={generatingCode}
            onPress={() => generatePremiumCode({ replaceExisting: activeCode || null })}
          />

          {activeCode ? (
            <View style={s.codeBox}>
              <View style={{ flex: 1 }}>
                <Text style={s.codeLabel}>
                  Kod ({formatTimer(secondsLeft)} qoldi):
                </Text>
                <Text style={s.codeValue} selectable>
                  {activeCode}
                </Text>
              </View>
              <TouchableOpacity onPress={handleCopyCode} style={s.copyBtn}>
                <Text style={s.copyBtnText}>Copy</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {activeUsers.length > 0 ? (
            activeUsers.map((u) => renderUserCard(u, false))
          ) : (
            <Text style={s.sub}>Faol foydalanuvchilar yo'q.</Text>
          )}
        </>
      ) : page === "blocked" ? (
        blockedUsers.length > 0 ? (
          blockedUsers.map((u) => renderUserCard(u, true))
        ) : (
          <Text style={s.sub}>Bloklangan foydalanuvchilar yo'q.</Text>
        )
      ) : complaints.length > 0 ? (
        complaints.map((c) => (
          <View key={c.id} style={s.card}>
            <Text style={s.name}>{c.user_email || "Foydalanuvchi"}</Text>
            <Text style={s.sub}>{c.message}</Text>
            {c.created_at ? (
              <Text style={s.sub}>{new Date(c.created_at).toLocaleString()}</Text>
            ) : null}
            <View style={s.row}>
              <Button title="O'chirish" red onPress={() => deleteComplaint(c)} />
            </View>
          </View>
        ))
      ) : (
        <Text style={s.sub}>Hozircha shikoyatlar yo'q.</Text>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  title: { color: "#fff", fontSize: 26, fontWeight: "800", marginBottom: 12 },
  row: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  btn: {
    flexGrow: 1,
    padding: 13,
    borderRadius: 14,
    backgroundColor: "#191b24",
    alignItems: "center",
    marginVertical: 6,
  },
  red: { backgroundColor: "#b3192d" },
  disabled: { opacity: 0.5 },
  btnText: { color: "#fff", fontWeight: "700" },
  input: {
    backgroundColor: "#191b24",
    color: "#fff",
    borderRadius: 14,
    padding: 13,
    marginVertical: 6,
  },
  halfInput: { flex: 1, minWidth: 120 },
  card: {
    borderWidth: 1,
    borderColor: "#ffffff22",
    borderRadius: 16,
    padding: 12,
    marginTop: 10,
  },
  codeBox: {
    borderWidth: 1,
    borderColor: "rgba(255, 209, 102, 0.5)",
    backgroundColor: "rgba(255, 209, 102, 0.12)",
    borderRadius: 14,
    padding: 12,
    marginTop: 6,
    marginBottom: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  codeLabel: { color: "#ffd166", fontWeight: "700", fontSize: 12 },
  codeValue: { color: "#fff", fontWeight: "900", fontSize: 17, letterSpacing: 1, marginTop: 2 },
  copyBtn: {
    backgroundColor: "#ff3048",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  copyBtnText: { color: "#fff", fontWeight: "800", fontSize: 13 },
  seriesBox: {
    borderWidth: 1,
    borderColor: "#ff304888",
    backgroundColor: "#12141f",
    borderRadius: 16,
    padding: 12,
    marginTop: 12,
    marginBottom: 8,
  },
  seriesHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  seriesTitle: { color: "#fff", fontSize: 17, fontWeight: "800", flex: 1 },
  closeText: { color: "#ff3048", fontWeight: "700" },
  epCard: {
    borderWidth: 1,
    borderColor: "#ffffff18",
    borderRadius: 12,
    padding: 10,
    marginTop: 8,
    backgroundColor: "#191b24",
  },
  name: { color: "#fff", fontSize: 16, fontWeight: "700" },
  sub: { color: "#9a9dab", marginTop: 4 },
});
