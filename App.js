import React, { useEffect, useState } from "react";
import AdminPanel from "./AdminPanel";
import ModeratorPanel from "./ModeratorPanel";
import BattleScreen from "./BattleScreen";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  ImageBackground,
  SafeAreaView,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import * as WebBrowser from "expo-web-browser";
import * as AuthSession from "expo-auth-session";
import { supabase } from "./src/supabase";
import useUpdateCheck from "./useUpdateCheck";
import TabBar from "./TabBar";
import SearchScreen from "./SearchScreen";
import FavoritesScreen from "./FavoritesScreen";
import SettingsScreen from "./SettingsScreen";
import MovieWatchScreen from "./MovieWatchScreen";
import PremiumScreen from "./PremiumScreen";
import QuizScreen from "./QuizScreen";
import { MusicHome, MusicSearch, MusicFavorites } from "./MusicScreens";
import ProfileScreen from "./ProfileScreen";
import { ChatButton } from "./Social";
import OnboardingScreen from "./OnboardingScreen";
import {
  AnimatedBackground,
  FadeIn,
  FloatOrb,
  GlassCard,
  GlassChip,
  GlassInput,
  ParallaxScroll,
  PosterGloss,
  PressScale,
  PulseText,
} from "./GlassUI";

WebBrowser.maybeCompleteAuthSession();

const CATEGORIES = [
  "Barchasi",
  "Jangari",
  "Sarguzasht",
  "Komediya",
  "Qo'rqinchli",
  "Romantika",
  "Drama",
  "Fantastika",
  "Anime",
  "Kriminal",
  "Triller",
];

const RED = "#ff3048";

function GlassButton({ title, onPress, secondary = false, darkMode = true }) {
  const borderCol = secondary
    ? darkMode
      ? "#ffffff30"
      : "#00000028"
    : RED + "99";
  const bgCol = secondary
    ? darkMode
      ? "#ffffff12"
      : "#0000000a"
    : "#ff304825";
  const textCol = secondary && !darkMode ? "#111318" : "#fff";

  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        borderWidth: 1,
        borderColor: borderCol,
        backgroundColor: bgCol,
        paddingVertical: 13,
        paddingHorizontal: 16,
        borderRadius: 16,
        marginVertical: 5,
      }}
    >
      <Text style={{ color: textCol, fontWeight: "700", textAlign: "center" }}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

export default function App() {
  useUpdateCheck();
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [movies, setMovies] = useState([]);
  const [category, setCategory] = useState("Barchasi");
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("home");
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [favoritesRefreshKey, setFavoritesRefreshKey] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [premiumVisible, setPremiumVisible] = useState(false);
  const [lang, setLang] = useState("uz");
  const [darkMode, setDarkMode] = useState(true);
  const [busy, setBusy] = useState(true);
  const [checkingProfile, setCheckingProfile] = useState(false);
  const [handle, setHandle] = useState(undefined);

  const isRu = lang === "ru";
  const t = {
    tagline: "YOUR CINEMA. YOUR WORLD.",
    loginHeadline: isRu ? "Мир кино\nу тебя в руке." : "Kino olami\nkaftingda.",
    loginSub: isRu
      ? "Открывайте любимые фильмы и сериалы в одном месте."
      : "Sevimli filmlaringiz va seriallaringizni bir joyda kashf eting.",
    googleLogin: isRu ? "Войти через Google" : "Google orqali kirish",
    terms: isRu
      ? "Продолжая, вы соглашаетесь с условиями сервиса."
      : "Davom etish orqali xizmat shartlariga rozilik bildirasiz.",
    blockedTitle: isRu ? "Вы заблокированы" : "Siz bloklangansiz",
    blockedDesc: isRu
      ? "Ваш аккаунт временно заблокирован. По вопросам обратитесь к администратору."
      : "Akkauntingiz vaqtincha bloklangan. Savollar bo'yicha administratorga murojaat qiling.",
    logout: isRu ? "Выйти" : "Chiqish",
    profileTitle: isRu ? "Профиль" : "Profil",
    settingsBtn: isRu ? "Настройки" : "Sozlamalar",
    premiumBtn: "Premium",
    adminBtn: isRu ? "Админ-панель" : "Admin panel",
    originalTag: "SERI FILM ORIGINAL",
    bannerHeadline: isRu ? "Открой\nновый мир." : "Yangi olamni\nkashf et.",
    bannerSub: isRu
      ? "Лучшие фильмы в одном месте"
      : "Eng sara filmlar bir joyda",
    searchPlaceholder: isRu
      ? "Поиск фильма или сериала..."
      : "Kino yoki serial qidirish...",
    recommended: isRu ? "Рекомендуемые" : "Tavsiya etilgan",
    emptyMovies: isRu
      ? "Пока нет фильмов. Добавьте контент в админ-панели."
      : "Hozircha kino yo‘q. Admin paneldan kontent qo‘shing.",
    allCat: isRu ? "Все" : "Barchasi",
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setBusy(false);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) loadProfileAndMovies();
    else {
      setProfile(null);
      setMovies([]);
      setSelectedMovie(null);
      setShowSettings(false);
      setPremiumVisible(false);
      setCheckingProfile(false);
    }
  }, [session]);

  async function refreshProfile() {
    if (!session?.user?.id) return;
    const { data: p } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", session.user.id)
      .maybeSingle();
    if (p) setProfile(p);
  }

  async function loadProfileAndMovies() {
    setCheckingProfile(true);
    const user = session.user;
       try {
      await supabase.rpc("sync_premium");
    } catch (e) {}
    const { data: p } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    setProfile(p);
    const { data: h, error: hErr } = await supabase
      .from("user_names")
      .select("username")
      .eq("user_id", user.id)
      .maybeSingle();
    setHandle(hErr ? "" : h?.username || null);
    if (p?.blocked) {
      setMovies([]);
      setCheckingProfile(false);
      return;
    }
    const { data, error } = await supabase
      .from("movies")
      .select("*")
      .eq("published", true)
      .order("created_at", { ascending: false });
    if (error) console.log(error.message);
    setMovies(data || []);
    setCheckingProfile(false);
  }

  async function signIn() {
    try {
      const redirectTo = AuthSession.makeRedirectUri();
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (error) throw error;
      const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (res.type !== "success") {
        Alert.alert("Qaytmadi", res.type + "\n" + redirectTo);
        return;
      }
      const p = {};
      res.url
        .split(/[?#&]/)
        .slice(1)
        .forEach((x) => {
          const [k, v] = x.split("=");
          p[k] = decodeURIComponent(v || "");
        });
      const r = p.code
        ? await supabase.auth.exchangeCodeForSession(p.code)
        : await supabase.auth.setSession({
            access_token: p.access_token,
            refresh_token: p.refresh_token,
          });
      if (r.error) throw r.error;
    } catch (e) {
      Alert.alert("Xato", e.message);
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
  }

  const bg = darkMode ? "#080a12" : "#ffffff";
  const heroBg = darkMode ? "#0b0d18" : "#f7f8fc";
  const cardBg = darkMode ? "#ffffff12" : "#f2f4f8";
  const bannerBg = darkMode ? "#24121c" : "#ffeef1";
  const textCol = darkMode ? "#ffffff" : "#111318";
  const mutedCol = darkMode ? "#a4a8b6" : "#555b6e";
  const smallCol = darkMode ? "#818696" : "#6b7285";
  const borderCol = darkMode ? "#ffffff22" : "#00000018";

  const filtered = movies.filter(
    (m) =>
      (category === "Barchasi" || (m.genres || []).includes(category)) &&
      (m.title || "").toLowerCase().includes(query.toLowerCase())
  );

  if (busy || (session && checkingProfile)) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: bg }]}>
        <ActivityIndicator color={RED} />
      </SafeAreaView>
    );
  }

  if (!session) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: bg }]}>
        <StatusBar barStyle={darkMode ? "light-content" : "dark-content"} />
        <View style={[styles.hero, { backgroundColor: heroBg }]}>
          <Text style={[styles.logo, { color: textCol }]}>
            SERI <Text style={{ color: RED }}>FILM</Text>
          </Text>
          <Text style={styles.tag}>{t.tagline}</Text>
          <Text style={[styles.headline, { color: textCol }]}>{t.loginHeadline}</Text>
          <Text style={[styles.muted, { color: mutedCol }]}>{t.loginSub}</Text>
          <GlassButton title={t.googleLogin} onPress={signIn} darkMode={darkMode} />
          <Text style={[styles.small, { color: smallCol }]}>{t.terms}</Text>
        </View>
      </SafeAreaView>
    );
  }
  if (profile && !profile.blocked && handle === null) {
    return (
      <OnboardingScreen
        onDone={(u) => setHandle(u)}
        onLogout={signOut}
      />
    );
  }
  if (profile?.blocked) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: bg }]}>
        <StatusBar barStyle={darkMode ? "light-content" : "dark-content"} />
        <View style={[styles.top, { marginTop: 40, borderBottomColor: borderCol }]}>
          <Text style={[styles.logoSmall, { color: textCol }]}>
            SERI <Text style={{ color: RED }}>FILM</Text>
          </Text>
          <TouchableOpacity
            onPress={() => Alert.alert("Bog'lanish", "@Maxsudov9657")}
          >
            <Text style={{ color: RED, fontWeight: "700" }}>Bog'lanish</Text>
          </TouchableOpacity>
        </View>
        <View style={[styles.hero, { backgroundColor: heroBg }]}>
          <Text style={[styles.logo, { color: textCol }]}>
            SERI <Text style={{ color: RED }}>FILM</Text>
          </Text>
          <Text style={[styles.headline, { color: textCol }]}>{t.blockedTitle}</Text>
          <Text style={[styles.muted, { color: mutedCol }]}>{t.blockedDesc}</Text>
          <GlassButton title={t.logout} onPress={signOut} secondary darkMode={darkMode} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: bg }]}>
      <StatusBar barStyle={darkMode ? "light-content" : "dark-content"} />
      <AnimatedBackground darkMode={darkMode} />
      <View style={[styles.top, { marginTop: 40, borderBottomColor: borderCol }]}>
        <Text style={[styles.logoSmall, { color: textCol }]}>
          SERI <Text style={{ color: RED }}>MUSIC</Text>
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
  <ChatButton />
  <Text style={[styles.muted, { color: mutedCol }]}>{handle || ""}</Text>
     </View>
      </View>

      {selectedMovie ? (
        <MovieWatchScreen
          movie={selectedMovie}
          user={session.user}
          profile={profile}
          lang={lang}
          darkMode={darkMode}
          onOpenPremium={() => setPremiumVisible(true)}
          onBack={() => {
            setSelectedMovie(null);
            setFavoritesRefreshKey((k) => k + 1);
          }}
        />
            ) : tab === "home" ? (
        <MusicHome user={session.user} darkMode={darkMode} />
      ) : tab === "search" ? (
        <MusicSearch user={session.user} darkMode={darkMode} />
      ) : tab === "favorites" ? (
        <MusicFavorites user={session.user} darkMode={darkMode} />
  ): tab === "admin" && profile?.role === "moderator" ? (
        <ModeratorPanel />
      ) : tab === "admin" && profile?.role === "admin" ? (
        <AdminPanel onRefresh={loadProfileAndMovies} />
      ) : tab === "search" ? (
        <SearchScreen
          movies={movies}
          lang={lang}
          darkMode={darkMode}
          renderCard={(m) => (
            <MovieCard
              movie={m}
              darkMode={darkMode}
              onPress={() => setSelectedMovie(m)}
            />
          )}
        />
      ) : tab === "battle" ? (
        <BattleScreen />
      ) : tab === "game" ? (
        <QuizScreen
          user={session.user}
          profile={profile}
          lang={lang}
          darkMode={darkMode}
          onPremiumChanged={refreshProfile}
        />
      ) : tab === "favorites" ? (
        <FavoritesScreen
          movies={movies}
          user={session.user}
          lang={lang}
          darkMode={darkMode}
          refreshKey={favoritesRefreshKey}
          renderCard={(m) => (
            <MovieCard
              movie={m}
              darkMode={darkMode}
              onPress={() => setSelectedMovie(m)}
            />
          )}
        />
      ) : tab === "profile" && !showSettings ? (
        <ProfileScreen
          user={session.user}
          profile={profile}
          handle={handle}
          onSettings={() => setShowSettings(true)}
          onPremium={() => setPremiumVisible(true)}
          onAdmin={() => setTab("admin")}
          onLogout={signOut}
        />
      ) : tab === "profile" ? (
        showSettings ? (
          <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
            <SettingsScreen
              lang={lang}
              setLang={setLang}
              darkMode={darkMode}
              setDarkMode={setDarkMode}
              user={session.user}
              onBack={() => setShowSettings(false)}
            />
          </ScrollView>
        ) : (
          <View style={{ padding: 20 }}>
            <Text style={[styles.heading, { color: textCol }]}>{t.profileTitle}</Text>
            <Text style={[styles.muted, { color: mutedCol }]}>{session.user.email}</Text>
            <GlassButton
              title={t.settingsBtn}
              onPress={() => setShowSettings(true)}
              secondary
              darkMode={darkMode}
            />
            <GlassButton
              title={t.premiumBtn}
              onPress={() => setPremiumVisible(true)}
              darkMode={darkMode}
            />
                       {(profile?.role === "admin" || profile?.role === "moderator") && (
              <GlassButton
                title={t.adminBtn}
                onPress={() => {
                  setShowSettings(false);
                  setTab("admin");
                }}
                darkMode={darkMode}
              />
            )}
            <GlassButton
              title={t.logout}
              onPress={signOut}
              secondary
              darkMode={darkMode}
            />
          </View>
        )
      ) : (
        <ParallaxScroll
          contentContainerStyle={{ paddingBottom: 30 }}
          header={
            <FadeIn delay={80}>
              <GlassCard
                darkMode={darkMode}
                shimmer
                style={{ margin: 14, padding: 22, minHeight: 190, justifyContent: "center" }}
              >
                <FloatOrb
                  size={200}
                  color={RED}
                  base={0.9}
                  drift={14}
                  duration={4200}
                  style={{ top: -70, right: -60 }}
                />
                <FloatOrb
                  size={130}
                  color="#ff7a45"
                  base={0.5}
                  drift={10}
                  duration={5200}
                  delay={400}
                  style={{ bottom: -50, left: -30 }}
                />
                <PulseText style={styles.tag}>{t.originalTag}</PulseText>
                <Text style={[styles.headline, { color: textCol }]}>
                  {t.bannerHeadline}
                </Text>
                <Text style={[styles.muted, { color: mutedCol }]}>{t.bannerSub}</Text>
              </GlassCard>
            </FadeIn>
          }
        >
          <FadeIn delay={220}>
            <GlassInput
              value={query}
              onChangeText={setQuery}
              placeholder={t.searchPlaceholder}
              darkMode={darkMode}
              textCol={textCol}
              mutedCol={mutedCol}
            />
          </FadeIn>
          <FadeIn delay={320}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ paddingHorizontal: 14, marginVertical: 10 }}
            >
              {CATEGORIES.map((c) => (
                <GlassChip
                  key={c}
                  label={c === "Barchasi" ? t.allCat : c}
                  active={category === c}
                  onPress={() => setCategory(c)}
                  darkMode={darkMode}
                  textCol={textCol}
                />
              ))}
            </ScrollView>
          </FadeIn>
          <FadeIn delay={420}>
            <Text style={[styles.heading, { color: textCol }]}>{t.recommended}</Text>
          </FadeIn>
          {filtered.length === 0 ? (
            <Text style={[styles.mutedPad, { color: mutedCol }]}>{t.emptyMovies}</Text>
          ) : (
            <FlatList
              data={filtered}
              numColumns={2}
              scrollEnabled={false}
              keyExtractor={(item) => String(item.id)}
              contentContainerStyle={{ paddingHorizontal: 12 }}
              renderItem={({ item, index }) => (
                <MovieCard
                  movie={item}
                  index={index}
                  darkMode={darkMode}
                  onPress={() => setSelectedMovie(item)}
                />
              )}
            />
          )}
        </ParallaxScroll>
      )}

      <PremiumScreen
        visible={premiumVisible}
        onClose={() => setPremiumVisible(false)}
        profile={profile}
        onPremiumActivated={refreshProfile}
        darkMode={darkMode}
        lang={lang}
      />

      {!selectedMovie && (
        <TabBar
          tab={tab}
          setTab={(nextTab) => {
            setShowSettings(false);
            setTab(nextTab);
          }}
          lang={lang}
          darkMode={darkMode}
        />
      )}
    </SafeAreaView>
  );
}

function MovieCard({ movie, darkMode = true, onPress, index = 0 }) {
  const textCol = darkMode ? "#ffffff" : "#111318";
  const smallCol = darkMode ? "#818696" : "#6b7285";
  const posterBg = darkMode ? "#202433" : "#e6e9f0";
  const borderCol = darkMode ? "#ffffff2e" : "#00000018";

  return (
    <FadeIn delay={Math.min(index, 8) * 70} style={styles.card}>
      <PressScale onPress={onPress}>
        {movie.poster_url ? (
          <ImageBackground
            source={{ uri: movie.poster_url }}
            style={[styles.poster, { backgroundColor: posterBg, borderColor: borderCol }]}
            imageStyle={{ borderRadius: 15 }}
          >
            <PosterGloss year={movie.release_year} />
          </ImageBackground>
        ) : (
          <View
            style={[
              styles.poster,
              {
                backgroundColor: posterBg,
                borderColor: borderCol,
                alignItems: "center",
                justifyContent: "center",
              },
            ]}
          >
            <Text style={{ color: smallCol, fontSize: 12 }}>POSTER</Text>
            <PosterGloss year={movie.release_year} />
          </View>
        )}
        <Text style={[styles.movieTitle, { color: textCol }]} numberOfLines={1}>
          {movie.title}
        </Text>
        <Text style={[styles.small, { color: smallCol }]}>
          {movie.release_year || "—"} • {(movie.genres || []).join(", ")}
        </Text>
      </PressScale>
    </FadeIn>
  );
}

const styles = {
  container: { flex: 1, backgroundColor: "#080a12" },
  center: {
    flex: 1,
    backgroundColor: "#080a12",
    alignItems: "center",
    justifyContent: "center",
  },
  hero: { flex: 1, justifyContent: "center", padding: 28, backgroundColor: "#0b0d18" },
  logo: { fontSize: 34, fontWeight: "900", letterSpacing: 2, color: "#fff" },
  logoSmall: { fontSize: 22, fontWeight: "900", letterSpacing: 1, color: "#fff" },
  tag: { color: RED, fontSize: 10, fontWeight: "800", letterSpacing: 3, marginTop: 8 },
  headline: { fontSize: 38, fontWeight: "900", color: "#fff", marginTop: 24, lineHeight: 44 },
  muted: { color: "#a4a8b6", fontSize: 13, marginTop: 8 },
  small: { color: "#818696", fontSize: 10, marginTop: 6 },
  top: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#ffffff18",
  },
  banner: {
    margin: 14,
    padding: 22,
    minHeight: 190,
    justifyContent: "center",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#ffffff22",
    backgroundColor: "#24121c",
  },
  search: {
    marginHorizontal: 14,
    marginVertical: 7,
    padding: 14,
    borderRadius: 15,
    color: "#fff",
    backgroundColor: "#ffffff12",
    borderWidth: 1,
    borderColor: "#ffffff22",
  },
  chip: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: "#ffffff12",
    borderWidth: 1,
    borderColor: "#ffffff20",
  },
  chipActive: { backgroundColor: "#ff304833", borderColor: RED },
  heading: { color: "#fff", fontSize: 21, fontWeight: "800", marginHorizontal: 16, marginVertical: 12 },
  mutedPad: { color: "#a4a8b6", padding: 20 },
  card: { width: "47%", margin: "1.5%", marginBottom: 16 },
  poster: {
    width: "100%",
    aspectRatio: 2 / 3,
    backgroundColor: "#202433",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#ffffff20",
    overflow: "hidden",
  },
  movieTitle: { color: "#fff", fontWeight: "800", marginTop: 8 },
};