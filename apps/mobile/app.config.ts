import type { ConfigContext, ExpoConfig } from "expo/config";

const IS_DEV = process.env.APP_VARIANT === "development";
const IS_PREVIEW = process.env.APP_VARIANT === "preview";

const getUniqueIdentifier = () => {
  if (IS_DEV) return "com.amanecer.app.dev";
  if (IS_PREVIEW) return "com.amanecer.app.preview";
  return "com.amanecer.app";
};

const getAppName = () => {
  if (IS_DEV) return "Amanecer (Dev)";
  if (IS_PREVIEW) return "Amanecer (Preview)";
  return "Amanecer";
};

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: getAppName(),
  slug: "amanecer",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: "amanecer",
  userInterfaceStyle: "automatic",
  splash: {
    image: "./assets/images/splash-icon.png",
    resizeMode: "contain",
    backgroundColor: "#000000",
  },

  ios: {
    bundleIdentifier: getUniqueIdentifier(),
    supportsTablet: false,
    infoPlist: {
      UIBackgroundModes: ["fetch", "remote-notification", "audio"],
      NSMotionUsageDescription:
        "Amanecer usa sensores de movimiento para detectar tus fases de sueño.",
    },
    config: {
      usesNonExemptEncryption: false,
    },
  },

  android: {
    package: getUniqueIdentifier(),
    adaptiveIcon: {
      backgroundColor: "#000000",
      foregroundImage: "./assets/images/android-icon-foreground.png",
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    permissions: [
      "RECEIVE_BOOT_COMPLETED",
      "VIBRATE",
      "WAKE_LOCK",
      "FOREGROUND_SERVICE",
      "SCHEDULE_EXACT_ALARM",
      "USE_EXACT_ALARM",
      "POST_NOTIFICATIONS",
      "USE_FULL_SCREEN_INTENT",
    ],
  },

  web: {
    output: "static",
    favicon: "./assets/images/favicon.png",
  },

  plugins: [
    "expo-router",
    [
      "expo-updates",
      {
        url: `https://u.expo.dev/${process.env.EAS_PROJECT_ID ?? ""}`,
      },
    ],
    "expo-localization",
    "expo-secure-store",
    "expo-calendar",
    [
      "expo-splash-screen",
      {
        backgroundColor: "#000000",
        image: "./assets/images/splash-icon.png",
        dark: {
          image: "./assets/images/splash-icon.png",
          backgroundColor: "#000000",
        },
        imageWidth: 200,
      },
    ],
    [
      "expo-sensors",
      {
        motionPermission:
          "Amanecer usa sensores de movimiento para rastrear la calidad de tu sueño.",
      },
    ],
    [
      "expo-local-authentication",
      {
        faceIDPermission:
          "Permite a Amanecer usar Face ID para proteger tu diario.",
      },
    ],
  ],

  experiments: {
    typedRoutes: true,
  },

  runtimeVersion: {
    policy: "appVersion",
  },

  extra: {
    eas: {
      projectId: process.env.EAS_PROJECT_ID ?? "",
    },
  },
});
