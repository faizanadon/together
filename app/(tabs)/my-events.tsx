import React, { useState } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, ActivityIndicator, Platform
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import Colors from "@/constants/colors";

const C = Colors.light;

interface Reg {
  id: string;
  eventId: string;
  registrationStatus: "confirmed" | "cancelled";
  createdAt: string;
  event: {
    id: string;
    title: string;
    subtitle?: string;
    eventDate: string;
    startTime: string;
    location?: string;
    onlineLink?: string;
    status: string;
  };
}

export default function MyEventsScreen() {
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const { data: registrations, isLoading, refetch } = useQuery({
    queryKey: ["my-registrations"],
    queryFn: () => api.get<Reg[]>("/registrations", token ?? undefined),
    enabled: !!token,
  });

  async function onRefresh() {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }

  function formatDate(dateStr: string) {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  }

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Events</Text>
        <Text style={styles.headerSubtitle}>Your registered events</Text>
      </View>

      {isLoading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={C.primary} /></View>
      ) : (
        <FlatList
          data={registrations ?? []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} onPress={() => router.push(`/event/${item.event.id}` as any)} activeOpacity={0.92}>
              <View style={styles.cardLeft}>
                <View style={styles.dateBox}>
                  <Text style={styles.dateBoxDay}>
                    {new Date(item.event.eventDate).toLocaleDateString("en-US", { weekday: "short" })}
                  </Text>
                  <Text style={styles.dateBoxNum}>
                    {new Date(item.event.eventDate).toLocaleDateString("en-US", { day: "numeric" })}
                  </Text>
                  <Text style={styles.dateBoxMonth}>
                    {new Date(item.event.eventDate).toLocaleDateString("en-US", { month: "short" })}
                  </Text>
                </View>
              </View>
              <View style={styles.cardContent}>
                <Text style={styles.cardTitle} numberOfLines={2}>{item.event.title}</Text>
                <View style={styles.metaRow}>
                  <Feather name="clock" size={12} color={C.textSecondary} />
                  <Text style={styles.metaText}>{item.event.startTime}</Text>
                </View>
                {item.event.location ? (
                  <View style={styles.metaRow}>
                    <Feather name="map-pin" size={12} color={C.textSecondary} />
                    <Text style={styles.metaText}>{item.event.location}</Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.statusBadge}>
                <View style={[styles.dot, { backgroundColor: item.registrationStatus === "confirmed" ? "#10B981" : "#EF4444" }]} />
                <Text style={[styles.statusText, { color: item.registrationStatus === "confirmed" ? "#10B981" : "#EF4444" }]}>
                  {item.registrationStatus === "confirmed" ? "Confirmed" : "Cancelled"}
                </Text>
              </View>
            </TouchableOpacity>
          )}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 90 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="calendar-outline" size={48} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>No registrations yet</Text>
              <Text style={styles.emptySubtitle}>Register for events to see them here</Text>
              <TouchableOpacity style={styles.browseBtn} onPress={() => router.push("/(tabs)" as any)}>
                <Text style={styles.browseBtnText}>Browse Events</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAFAFA" },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 24, color: "#000", letterSpacing: -0.5 },
  headerSubtitle: { fontFamily: "Inter_400Regular", fontSize: 13, color: C.textSecondary, marginTop: 2 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  list: { paddingHorizontal: 16, gap: 10 },
  card: {
    backgroundColor: "#fff", borderRadius: 16, padding: 14,
    flexDirection: "row", alignItems: "center", gap: 12,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  cardLeft: {},
  dateBox: {
    width: 52, alignItems: "center", backgroundColor: "#EDE9FE",
    borderRadius: 12, paddingVertical: 8,
  },
  dateBoxDay: { fontFamily: "Inter_500Medium", fontSize: 10, color: "#7C3AED" },
  dateBoxNum: { fontFamily: "Inter_700Bold", fontSize: 18, color: "#000" },
  dateBoxMonth: { fontFamily: "Inter_400Regular", fontSize: 10, color: "#6B7280" },
  cardContent: { flex: 1 },
  cardTitle: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: "#000", lineHeight: 19, marginBottom: 4 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  metaText: { fontFamily: "Inter_400Regular", fontSize: 12, color: C.textSecondary },
  statusBadge: { alignItems: "center", gap: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontFamily: "Inter_500Medium", fontSize: 10 },
  empty: { alignItems: "center", paddingTop: 80, gap: 8 },
  emptyTitle: { fontFamily: "Inter_600SemiBold", fontSize: 17, color: "#374151" },
  emptySubtitle: { fontFamily: "Inter_400Regular", fontSize: 13, color: "#9CA3AF" },
  browseBtn: {
    backgroundColor: "#000", borderRadius: 100,
    paddingHorizontal: 24, paddingVertical: 12, marginTop: 8,
  },
  browseBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: "#fff" },
});
