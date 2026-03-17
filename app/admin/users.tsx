import React, { useState } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, ActivityIndicator, Alert, Platform
} from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import Colors from "@/constants/colors";

const C = Colors.light;

interface User {
  id: string;
  fullName: string;
  email?: string;
  phoneNumber?: string;
  role: "participant" | "admin";
  authProvider: string;
  createdAt: string;
}

export default function AdminUsersScreen() {
  const insets = useSafeAreaInsets();
  const { token, user: adminUser } = useAuth();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const { data: users, isLoading, refetch } = useQuery({
    queryKey: ["admin-users-all"],
    queryFn: () => api.get<User[]>("/users", token ?? undefined),
    enabled: !!token,
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, makeAdmin }: { id: string; makeAdmin: boolean }) =>
      api.post(makeAdmin ? `/users/${id}/assign-admin` : `/users/${id}/remove-admin`, {}, token ?? undefined),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-users-all"] }),
    onError: (e: any) => Alert.alert("Error", e.message),
  });

  function toggleRole(user: User) {
    const makeAdmin = user.role !== "admin";
    Alert.alert(
      makeAdmin ? "Assign Admin" : "Remove Admin",
      `${makeAdmin ? "Make" : "Remove admin from"} ${user.fullName}?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Confirm", onPress: () => roleMutation.mutate({ id: user.id, makeAdmin }) },
      ]
    );
  }

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Users</Text>
      </View>

      {isLoading ? <View style={styles.center}><ActivityIndicator size="large" color={C.primary} /></View> : (
        <FlatList
          data={users ?? []}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 20 }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await refetch(); setRefreshing(false); }} />}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{item.fullName.charAt(0)}</Text>
              </View>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{item.fullName}</Text>
                {item.email ? <Text style={styles.userContact}>{item.email}</Text> : null}
                {item.phoneNumber ? <Text style={styles.userContact}>{item.phoneNumber}</Text> : null}
                <View style={styles.metaRow}>
                  <Text style={[styles.roleBadge, item.role === "admin" ? styles.adminBadge : styles.participantBadge]}>
                    {item.role}
                  </Text>
                  <Text style={styles.authLabel}>via {item.authProvider}</Text>
                </View>
              </View>
              {item.id !== adminUser?.id ? (
                <TouchableOpacity style={[styles.roleBtn, item.role === "admin" && styles.roleBtnActive]}
                  onPress={() => toggleRole(item)}>
                  <Feather name={item.role === "admin" ? "shield-off" : "shield"} size={14} color={item.role === "admin" ? "#EF4444" : "#7C3AED"} />
                </TouchableOpacity>
              ) : null}
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="people-outline" size={48} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>No users yet</Text>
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
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  list: { paddingHorizontal: 16, gap: 8 },
  card: {
    backgroundColor: "#fff", borderRadius: 14, padding: 14,
    flexDirection: "row", alignItems: "center", gap: 12,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
  },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#EDE9FE", alignItems: "center", justifyContent: "center" },
  avatarText: { fontFamily: "Inter_700Bold", fontSize: 18, color: "#7C3AED" },
  userInfo: { flex: 1 },
  userName: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: "#000" },
  userContact: { fontFamily: "Inter_400Regular", fontSize: 12, color: "#9CA3AF", marginTop: 1 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  roleBadge: { fontFamily: "Inter_500Medium", fontSize: 11, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  adminBadge: { backgroundColor: "#EDE9FE", color: "#7C3AED" },
  participantBadge: { backgroundColor: "#F3F4F6", color: "#6B7280" },
  authLabel: { fontFamily: "Inter_400Regular", fontSize: 11, color: "#D1D5DB" },
  roleBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: "#EDE9FE", alignItems: "center", justifyContent: "center" },
  roleBtnActive: { backgroundColor: "#FEF2F2" },
  empty: { alignItems: "center", paddingTop: 80, gap: 8 },
  emptyTitle: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: "#374151" },
});
