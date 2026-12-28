import React, { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import App from "./App";
import { PlayerProvider } from "./PlayerContext";
import MiniPlayer from "./MiniPlayer";
import FullPlayer from "./FullPlayer";
import TrackSheet from "./TrackSheet";
import ArtistSheet from "./ArtistSheet";
import { SocialProvider } from "./Social";
import { RoomProvider } from "./RoomProvider";
import { GlassAlertHost } from "./GlassAlert";
import { AdsController } from "./Ads";
import { PushController } from "./Push";

export default function Root() {
  const [show, setShow] = useState(true);
  const [welcome, setWelcome] = useState(false);
  const content = useRef(new Animated.Value(0)).current;
  const screen = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const fade = (value, toValue, duration, delay = 0) =>
      Animated.timing(value, { toValue, duration, delay, useNativeDriver: true });

    fade(content, 1, 700).start(() => {
      fade(content, 0, 500, 2000).start(() => {
        setWelcome(true);
        fade(content, 1, 700).start(() => {
          fade(screen, 0, 1200, 900).start(() => setShow(false));
        });
      });
    });
  }, []);

  const zoom = screen.interpolate({ inputRange: [0, 1], outputRange: [1.15, 1] });

  return (
    <View style={styles.root}>
      <PlayerProvider>
        <RoomProvider>
          <SocialProvider>
            <App />
          </SocialProvider>
        </RoomProvider>
        <MiniPlayer />
        <FullPlayer />
        <TrackSheet />
        <ArtistSheet />
        <AdsController />
        <PushController />
      </PlayerProvider>
      <GlassAlertHost />
      {show && (
        <Animated.View
          style={[styles.intro, { opacity: screen, transform: [{ scale: zoom }] }]}
        >
          <Animated.View style={{ opacity: content, alignItems: "center" }}>
            {welcome ? (
              <Text style={styles.welcome}>Xush kelibsiz</Text>
            ) : (
              <>
                <Animated.Image source={require("./assets/icon.png")} style={styles.logo} />
                
              </>
            )}
          </Animated.View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#080a12" },
  intro: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#080a12",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 100,
    elevation: 100,
  },
  logo: { width: 280, height: 280, borderRadius: 56 },
  name: { color: "#fff", fontSize: 36, fontWeight: "900", letterSpacing: 2 },
  welcome: { color: "#fff", fontSize: 32, fontWeight: "700" },
});