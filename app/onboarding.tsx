import React, { useRef, useEffect, useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Platform,
  Animated, Dimensions, ActivityIndicator
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Colors from "@/constants/colors";
import { registerPushToken } from "@/lib/pushNotifications";

const { width, height } = Dimensions.get("window");

const FLOATING_ICONS = [
  { icon: "school", lib: "Ionicons", color: "#F472B6", top: 0.12, left: 0.08, size: 36 },
  { icon: "people", lib: "Ionicons", color: "#A78BFA", top: 0.18, left: 0.7, size: 32 },
  { icon: "trending-up", lib: "Feather", color: "#34D399", top: 0.3, left: 0.05, size: 28 },
  { icon: "bell", lib: "Feather", color: "#FBBF24", top: 0.08, left: 0.45, size: 30 },
  { icon: "star", lib: "Ionicons", color: "#F87171", top: 0.35, left: 0.78, size: 26 },
  { icon: "trophy", lib: "Ionicons", color: "#60A5FA", top: 0.22, left: 0.35, size: 34 },
];

function FloatingIcon({ item, index }: { item: typeof FLOATING_ICONS[0]; index: number }) {
  const anim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const delay = index * 300;
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(anim, { toValue: -12, duration: 2000, useNativeDriver: true }),
          Animated.timing(scaleAnim, { toValue: 1.1, duration: 2000, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(anim, { toValue: 0, duration: 2000, useNativeDriver: true }),
          Animated.timing(scaleAnim, { toValue: 1, duration: 2000, useNativeDriver: true }),
        ]),
      ])
    ).start();
  }, []);

  const IconComp = item.lib === "Feather" ? Feather : Ionicons;

  return (
    <Animated.View
      style={[
        styles.floatingIcon,
        {
          top: item.top * height,
          left: item.left * width,
          transform: [{ translateY: anim }, { scale: scaleAnim }],
        },
      ]}
    >
      <View style={[styles.iconBubble, { backgroundColor: item.color + "25", borderColor: item.color + "40" }]}>
        <IconComp name={item.icon as any} size={item.size * 0.6} color={item.color} />
      </View>
    </Animated.View>
  );
}

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const [registering, setRegistering] = useState(false);

  async function handleNotificationPermission() {
    setRegistering(true);
    try {
      await registerPushToken();
    } finally {
      setRegistering(false);
      router.replace("/auth");
    }
  }

  function handleSkip() {
    router.replace("/auth");
  }

  return (
    <LinearGradient
      colors={["#FFF0F5", "#F5F0FF", "#EFF6FF"]}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      {FLOATING_ICONS.map((item, i) => (
        <FloatingIcon key={i} item={item} index={i} />
      ))}

      <View style={[styles.content, { paddingTop: insets.top + 60, paddingBottom: insets.bottom + 40 }]}>
        <View style={styles.logoContainer}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoText}>T</Text>
          </View>
          <Text style={styles.appName}>Together.pk</Text>
          <Text style={styles.tagline}>Learn. Connect. Grow.</Text>
        </View>

        <View style={styles.notificationCard}>
          <View style={styles.bellContainer}>
            <Ionicons name="notifications" size={32} color="#7C3AED" />
          </View>
          <Text style={styles.cardTitle}>Stay in the loop</Text>
          <Text style={styles.cardSubtitle}>
            Get notified about new events, recorded sessions, and important announcements from your program.
          </Text>

          <View style={styles.featuresRow}>
            {["New Events", "Recordings", "Reminders"].map((f) => (
              <View key={f} style={styles.featureChip}>
                <Text style={styles.featureText}>{f}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity style={styles.allowButton} onPress={handleNotificationPermission} activeOpacity={0.85} disabled={registering}>
            {registering
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.allowButtonText}>Allow Notifications</Text>}
          </TouchableOpacity>
          <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
            <Text style={styles.skipText}>Skip for now</Text>
          </TouchableOpacity>
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, alignItems: "center", justifyContent: "space-between", paddingHorizontal: 24 },
  floatingIcon: { position: "absolute", zIndex: 0 },
  iconBubble: {
    width: 56, height: 56, borderRadius: 16,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1,
  },
  logoContainer: { alignItems: "center", zIndex: 1 },
  logoCircle: {
    width: 80, height: 80, borderRadius: 24,
    backgroundColor: "#000",
    alignItems: "center", justifyContent: "center",
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  logoText: { fontFamily: "Inter_700Bold", fontSize: 36, color: "#fff" },
  appName: { fontFamily: "Inter_700Bold", fontSize: 28, color: "#000", letterSpacing: -0.5 },
  tagline: { fontFamily: "Inter_400Regular", fontSize: 14, color: "#6B7280", marginTop: 4 },
  notificationCard: {
    backgroundColor: "#fff",
    borderRadius: 24, padding: 28, width: "100%",
    alignItems: "center",
    shadowColor: "#7C3AED",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
    zIndex: 1,
  },
  bellContainer: {
    width: 64, height: 64, borderRadius: 20,
    backgroundColor: "#EDE9FE",
    alignItems: "center", justifyContent: "center",
    marginBottom: 16,
  },
  cardTitle: { fontFamily: "Inter_700Bold", fontSize: 22, color: "#000", marginBottom: 8 },
  cardSubtitle: {
    fontFamily: "Inter_400Regular", fontSize: 14, color: "#6B7280",
    textAlign: "center", lineHeight: 20,
  },
  featuresRow: { flexDirection: "row", gap: 8, marginTop: 16 },
  featureChip: {
    backgroundColor: "#EDE9FE", borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  featureText: { fontFamily: "Inter_500Medium", fontSize: 12, color: "#7C3AED" },
  actions: { width: "100%", gap: 12, zIndex: 1 },
  allowButton: {
    backgroundColor: "#000", borderRadius: 100,
    paddingVertical: 18, alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
  },
  allowButtonText: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: "#fff" },
  skipButton: { alignItems: "center", paddingVertical: 8 },
  skipText: { fontFamily: "Inter_400Regular", fontSize: 14, color: "#9CA3AF" },
});
