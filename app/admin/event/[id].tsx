import React, { useState } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, Platform
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import Colors from "@/constants/colors";

const C = Colors.light;

interface RegistrationWithUser {
  id: string;
  registrationStatus: "confirmed" | "cancelled";
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    email?: string;
    phoneNumber?: string;
    role: string;
  };
}

export default function EventRegistrationsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const { data: registrations, isLoading } = useQuery({
    queryKey: ["event-registrations", id],
    queryFn: () => api.get<RegistrationWithUser[]>(`/events/${id}/registrations`, token ?? undefined),
    enabled: !!token,
  });

  const confirmed = registrations?.filter(r => r.registrationStatus === "confirmed") ?? [];

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#000" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Registrations</Text>
          <Text style={styles.headerCount}>{confirmed.length} confirmed</Text>
        </View>
      </View>

      {isLoading ? <View style={styles.center}><ActivityIndicator size="large" color={C.primary} /></View> : (
        <FlatList
          data={registrations ?? []}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 20 }]}
          renderItem={({ item }) => (
            <View style={styles.regCard}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{item.user.fullName.charAt(0)}</Text>
              </View>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{item.user.fullName}</Text>
                {item.user.email ? <Text style={styles.userContact}>{item.user.email}</Text> : null}
                {item.user.phoneNumber ? <Text style={styles.userContact}>{item.user.phoneNumber}</Text> : null}
              </View>
              <View style={[styles.badge, item.registrationStatus === "confirmed" ? styles.confirmedBadge : styles.cancelledBadge]}>
                <Text style={[styles.badgeText, item.registrationStatus === "confirmed" ? styles.confirmedText : styles.cancelledText]}>
                  {item.registrationStatus === "confirmed" ? "Confirmed" : "Cancelled"}
                </Text>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="people-outline" size={48} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>No registrations yet</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAFAFA" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 16, gap: 12 },
  backBtn: { width: 40, height: 40, justifyContent: "center" },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 20, color: "#000" },
  headerCount: { fontFamily: "Inter_400Regular", fontSize: 13, color: "#9CA3AF" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  list: { paddingHorizontal: 16, gap: 8 },
  regCard: {
    backgroundColor: "#fff", borderRadius: 14, padding: 14,
    flexDirection: "row", alignItems: "center", gap: 12,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
  },
  avatar: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: "#EDE9FE",
    alignItems: "center", justifyContent: "center",
  },
  avatarText: { fontFamily: "Inter_700Bold", fontSize: 16, color: "#7C3AED" },
  userInfo: { flex: 1 },
  userName: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: "#000" },
  userContact: { fontFamily: "Inter_400Regular", fontSize: 12, color: "#9CA3AF", marginTop: 1 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  confirmedBadge: { backgroundColor: "#ECFDF5" },
  cancelledBadge: { backgroundColor: "#FEF2F2" },
  badgeText: { fontFamily: "Inter_500Medium", fontSize: 11 },
  confirmedText: { color: "#10B981" },
  cancelledText: { color: "#EF4444" },
  empty: { alignItems: "center", paddingTop: 80, gap: 8 },
  emptyTitle: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: "#374151" },
});
