import React from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Platform, Alert
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import { router } from "expo-router";
import Colors from "@/constants/colors";

const C = Colors.light;

function ProfileRow({ icon, label, value, onPress, destructive }: {
  icon: string; label: string; value?: string; onPress?: () => void; destructive?: boolean;
}) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} disabled={!onPress} activeOpacity={onPress ? 0.7 : 1}>
      <View style={[styles.rowIcon, destructive && styles.rowIconDestructive]}>
        <Feather name={icon as any} size={16} color={destructive ? "#EF4444" : "#374151"} />
      </View>
      <Text style={[styles.rowLabel, destructive && styles.rowLabelDestructive]}>{label}</Text>
      {value ? <Text style={styles.rowValue}>{value}</Text> : null}
      {onPress && !destructive ? <Feather name="chevron-right" size={16} color="#D1D5DB" /> : null}
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  function handleSignOut() {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: async () => {
        await signOut();
        router.replace("/auth");
      }},
    ]);
  }

  if (!user) return null;

  return (
    <ScrollView style={[styles.container, { paddingTop: topInset }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + 90 }}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      <View style={styles.profileCard}>
        <View style={styles.avatarLarge}>
          <Text style={styles.avatarLargeText}>{user.fullName.charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.profileName}>{user.fullName}</Text>
        {user.email ? <Text style={styles.profileEmail}>{user.email}</Text> : null}
        {user.phoneNumber ? <Text style={styles.profileEmail}>{user.phoneNumber}</Text> : null}
        <View style={styles.roleBadge}>
          <Ionicons name="shield-checkmark" size={12} color="#7C3AED" />
          <Text style={styles.roleText}>{user.role === "admin" ? "Admin" : "Participant"}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        <View style={styles.sectionCard}>
          <ProfileRow icon="user" label="Full Name" value={user.fullName} />
          {user.email ? <ProfileRow icon="mail" label="Email" value={user.email} /> : null}
          {user.phoneNumber ? <ProfileRow icon="phone" label="Phone" value={user.phoneNumber} /> : null}
          <ProfileRow icon="log-in" label="Signed in via" value={
            user.authProvider === "whatsapp" ? "WhatsApp" :
            user.authProvider === "google" ? "Google" : "Email"
          } />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Activity</Text>
        <View style={styles.sectionCard}>
          <ProfileRow icon="calendar" label="My Registered Events" onPress={() => router.push("/(tabs)/my-events" as any)} />
          <ProfileRow icon="play-circle" label="Video Library" onPress={() => router.push("/(tabs)/sessions" as any)} />
          <ProfileRow icon="grid" label="My QR Code" onPress={() => router.push("/(tabs)/qr-code" as any)} />
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionCard}>
          <ProfileRow icon="log-out" label="Sign Out" onPress={handleSignOut} destructive />
        </View>
      </View>

      <Text style={styles.version}>Together.pk v1.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAFAFA" },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 24, color: "#000", letterSpacing: -0.5 },
  profileCard: {
    backgroundColor: "#fff", marginHorizontal: 16, borderRadius: 20, padding: 24,
    alignItems: "center", gap: 6,
    shadowColor: "#000", shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 2,
    marginBottom: 24,
  },
  avatarLarge: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: "#EDE9FE",
    alignItems: "center", justifyContent: "center",
    marginBottom: 8,
    shadowColor: "#7C3AED", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 8, elevation: 4,
  },
  avatarLargeText: { fontFamily: "Inter_700Bold", fontSize: 30, color: "#7C3AED" },
  profileName: { fontFamily: "Inter_700Bold", fontSize: 20, color: "#000" },
  profileEmail: { fontFamily: "Inter_400Regular", fontSize: 13, color: C.textSecondary },
  roleBadge: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "#EDE9FE", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, marginTop: 4,
  },
  roleText: { fontFamily: "Inter_500Medium", fontSize: 12, color: "#7C3AED" },
  section: { marginBottom: 16, paddingHorizontal: 16 },
  sectionTitle: { fontFamily: "Inter_500Medium", fontSize: 12, color: "#9CA3AF", letterSpacing: 0.5, marginBottom: 8, marginLeft: 4 },
  sectionCard: {
    backgroundColor: "#fff", borderRadius: 16,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: "#F9FAFB",
  },
  rowIcon: { width: 32, height: 32, borderRadius: 8, backgroundColor: "#F3F4F6", alignItems: "center", justifyContent: "center" },
  rowIconDestructive: { backgroundColor: "#FEF2F2" },
  rowLabel: { flex: 1, fontFamily: "Inter_400Regular", fontSize: 15, color: "#000" },
  rowLabelDestructive: { color: "#EF4444" },
  rowValue: { fontFamily: "Inter_400Regular", fontSize: 13, color: "#9CA3AF", maxWidth: 150 },
  version: { fontFamily: "Inter_400Regular", fontSize: 12, color: "#D1D5DB", textAlign: "center", marginTop: 8, marginBottom: 16 },
});
