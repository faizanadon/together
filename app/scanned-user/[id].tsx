import React from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Platform
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import Colors from "@/constants/colors";

const C = Colors.light;

interface UserWithRegistrations {
  id: string;
  fullName: string;
  email?: string;
  phoneNumber?: string;
  role: string;
  authProvider: string;
  createdAt: string;
  registrations: {
    id: string;
    registrationStatus: "confirmed" | "cancelled";
    createdAt: string;
    event: {
      id: string;
      title: string;
      eventDate: string;
      startTime: string;
      status: string;
    };
  }[];
}

export default function ScannedUserScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const { data: user, isLoading, isError } = useQuery({
    queryKey: ["scanned-user", id],
    queryFn: () => api.get<UserWithRegistrations>(`/users/${id}`, token ?? undefined),
    enabled: !!token && !!id,
  });

  if (isLoading) {
    return (
      <View style={[styles.container, styles.center, { paddingTop: topInset }]}>
        <ActivityIndicator size="large" color={C.primary} />
        <Text style={styles.loadingText}>Looking up participant...</Text>
      </View>
    );
  }

  if (isError || !user) {
    return (
      <View style={[styles.container, styles.center, { paddingTop: topInset }]}>
        <View style={styles.errorIcon}><Ionicons name="alert-circle" size={40} color="#EF4444" /></View>
        <Text style={styles.errorTitle}>User Not Found</Text>
        <Text style={styles.errorSubtitle}>This QR code doesn't match any registered user</Text>
        <TouchableOpacity style={styles.backBtn2} onPress={() => router.back()}>
          <Text style={styles.backBtn2Text}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const confirmedRegs = user.registrations.filter(r => r.registrationStatus === "confirmed");

  return (
    <ScrollView style={[styles.container, { paddingTop: topInset }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Scanned User</Text>
      </View>

      <View style={styles.userCard}>
        <View style={styles.avatarLarge}>
          <Text style={styles.avatarText}>{user.fullName.charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.userName}>{user.fullName}</Text>
        {user.email ? <Text style={styles.userContact}>{user.email}</Text> : null}
        {user.phoneNumber ? <Text style={styles.userContact}>{user.phoneNumber}</Text> : null}
        <View style={styles.badges}>
          <View style={styles.roleBadge}>
            <Ionicons name="shield-checkmark" size={12} color="#7C3AED" />
            <Text style={styles.roleText}>{user.role === "admin" ? "Admin" : "Participant"}</Text>
          </View>
          <View style={styles.authBadge}>
            <Feather name="log-in" size={12} color="#6B7280" />
            <Text style={styles.authText}>via {user.authProvider}</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="calendar" size={16} color="#7C3AED" />
          <Text style={styles.sectionTitle}>Registered Events</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{confirmedRegs.length}</Text>
          </View>
        </View>
        <View style={styles.sectionContent}>
          {confirmedRegs.length === 0 ? (
            <View style={styles.noRegs}>
              <Text style={styles.noRegsText}>No event registrations</Text>
            </View>
          ) : confirmedRegs.map((reg) => (
            <View key={reg.id} style={styles.regItem}>
              <View style={styles.regDateBox}>
                <Text style={styles.regDateNum}>{new Date(reg.event.eventDate).toLocaleDateString("en-US", { day: "numeric" })}</Text>
                <Text style={styles.regDateMonth}>{new Date(reg.event.eventDate).toLocaleDateString("en-US", { month: "short" })}</Text>
              </View>
              <View style={styles.regContent}>
                <Text style={styles.regTitle}>{reg.event.title}</Text>
                <Text style={styles.regTime}>{reg.event.startTime}</Text>
              </View>
              <View style={styles.confirmedBadge}>
                <Ionicons name="checkmark-circle" size={16} color="#10B981" />
              </View>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAFAFA" },
  center: { justifyContent: "center", alignItems: "center", paddingHorizontal: 24 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 16, gap: 12 },
  backBtn: { width: 40, height: 40, justifyContent: "center" },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 20, color: "#000" },
  userCard: {
    backgroundColor: "#fff", marginHorizontal: 16, borderRadius: 20, padding: 24,
    alignItems: "center", gap: 6,
    shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 3,
    marginBottom: 20,
  },
  avatarLarge: {
    width: 72, height: 72, borderRadius: 36, backgroundColor: "#EDE9FE",
    alignItems: "center", justifyContent: "center", marginBottom: 8,
    shadowColor: "#7C3AED", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 8, elevation: 4,
  },
  avatarText: { fontFamily: "Inter_700Bold", fontSize: 30, color: "#7C3AED" },
  userName: { fontFamily: "Inter_700Bold", fontSize: 20, color: "#000" },
  userContact: { fontFamily: "Inter_400Regular", fontSize: 13, color: C.textSecondary },
  badges: { flexDirection: "row", gap: 8, marginTop: 4 },
  roleBadge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#EDE9FE", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  roleText: { fontFamily: "Inter_500Medium", fontSize: 12, color: "#7C3AED" },
  authBadge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#F3F4F6", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  authText: { fontFamily: "Inter_500Medium", fontSize: 12, color: "#6B7280" },
  section: { paddingHorizontal: 16 },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  sectionTitle: { flex: 1, fontFamily: "Inter_600SemiBold", fontSize: 16, color: "#000" },
  countBadge: { backgroundColor: "#EDE9FE", borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2 },
  countText: { fontFamily: "Inter_600SemiBold", fontSize: 12, color: "#7C3AED" },
  sectionContent: { backgroundColor: "#fff", borderRadius: 16, overflow: "hidden", shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 1 },
  noRegs: { padding: 20, alignItems: "center" },
  noRegsText: { fontFamily: "Inter_400Regular", fontSize: 14, color: "#9CA3AF" },
  regItem: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderBottomWidth: 1, borderBottomColor: "#F9FAFB" },
  regDateBox: { width: 40, alignItems: "center", backgroundColor: "#EDE9FE", borderRadius: 10, paddingVertical: 6 },
  regDateNum: { fontFamily: "Inter_700Bold", fontSize: 16, color: "#000" },
  regDateMonth: { fontFamily: "Inter_400Regular", fontSize: 10, color: "#7C3AED" },
  regContent: { flex: 1 },
  regTitle: { fontFamily: "Inter_500Medium", fontSize: 14, color: "#000" },
  regTime: { fontFamily: "Inter_400Regular", fontSize: 12, color: "#9CA3AF", marginTop: 1 },
  confirmedBadge: {},
  loadingText: { fontFamily: "Inter_400Regular", fontSize: 14, color: "#6B7280", marginTop: 12 },
  errorIcon: { width: 72, height: 72, borderRadius: 24, backgroundColor: "#FEF2F2", alignItems: "center", justifyContent: "center", marginBottom: 16 },
  errorTitle: { fontFamily: "Inter_700Bold", fontSize: 20, color: "#000" },
  errorSubtitle: { fontFamily: "Inter_400Regular", fontSize: 14, color: "#6B7280", textAlign: "center", marginTop: 4 },
  backBtn2: { backgroundColor: "#000", borderRadius: 100, paddingVertical: 14, paddingHorizontal: 28, marginTop: 24 },
  backBtn2Text: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: "#fff" },
});
