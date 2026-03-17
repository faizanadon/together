import React, { useState } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, Image, ActivityIndicator, Platform
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { api } from "@/lib/api";
import Colors from "@/constants/colors";

const C = Colors.light;

interface Session {
  id: string;
  title: string;
  description?: string;
  videoUrl: string;
  thumbnailUrl?: string;
  linkedEvent?: { title: string } | null;
  createdAt: string;
}

function SessionCard({ session, onPress }: { session: Session; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.92}>
      <View style={styles.thumbnailContainer}>
        {session.thumbnailUrl ? (
          <Image source={{ uri: session.thumbnailUrl }} style={styles.thumbnail} />
        ) : (
          <View style={[styles.thumbnail, styles.thumbPlaceholder]}>
            <Ionicons name="play-circle" size={40} color="#C4B5FD" />
          </View>
        )}
        <View style={styles.playOverlay}>
          <View style={styles.playBtn}>
            <Ionicons name="play" size={14} color="#fff" />
          </View>
        </View>
      </View>
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle} numberOfLines={2}>{session.title}</Text>
        {session.description ? (
          <Text style={styles.cardDesc} numberOfLines={2}>{session.description}</Text>
        ) : null}
        {session.linkedEvent ? (
          <View style={styles.eventTag}>
            <Ionicons name="calendar" size={11} color="#7C3AED" />
            <Text style={styles.eventTagText}>{session.linkedEvent.title}</Text>
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

export default function SessionsScreen() {
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const { data: sessions, isLoading, refetch } = useQuery({
    queryKey: ["sessions"],
    queryFn: () => api.get<Session[]>("/sessions"),
  });

  async function onRefresh() {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Video Library</Text>
        <Text style={styles.headerSubtitle}>Recorded sessions & replays</Text>
      </View>

      {isLoading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={C.primary} /></View>
      ) : (
        <FlatList
          data={sessions ?? []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <SessionCard session={item} onPress={() => router.push(`/session/${item.id}` as any)} />
          )}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 90 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="play-circle-outline" size={48} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>No recordings yet</Text>
              <Text style={styles.emptySubtitle}>Session recordings will appear here</Text>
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
  list: { paddingHorizontal: 16, gap: 12 },
  card: {
    backgroundColor: "#fff", borderRadius: 20, overflow: "hidden",
    shadowColor: "#000", shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 2,
  },
  thumbnailContainer: { position: "relative" },
  thumbnail: { width: "100%", height: 180 },
  thumbPlaceholder: { backgroundColor: "#EDE9FE", alignItems: "center", justifyContent: "center" },
  playOverlay: {
    position: "absolute", bottom: 10, right: 10,
  },
  playBtn: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(0,0,0,0.7)",
    alignItems: "center", justifyContent: "center",
    paddingLeft: 2,
  },
  cardContent: { padding: 14 },
  cardTitle: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: "#000", lineHeight: 20, marginBottom: 4 },
  cardDesc: { fontFamily: "Inter_400Regular", fontSize: 13, color: C.textSecondary, lineHeight: 18 },
  eventTag: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "#EDE9FE", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4,
    alignSelf: "flex-start", marginTop: 8,
  },
  eventTagText: { fontFamily: "Inter_500Medium", fontSize: 11, color: "#7C3AED" },
  empty: { alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 8 },
  emptyTitle: { fontFamily: "Inter_600SemiBold", fontSize: 17, color: "#374151" },
  emptySubtitle: { fontFamily: "Inter_400Regular", fontSize: 13, color: "#9CA3AF" },
});
