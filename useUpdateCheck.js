import { useEffect, useRef } from "react";
import { Alert, AppState } from "react-native";
import * as Updates from "expo-updates";

export default function useUpdateCheck() {
  const busy = useRef(false);

  useEffect(() => {
    async function check() {
      if (__DEV__ || !Updates.isEnabled || busy.current) return;
      busy.current = true;
      try {
        const result = await Updates.checkForUpdateAsync();
        if (!result.isAvailable) {
          busy.current = false;
          return;
        }
        Alert.alert(
          "Yangilanish bor 🎉",
          "Ilovaning yangi versiyasi chiqdi.",
          [
            {
              text: "Keyinroq",
              style: "cancel",
              onPress: () => (busy.current = false),
            },
            {
              text: "Yangilash",
              onPress: async () => {
                try {
                  await Updates.fetchUpdateAsync();
                  await Updates.reloadAsync();
                } catch (e) {
                  busy.current = false;
                  Alert.alert("Xato", "Internetni tekshirib, qayta urining.");
                }
              },
            },
          ],
          { cancelable: false }
        );
      } catch (e) {
        busy.current = false;
      }
    }

    check();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") check();
    });
    return () => sub.remove();
  }, []);
}