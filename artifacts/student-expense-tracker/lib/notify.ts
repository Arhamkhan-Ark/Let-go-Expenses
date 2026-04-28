import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

let handlerInstalled = false;
let permissionGranted: boolean | null = null;

export function installNotificationHandler() {
  if (handlerInstalled) return;
  if (Platform.OS === "web") {
    handlerInstalled = true;
    return;
  }
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  handlerInstalled = true;
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "web") {
    if (typeof Notification === "undefined") return false;
    if (Notification.permission === "granted") {
      permissionGranted = true;
      return true;
    }
    if (Notification.permission === "denied") {
      permissionGranted = false;
      return false;
    }
    const res = await Notification.requestPermission();
    permissionGranted = res === "granted";
    return permissionGranted;
  }

  const settings = await Notifications.getPermissionsAsync();
  if (settings.granted) {
    permissionGranted = true;
    return true;
  }
  const req = await Notifications.requestPermissionsAsync();
  permissionGranted = req.granted;
  return req.granted;
}

export async function sendLocalNotification(title: string, body: string) {
  if (Platform.OS === "web") {
    if (typeof Notification === "undefined") return;
    if (Notification.permission !== "granted") {
      const ok = await ensureNotificationPermission();
      if (!ok) return;
    }
    try {
      new Notification(title, { body });
    } catch (_) {}
    return;
  }

  await Notifications.scheduleNotificationAsync({
    content: { title, body, sound: "default" },
    trigger: null,
  });
}
