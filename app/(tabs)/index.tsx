import React, { useState } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, Image, ActivityIndicator
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import Colors from "@/constants/colors";

const C = Colors.light;

interface Event {
  id: string;
  title: string;
  subtitle?: string;
  speakerName?: string;
  eventDate: string;
  startTime: string;
  endTime?: string;
  location?: string;
  onlineLink?: string;
  coverImage?: string;
  maxSeats?: number;
  registeredCount: number;
  status: "draft" | "published" | "closed";
}

function EventCard({ event, onPress }: { event: Event; onPress: () => void }) {
  const spotsLeft = event.maxSeats ? event.maxSeats - event.registeredCount : null;
  const isFull = spotsLeft !== null && spotsLeft <= 0;
  const isClosed = event.status === "closed";

  const date = new Date(event.eventDate);
  const dateStr = date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const dayStr = date.toLocaleDateString("en-US", { weekday: "short" });

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.92}>
      {event.coverImage ? (
        <Image source={{ uri: event.coverImage }} style={styles.cardImage} />
      ) : (
        <View style={[styles.cardImage, styles.cardImagePlaceholder]}>
          <Ionicons name="calendar" size={32} color="#C4B5FD" />
        </View>
      )}
      <View style={styles.cardContent}>
        <View style={styles.cardDateBadge}>
          <Text style={styles.cardDateDay}>{dayStr}</Text>
          <Text style={styles.cardDateNum}>{dateStr}</Text>
        </View>
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle} numberOfLines={2}>{event.title}</Text>
          {event.speakerName ? (
            <Text style={styles.cardSpeaker}>{event.speakerName}</Text>
          ) : null}
          <View style={styles.cardMeta}>
            <Feather name="clock" size={12} color={C.textSecondary} />
            <Text style={styles.cardMetaText}>{event.startTime}</Text>
            {event.location ? (
              <>
                <Feather name="map-pin" size={12} color={C.textSecondary} style={{ marginLeft: 8 }} />
                <Text style={styles.cardMetaText} numberOfLines={1}>{event.location}</Text>
              </>
            ) : event.onlineLink ? (
              <>
                <Feather name="video" size={12} color={C.textSecondary} style={{ marginLeft: 8 }} />
                <Text style={styles.cardMetaText}>Online</Text>
              </>
            ) : null}
          </View>
        </View>
        <View style={styles.cardRight}>
          {isClosed || isFull ? (
            <View style={styles.closedBadge}><Text style={styles.closedBadgeText}>Closed</Text></View>
          ) : spotsLeft !== null ? (
            <View style={styles.spotsBadge}>
              <Text style={styles.spotsBadgeText}>{spotsLeft} left</Text>
            </View>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const { data: events, isLoading, refetch } = useQuery({
    queryKey: ["events", "published"],
    queryFn: () => api.get<Event[]>("/events?status=published"),
  });

  async function onRefresh() {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }

  const topInset = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {user?.fullName?.split(" ")[0]} 👋</Text>
          <Text style={styles.headerTitle}>Upcoming Events</Text>
        </View>
        <TouchableOpacity style={styles.notifBtn}>
          <Feather name="bell" size={20} color="#000" />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={C.primary} />
        </View>
      ) : (
        <FlatList
          data={events ?? []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <EventCard event={item} onPress={() => router.push(`/event/${item.id}` as any)} />
          )}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 90 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="calendar-outline" size={48} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>No upcoming events</Text>
              <Text style={styles.emptySubtitle}>Check back soon for new events</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

import { Platform } from "react-native";

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAFAFA" },
  header: {
    flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between",
    paddingHorizontal: 20, paddingBottom: 16,
  },
  greeting: { fontFamily: "Inter_400Regular", fontSize: 13, color: C.textSecondary },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 24, color: "#000", letterSpacing: -0.5 },
  notifBtn: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: "#fff",
    alignItems: "center", justifyContent: "center",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  list: { paddingHorizontal: 16, paddingTop: 4, gap: 12 },
  card: {
    backgroundColor: "#fff", borderRadius: 20, overflow: "hidden",
    shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 3,
  },
  cardImage: { width: "100%", height: 160 },
  cardImagePlaceholder: { backgroundColor: "#EDE9FE", alignItems: "center", justifyContent: "center" },
  cardContent: { flexDirection: "row", padding: 14, gap: 12, alignItems: "flex-start" },
  cardDateBadge: {
    width: 48, alignItems: "center", backgroundColor: "#F9FAFB",
    borderRadius: 12, paddingVertical: 8,
  },
  cardDateDay: { fontFamily: "Inter_500Medium", fontSize: 11, color: "#7C3AED" },
  cardDateNum: { fontFamily: "Inter_700Bold", fontSize: 16, color: "#000" },
  cardInfo: { flex: 1 },
  cardTitle: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: "#000", lineHeight: 20 },
  cardSpeaker: { fontFamily: "Inter_400Regular", fontSize: 12, color: "#7C3AED", marginTop: 2 },
  cardMeta: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6 },
  cardMetaText: { fontFamily: "Inter_400Regular", fontSize: 12, color: C.textSecondary, flexShrink: 1 },
  cardRight: { alignItems: "flex-end" },
  closedBadge: { backgroundColor: "#FEF2F2", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  closedBadgeText: { fontFamily: "Inter_500Medium", fontSize: 11, color: "#EF4444" },
  spotsBadge: { backgroundColor: "#ECFDF5", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  spotsBadgeText: { fontFamily: "Inter_500Medium", fontSize: 11, color: "#10B981" },
  empty: { alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 8 },
  emptyTitle: { fontFamily: "Inter_600SemiBold", fontSize: 17, color: "#374151" },
  emptySubtitle: { fontFamily: "Inter_400Regular", fontSize: 13, color: "#9CA3AF" },
});
