import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as WebBrowser from "expo-web-browser";
import * as AuthSession from "expo-auth-session";
import { supabase } from "./src/supabase";
import useUpdateCheck from "./useUpdateCheck";
import AdminPanel from "./AdminPanel";
import ModeratorPanel from "./ModeratorPanel";
import BattleScreen from "./BattleScreen";
import RoomsTab from "./RoomsTab";
import TabBar from "./TabBar";
import SettingsScreen from "./SettingsScreen";
import PremiumScreen from "./PremiumScreen";
import QuizScreen from "./QuizScreen";
import { MusicHome, MusicSearch, MusicFavorites } from "./MusicScreens";
import ProfileScreen from "./ProfileScreen";
import { ChatButton } from "./Social";
import OnboardingScreen from "./OnboardingScreen";
import { AnimatedBackground } from "./GlassUI";

WebBrowser.maybeCompleteAuthSession();

const RED = "#ff3048";

function GlassButton({ title, onPress, secondary = false, darkMode = true }) {
  const borderCol = secondary ? (darkMode ? "#ffffff30" : "#00000028") : RED + "99";
  const bgCol = secondary ? (darkMode ? "#ffffff12" : "#0000000a") : "#ff304825";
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
      <Text style={{ color: textCol, fontWeight: "700", textAlign: "center" }}>{title}</Text>
    </TouchableOpacity>
  );
}

export default function App() {
  useUpdateCheck();
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [tab, setTab] = useState("home");
  const [showSettings, setShowSettings] = useState(false);
  const [premiumVisible, setPremiumVisible] = useState(false);
  const [lang, setLang] = useState("uz");
  const [darkMode, setDarkMode] = useState(true);
  const [busy, setBusy] = useState(true);
  const [checkingProfile, setCheckingProfile] = useState(false);
  const [handle, setHandle] = useState(undefined);

  const isRu = lang === "ru";
  const t = {
    tagline: "YOUR MUSIC. YOUR WORLD.",
    loginHeadline: isRu ? "Мир музыки\nв твоей руке." : "Musiqa olami\nkaftingda.",
    loginSub: isRu
      ? "Слушайте любимые песни в одном месте."
      : "Sevimli qo'shiqlaringizni bir joyda tinglang.",
    googleLogin: isRu ? "Войти через Google" : "Google orqali kirish",
    terms: isRu
      ? "Продолжая, вы соглашаетесь с условиями сервиса."
      : "Davom etish orqali xizmat shartlariga rozilik bildirasiz.",
    blockedTitle: isRu ? "Вы заблокированы" : "Siz bloklangansiz",
    blockedDesc: isRu
      ? "Ваш аккаунт временно заблокирован. По вопросам обратитесь к администратору."
      : "Akkauntingiz vaqtincha bloklangan. Savollar bo'yicha administratorga murojaat qiling.",
    logout: isRu ? "Выйти" : "Chiqish",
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
    if (session) loadProfile();
    else {
      setProfile(null);
      setShowSettings(false);
      setPremiumVisible(false);
      setCheckingProfile(false);
    }
  }, [session]);

  async function refreshProfile() {
    if (!session?.user?.id) return;
    const { data: p } = await supabase.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
    if (p) setProfile(p);
  }

  async function loadProfile() {
    setCheckingProfile(true);
    const user = session.user;
    try {
      await supabase.rpc("sync_premium");
    } catch (e) {}
    const { data: p } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
    setProfile(p);
    const { data: h, error: hErr } = await supabase
      .from("user_names")
      .select("username")
      .eq("user_id", user.id)
      .maybeSingle();
    setHandle(hErr ? "" : h?.username || null);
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
        : await supabase.auth.setSession({ access_token: p.access_token, refresh_token: p.refresh_token });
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
  const textCol = darkMode ? "#ffffff" : "#111318";
  const mutedCol = darkMode ? "#a4a8b6" : "#555b6e";
  const smallCol = darkMode ? "#818696" : "#6b7285";
  const borderCol = darkMode ? "#ffffff22" : "#00000018";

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
            SERI <Text style={{ color: RED }}>MUSIC</Text>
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
    return <OnboardingScreen onDone={(u) => setHandle(u)} onLogout={signOut} />;
  }

  if (profile?.blocked) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: bg }]}>
        <StatusBar barStyle={darkMode ? "light-content" : "dark-content"} />
        <View style={[styles.top, { marginTop: 40, borderBottomColor: borderCol }]}>
          <Text style={[styles.logoSmall, { color: textCol }]}>
            SERI <Text style={{ color: RED }}>MUSIC</Text>
          </Text>
          <TouchableOpacity onPress={() => Alert.alert("Bog'lanish", "@Maxsudov9657")}>
            <Text style={{ color: RED, fontWeight: "700" }}>Bog'lanish</Text>
          </TouchableOpacity>
        </View>
        <View style={[styles.hero, { backgroundColor: heroBg }]}>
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
          <Text style={[styles.muted, { color: mutedCol, marginTop: 0 }]}>{handle || ""}</Text>
        </View>
      </View>

      {tab === "search" ? (
        <MusicSearch user={session.user} darkMode={darkMode} />
      ) : tab === "favorites" ? (
        <MusicFavorites user={session.user} darkMode={darkMode} />
      ) : tab === "battle" ? (
        <BattleScreen />
      ) : tab === "rooms" ? (
        <RoomsTab user={session.user} />
      ) : tab === "game" ? (
        <QuizScreen
          user={session.user}
          profile={profile}
          lang={lang}
          darkMode={darkMode}
          onPremiumChanged={refreshProfile}
        />
      ) : tab === "admin" && profile?.role === "moderator" ? (
        <ModeratorPanel />
      ) : tab === "admin" && profile?.role === "admin" ? (
        <AdminPanel onRefresh={loadProfile} />
      ) : tab === "profile" && showSettings ? (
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
      ) : tab === "profile" ? (
        <ProfileScreen
          user={session.user}
          profile={profile}
          handle={handle}
          onSettings={() => setShowSettings(true)}
          onPremium={() => setPremiumVisible(true)}
          onAdmin={() => setTab("admin")}
          onGame={() => setTab("game")}
          onLogout={signOut}
        />
      ) : (
        <MusicHome user={session.user} darkMode={darkMode} />
      )}

      <PremiumScreen
        visible={premiumVisible}
        onClose={() => setPremiumVisible(false)}
        profile={profile}
        onPremiumActivated={refreshProfile}
        darkMode={darkMode}
        lang={lang}
      />

      <TabBar
        tab={tab}
        setTab={(nextTab) => {
          setShowSettings(false);
          setTab(nextTab);
        }}
        lang={lang}
        darkMode={darkMode}
      />
    </SafeAreaView>
  );
}

const styles = {
  container: { flex: 1, backgroundColor: "#080a12" },
  center: { flex: 1, backgroundColor: "#080a12", alignItems: "center", justifyContent: "center" },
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
};
