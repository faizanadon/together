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

export default function AdminSessionsScreen() {
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const { data: sessions, isLoading, refetch } = useQuery({
    queryKey: ["admin-sessions-all"],
    queryFn: () => api.get<any[]>("/sessions", token ?? undefined),
    enabled: !!token,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/sessions/${id}`, token ?? undefined),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-sessions-all"] }),
    onError: (e: any) => Alert.alert("Error", e.message),
  });

  function confirmDelete(id: string, title: string) {
    Alert.alert("Delete Session", `Delete "${title}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteMutation.mutate(id) },
    ]);
  }

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Video Library</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => router.push("/admin/create-session" as any)}>
          <Feather name="plus" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {isLoading ? <View style={styles.center}><ActivityIndicator size="large" color={C.primary} /></View> : (
        <FlatList
          data={sessions ?? []}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 20 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await refetch(); setRefreshing(false); }} />}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardContent}>
                <View style={styles.videoIcon}><Ionicons name="play-circle" size={24} color="#7C3AED" /></View>
                <View style={styles.cardText}>
                  <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
                  {item.linkedEvent ? <Text style={styles.cardLink}>{item.linkedEvent.title}</Text> : null}
                </View>
              </View>
              <View style={styles.actions}>
                <TouchableOpacity style={styles.actionBtn} onPress={() => confirmDelete(item.id, item.title)}>
                  <Feather name="trash-2" size={16} color="#EF4444" />
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="play-circle-outline" size={48} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>No sessions yet</Text>
              <TouchableOpacity style={styles.createBtn} onPress={() => router.push("/admin/create-session" as any)}>
                <Text style={styles.createBtnText}>Add Session</Text>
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
  headerTitle: { flex: 1, fontFamily: "Inter_700Bold", fontSize: 22, color: "#000" },
  addBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: "#000", alignItems: "center", justifyContent: "center" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  list: { paddingHorizontal: 16, gap: 10 },
  card: {
    backgroundColor: "#fff", borderRadius: 14, padding: 14,
    flexDirection: "row", alignItems: "center",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
  },
  cardContent: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  videoIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: "#EDE9FE", alignItems: "center", justifyContent: "center" },
  cardText: { flex: 1 },
  cardTitle: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: "#000" },
  cardLink: { fontFamily: "Inter_400Regular", fontSize: 12, color: "#7C3AED", marginTop: 2 },
  actions: { flexDirection: "row", gap: 8 },
  actionBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: "#FEF2F2", alignItems: "center", justifyContent: "center" },
  empty: { alignItems: "center", paddingTop: 80, gap: 8 },
  emptyTitle: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: "#374151" },
  createBtn: { backgroundColor: "#000", borderRadius: 100, paddingHorizontal: 24, paddingVertical: 10, marginTop: 8 },
  createBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: "#fff" },
});
