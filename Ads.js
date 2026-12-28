import React, { useEffect, useRef, useState } from "react";
import { Alert, AppState, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "./src/supabase";
import { usePlayer } from "./PlayerContext";

// Reklama (AdMob). Modul yangi build'da bor; eski build'da yo'q bo'lsa ilova buzilmasin.
let G = null;
try {
  G = require("react-native-google-mobile-ads");
} catch (e) {
  G = null;
}

// Play Market'ga chiqqandan keyin true qiling (OTA bilan). Hozir hammasi SINOV reklamalari.
const LIVE = false;
const IDS = {
  interstitial: "ca-app-pub-4581037157104223/2166257935",
  rewarded: "ca-app-pub-4581037157104223/3050441682",
  banner: "ca-app-pub-4581037157104223/6327341712",
};
const unit = (k) => (LIVE ? IDS[k] : { interstitial: G?.TestIds?.INTERSTITIAL, rewarded: G?.TestIds?.REWARDED, banner: G?.TestIds?.BANNER }[k]);

const ADFREE_MIN = 30; // ko'rilgan reklama evaziga reklamasiz daqiqalar
const EVERY_TRACKS = 3; // nechta qo'shiqdan keyin
const MIN_GAP_MS = 3 * 60 * 1000; // ikki reklama orasida eng kamida
const MIN_PLAY_MS = 30 * 1000; // qo'shiq hisoblanishi uchun kamida shuncha tinglangan bo'lsin

let ready = false;
let premium = false;
let adFreeUntil = 0;
const subs = new Set();
const emit = () => subs.forEach((f) => f());
const noAds = () => premium || Date.now() < adFreeUntil;

async function refreshStatus() {
  try {
    const raw = await AsyncStorage.getItem("ad_free_until");
    adFreeUntil = Number(raw) || 0;
    const { data: s } = await supabase.auth.getSession();
    const uid = s?.session?.user?.id;
    if (uid) {
      const { data } = await supabase.from("profiles").select("is_premium, premium_until").eq("id", uid).maybeSingle();
      premium = !!data?.is_premium && (!data.premium_until || new Date(data.premium_until).getTime() > Date.now());
    } else premium = false;
  } catch (e) {}
  emit();
}

async function init() {
  if (ready || !G) return;
  try {
    await G.default().setRequestConfiguration({ maxAdContentRating: G.MaxAdContentRating.PG, tagForChildDirectedTreatment: false, tagForUnderAgeOfConsent: false });
    await G.default().initialize();
    ready = true;
    preloadInterstitial();
    emit();
  } catch (e) {
    ready = false;
  }
}

let inter = null;
let interLoaded = false;
function preloadInterstitial() {
  if (!G || !ready) return;
  try {
    interLoaded = false;
    inter = G.InterstitialAd.createForAdRequest(unit("interstitial"));
    inter.addAdEventListener(G.AdEventType.LOADED, () => (interLoaded = true));
    inter.addAdEventListener(G.AdEventType.ERROR, () => setTimeout(preloadInterstitial, 60000));
    inter.load();
  } catch (e) {}
}
function showInterstitial(onClosed) {
  if (!G || !ready || !inter || !interLoaded) return false;
  try {
    const ad = inter;
    const off = ad.addAdEventListener(G.AdEventType.CLOSED, () => {
      off && off();
      onClosed && onClosed();
      preloadInterstitial();
    });
    interLoaded = false;
    ad.show();
    return true;
  } catch (e) {
    return false;
  }
}

function showRewarded() {
  return new Promise((resolve) => {
    if (!G || !ready) return resolve("na");
    let earned = false;
    try {
      const ad = G.RewardedAd.createForAdRequest(unit("rewarded"));
      ad.addAdEventListener(G.RewardedAdEventType.LOADED, () => ad.show());
      ad.addAdEventListener(G.RewardedAdEventType.EARNED_REWARD, () => (earned = true));
      ad.addAdEventListener(G.AdEventType.CLOSED, async () => {
        if (earned) {
          adFreeUntil = Date.now() + ADFREE_MIN * 60 * 1000;
          try {
            await AsyncStorage.setItem("ad_free_until", String(adFreeUntil));
          } catch (e) {}
          emit();
        }
        resolve(earned ? "ok" : "closed");
      });
      ad.addAdEventListener(G.AdEventType.ERROR, () => resolve("error"));
      ad.load();
    } catch (e) {
      resolve("error");
    }
  });
}

function useNoAds() {
  const [, set] = useState(0);
  useEffect(() => {
    const f = () => set((x) => x + 1);
    subs.add(f);
    return () => subs.delete(f);
  }, []);
  return noAds();
}

// Qo'shiq almashganda (tabiiy tanaffus) har 3 ta qo'shiqdan keyin to'liq ekranli reklama
export function AdsController() {
  const p = usePlayer();
  const st = useRef({ id: null, since: Date.now(), count: 0, last: 0 }).current;
  const pr = useRef(p);
  pr.current = p;

  useEffect(() => {
    init();
    refreshStatus();
    const t = setInterval(refreshStatus, 5 * 60 * 1000);
    const sub = AppState.addEventListener("change", (s) => s === "active" && refreshStatus());
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, []);

  const id = p?.track?.id;
  useEffect(() => {
    if (!id) return;
    const now = Date.now();
    if (st.id && st.id !== id && now - st.since >= MIN_PLAY_MS) st.count++;
    const changed = st.id && st.id !== id;
    st.id = id;
    st.since = now;
    if (!changed || noAds() || !G || !ready) return;
    if (st.count >= EVERY_TRACKS && now - st.last >= MIN_GAP_MS && AppState.currentState === "active") {
      const wasPlaying = !!pr.current?.playing;
      pr.current?.pauseNow?.();
      const shown = showInterstitial(() => {
        if (wasPlaying) pr.current?.playNow?.();
      });
      if (shown) {
        st.count = 0;
        st.last = now;
      } else if (wasPlaying) pr.current?.playNow?.();
    }
  }, [id, st]);
  return null;
}

// Bosh sahifa oxiridagi banner
export function BannerSlot() {
  const hide = useNoAds();
  const [err, setErr] = useState("");
  if (!G || !ready || hide) return null;
  const { BannerAd, BannerAdSize } = G;
  return (
    <View style={{ alignItems: "center", marginVertical: 14, minHeight: 60 }}>
      <BannerAd unitId={unit("banner")} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} onAdFailedToLoad={(e) => setErr(String(e?.code || e?.message || "xato"))} onAdLoaded={() => setErr("")} />
      {!LIVE && err ? <Text style={{ color: "#9a9dab", fontSize: 11 }}>Banner xatosi: {err}</Text> : null}
    </View>
  );
}

// Profil menyusidagi tugma: reklama ko'rib 30 daqiqa reklamasiz
export function AdFreeButton() {
  const off = useNoAds();
  const [busy, setBusy] = useState(false);
  if (!G || !ready || premium) return null;
  const left = Math.max(0, Math.ceil((adFreeUntil - Date.now()) / 60000));
  async function go() {
    if (busy) return;
    setBusy(true);
    const r = await showRewarded();
    setBusy(false);
    if (r === "ok") Alert.alert("Rahmat!", `Keyingi ${ADFREE_MIN} daqiqa reklama chiqmaydi.`);
    else if (r === "closed") Alert.alert("Reklama oxirigacha ko'rilmadi", "Mukofot olish uchun reklamani oxirigacha ko'ring.");
    else Alert.alert("Reklama topilmadi", "Birozdan keyin qayta urinib ko'ring.");
  }
  return (
    <Pressable onPress={go} style={[st.btn, off && { opacity: 0.8 }]}>
      <Ionicons name="play-circle" size={20} color="#22c55e" />
      <Text style={st.t}>{off ? `Reklamasiz: ${left} daqiqa qoldi` : "Reklamasiz 30 daqiqa"}</Text>
      <Text style={st.s}>{off ? "uzaytirish" : "reklama ko'ring"}</Text>
      <Ionicons name="chevron-forward" size={18} color="#9a9dab" style={{ marginLeft: 8 }} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  btn: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 14, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: "#22c55eaa", backgroundColor: "#22c55e22", marginBottom: 10 },
  t: { color: "#fff", fontWeight: "800", fontSize: 15 },
  s: { color: "#22c55e", fontSize: 12, fontWeight: "700", marginLeft: "auto" },
});
