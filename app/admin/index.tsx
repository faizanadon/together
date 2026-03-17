import React from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import Colors from "@/constants/colors";

const C = Colors.light;

function AdminCard({ icon, label, subtitle, color, onPress }: {
  icon: string; label: string; subtitle: string; color: string; onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.adminCard} onPress={onPress} activeOpacity={0.88}>
      <View style={[styles.adminCardIcon, { backgroundColor: color + "20" }]}>
        <Feather name={icon as any} size={22} color={color} />
      </View>
      <View style={styles.adminCardText}>
        <Text style={styles.adminCardLabel}>{label}</Text>
        <Text style={styles.adminCardSubtitle}>{subtitle}</Text>
      </View>
      <Feather name="chevron-right" size={16} color="#D1D5DB" />
    </TouchableOpacity>
  );
}

export default function AdminDashboard() {
  const insets = useSafeAreaInsets();
  const { user, token, signOut } = useAuth();
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const { data: events } = useQuery({
    queryKey: ["admin-events"],
    queryFn: () => api.get<any[]>("/events", token ?? undefined),
    enabled: !!token,
  });
  const { data: sessions } = useQuery({
    queryKey: ["admin-sessions"],
    queryFn: () => api.get<any[]>("/sessions", token ?? undefined),
    enabled: !!token,
  });
  const { data: users } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => api.get<any[]>("/users", token ?? undefined),
    enabled: !!token,
  });

  const publishedEvents = events?.filter(e => e.status === "published").length ?? 0;

  return (
    <ScrollView
      style={[styles.container, { paddingTop: topInset }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Admin Panel</Text>
          <Text style={styles.adminName}>{user?.fullName}</Text>
        </View>
        <TouchableOpacity style={styles.signOutBtn} onPress={async () => { await signOut(); router.replace("/auth"); }}>
          <Feather name="log-out" size={18} color="#EF4444" />
        </TouchableOpacity>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNum}>{events?.length ?? 0}</Text>
          <Text style={styles.statLabel}>Events</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNum}>{publishedEvents}</Text>
          <Text style={styles.statLabel}>Published</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNum}>{sessions?.length ?? 0}</Text>
          <Text style={styles.statLabel}>Videos</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNum}>{users?.length ?? 0}</Text>
          <Text style={styles.statLabel}>Users</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Events</Text>
        <View style={styles.sectionContent}>
          <AdminCard icon="calendar" label="Manage Events" subtitle="Create, edit, publish events" color="#7C3AED" onPress={() => router.push("/admin/events" as any)} />
          <AdminCard icon="plus-circle" label="Create Event" subtitle="Add a new event" color="#10B981" onPress={() => router.push("/admin/create-event" as any)} />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Videos</Text>
        <View style={styles.sectionContent}>
          <AdminCard icon="video" label="Video Library" subtitle="Manage recorded sessions" color="#F59E0B" onPress={() => router.push("/admin/sessions" as any)} />
          <AdminCard icon="upload" label="Add Recording" subtitle="Upload a new session" color="#3B82F6" onPress={() => router.push("/admin/create-session" as any)} />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Management</Text>
        <View style={styles.sectionContent}>
          <AdminCard icon="camera" label="QR Scanner" subtitle="Scan participant QR codes" color="#EC4899" onPress={() => router.push("/admin/scanner" as any)} />
          <AdminCard icon="users" label="User Management" subtitle="View & manage users" color="#14B8A6" onPress={() => router.push("/admin/users" as any)} />
          <AdminCard icon="bell" label="Send Notification" subtitle="Push notifications to users" color="#F97316" onPress={() => router.push("/admin/send-notification" as any)} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAFAFA" },
  header: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 20 },
  greeting: { fontFamily: "Inter_400Regular", fontSize: 12, color: "#9CA3AF", letterSpacing: 1, textTransform: "uppercase" },
  adminName: { fontFamily: "Inter_700Bold", fontSize: 24, color: "#000", letterSpacing: -0.5 },
  signOutBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: "#FEF2F2", alignItems: "center", justifyContent: "center" },
  statsRow: { flexDirection: "row", paddingHorizontal: 16, gap: 8, marginBottom: 24 },
  statCard: {
    flex: 1, backgroundColor: "#fff", borderRadius: 14, padding: 14, alignItems: "center",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 1,
  },
  statNum: { fontFamily: "Inter_700Bold", fontSize: 22, color: "#000" },
  statLabel: { fontFamily: "Inter_400Regular", fontSize: 11, color: "#9CA3AF", marginTop: 2 },
  section: { marginBottom: 20, paddingHorizontal: 16 },
  sectionTitle: { fontFamily: "Inter_500Medium", fontSize: 12, color: "#9CA3AF", letterSpacing: 0.5, marginBottom: 8, marginLeft: 4 },
  sectionContent: {
    backgroundColor: "#fff", borderRadius: 16, overflow: "hidden",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
  },
  adminCard: {
    flexDirection: "row", alignItems: "center", padding: 16, gap: 14,
    borderBottomWidth: 1, borderBottomColor: "#F9FAFB",
  },
  adminCardIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  adminCardText: { flex: 1 },
  adminCardLabel: { fontFamily: "Inter_500Medium", fontSize: 15, color: "#000" },
  adminCardSubtitle: { fontFamily: "Inter_400Regular", fontSize: 12, color: "#9CA3AF", marginTop: 1 },
});
