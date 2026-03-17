import React, { useState } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, ActivityIndicator, Alert, Platform
} from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import Colors from "@/constants/colors";

const C = Colors.light;

export default function AdminEventsScreen() {
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const { data: events, isLoading, refetch } = useQuery({
    queryKey: ["admin-events-all"],
    queryFn: () => api.get<any[]>("/events", token ?? undefined),
    enabled: !!token,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.put(`/events/${id}`, { status }, token ?? undefined),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-events-all"] }),
    onError: (e: any) => Alert.alert("Error", e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/events/${id}`, token ?? undefined),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-events-all"] }),
    onError: (e: any) => Alert.alert("Error", e.message),
  });

  function confirmDelete(id: string, title: string) {
    Alert.alert("Delete Event", `Delete "${title}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteMutation.mutate(id) },
    ]);
  }

  function cycleStatus(event: any) {
    const next = event.status === "draft" ? "published" : event.status === "published" ? "closed" : "draft";
    Alert.alert("Change Status", `Change to "${next}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Confirm", onPress: () => statusMutation.mutate({ id: event.id, status: next }) },
    ]);
  }

  const statusColor = (s: string) => s === "published" ? "#10B981" : s === "closed" ? "#EF4444" : "#9CA3AF";

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Events</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => router.push("/admin/create-event" as any)}>
          <Feather name="plus" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {isLoading ? <View style={styles.center}><ActivityIndicator size="large" color={C.primary} /></View> : (
        <FlatList
          data={events ?? []}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 20 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await refetch(); setRefreshing(false); }} />}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.cardInfo}>
                  <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
                  <Text style={styles.cardDate}>{item.eventDate} · {item.startTime}</Text>
                  <Text style={styles.cardCount}>{item.registeredCount} registered</Text>
                </View>
                <TouchableOpacity style={[styles.statusPill, { backgroundColor: statusColor(item.status) + "20" }]} onPress={() => cycleStatus(item)}>
                  <View style={[styles.statusDot, { backgroundColor: statusColor(item.status) }]} />
                  <Text style={[styles.statusText, { color: statusColor(item.status) }]}>{item.status}</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.cardActions}>
                <TouchableOpacity style={styles.actionBtn} onPress={() => router.push(`/admin/event/${item.id}` as any)}>
                  <Feather name="users" size={14} color="#7C3AED" />
                  <Text style={[styles.actionText, { color: "#7C3AED" }]}>Registrations</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn} onPress={() => router.push({ pathname: "/admin/create-event", params: { editId: item.id } } as any)}>
                  <Feather name="edit-2" size={14} color="#6B7280" />
                  <Text style={styles.actionText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn} onPress={() => confirmDelete(item.id, item.title)}>
                  <Feather name="trash-2" size={14} color="#EF4444" />
                  <Text style={[styles.actionText, { color: "#EF4444" }]}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="calendar-outline" size={48} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>No events yet</Text>
              <TouchableOpacity style={styles.createBtn} onPress={() => router.push("/admin/create-event" as any)}>
                <Text style={styles.createBtnText}>Create Event</Text>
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
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 16, gap: 12 },
  backBtn: { width: 40, height: 40, justifyContent: "center" },
  headerTitle: { flex: 1, fontFamily: "Inter_700Bold", fontSize: 22, color: "#000", letterSpacing: -0.5 },
  addBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: "#000", alignItems: "center", justifyContent: "center" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  list: { paddingHorizontal: 16, gap: 10 },
  card: {
    backgroundColor: "#fff", borderRadius: 16, padding: 14,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 12 },
  cardInfo: { flex: 1 },
  cardTitle: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: "#000", lineHeight: 19 },
  cardDate: { fontFamily: "Inter_400Regular", fontSize: 12, color: "#9CA3AF", marginTop: 3 },
  cardCount: { fontFamily: "Inter_400Regular", fontSize: 12, color: "#6B7280", marginTop: 2 },
  statusPill: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontFamily: "Inter_500Medium", fontSize: 11 },
  cardActions: { flexDirection: "row", gap: 4, borderTopWidth: 1, borderTopColor: "#F3F4F6", paddingTop: 10 },
  actionBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, paddingVertical: 6 },
  actionText: { fontFamily: "Inter_500Medium", fontSize: 12, color: "#6B7280" },
  empty: { alignItems: "center", paddingTop: 80, gap: 8 },
  emptyTitle: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: "#374151" },
  createBtn: { backgroundColor: "#000", borderRadius: 100, paddingHorizontal: 24, paddingVertical: 10, marginTop: 8 },
  createBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: "#fff" },
});
