import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, Image, Linking, Platform
} from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";

const C = Colors.light;

interface Event {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  speakerName?: string;
  eventDate: string;
  startTime: string;
  endTime?: string;
  location?: string;
  onlineLink?: string;
  coverImage?: string;
  maxSeats?: number;
  registeredCount: number;
  registrationDeadline?: string;
  status: "draft" | "published" | "closed";
}

interface Registration {
  id: string;
  eventId: string;
  registrationStatus: "confirmed" | "cancelled";
}

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { token, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const { data: event, isLoading } = useQuery({
    queryKey: ["event", id],
    queryFn: () => api.get<Event>(`/events/${id}`),
  });

  const { data: myRegistrations } = useQuery({
    queryKey: ["my-registrations"],
    queryFn: () => api.get<Registration[]>("/registrations", token ?? undefined),
    enabled: !!token,
  });

  const myReg = myRegistrations?.find(r => r.eventId === id && r.registrationStatus === "confirmed");

  const registerMutation = useMutation({
    mutationFn: () => api.post("/registrations", { eventId: id }, token ?? undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-registrations"] });
      queryClient.invalidateQueries({ queryKey: ["event", id] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Registered!", "You're confirmed for this event.");
    },
    onError: (e: any) => Alert.alert("Error", e.message),
  });

  const cancelMutation = useMutation({
    mutationFn: () => api.delete(`/registrations/${myReg!.id}`, token ?? undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-registrations"] });
      queryClient.invalidateQueries({ queryKey: ["event", id] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    },
    onError: (e: any) => Alert.alert("Error", e.message),
  });

  function handleRegister() {
    if (!isAuthenticated) { router.push("/auth"); return; }
    if (myReg) {
      Alert.alert("Cancel Registration?", "Are you sure?", [
        { text: "Keep it", style: "cancel" },
        { text: "Cancel Registration", style: "destructive", onPress: () => cancelMutation.mutate() },
      ]);
    } else {
      registerMutation.mutate();
    }
  }

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  }

  if (!event) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>Event not found</Text>
      </View>
    );
  }

  const spotsLeft = event.maxSeats ? event.maxSeats - event.registeredCount : null;
  const isFull = spotsLeft !== null && spotsLeft <= 0;
  const canRegister = event.status === "published" && !isFull;
  const formattedDate = new Date(event.eventDate).toLocaleDateString("en-US", {
    weekday: "long", year: "numeric", month: "long", day: "numeric"
  });

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        showsVerticalScrollIndicator={false}
      >
        {event.coverImage ? (
          <Image source={{ uri: event.coverImage }} style={styles.heroImage} />
        ) : (
          <View style={[styles.heroImage, styles.heroPlaceholder]}>
            <Ionicons name="calendar" size={48} color="#C4B5FD" />
          </View>
        )}

        <TouchableOpacity style={[styles.backFab, { top: topInset + 8 }]} onPress={() => router.back()} activeOpacity={0.85}>
          <Ionicons name="arrow-back" size={20} color="#000" />
        </TouchableOpacity>

        <View style={styles.content}>
          <View style={styles.statusRow}>
            <View style={[styles.statusBadge, event.status === "published" ? styles.publishedBadge : event.status === "closed" ? styles.closedBadge : styles.draftBadge]}>
              <Text style={[styles.statusText, event.status === "published" ? styles.publishedText : event.status === "closed" ? styles.closedText : styles.draftText]}>
                {event.status === "published" ? "Open" : event.status === "closed" ? "Closed" : "Draft"}
              </Text>
            </View>
            {spotsLeft !== null && spotsLeft > 0 ? (
              <Text style={styles.spotsText}>{spotsLeft} spots left</Text>
            ) : isFull ? (
              <Text style={[styles.spotsText, { color: "#EF4444" }]}>Full</Text>
            ) : null}
          </View>

          <Text style={styles.title}>{event.title}</Text>
          {event.subtitle ? <Text style={styles.subtitle}>{event.subtitle}</Text> : null}

          {event.speakerName ? (
            <View style={styles.speakerRow}>
              <View style={styles.speakerAvatar}>
                <Text style={styles.speakerAvatarText}>{event.speakerName.charAt(0)}</Text>
              </View>
              <View>
                <Text style={styles.speakerLabel}>Speaker</Text>
                <Text style={styles.speakerName}>{event.speakerName}</Text>
              </View>
            </View>
          ) : null}

          <View style={styles.infoGrid}>
            <View style={styles.infoItem}>
              <View style={styles.infoIcon}><Feather name="calendar" size={16} color="#7C3AED" /></View>
              <View>
                <Text style={styles.infoLabel}>Date</Text>
                <Text style={styles.infoValue}>{formattedDate}</Text>
              </View>
            </View>
            <View style={styles.infoItem}>
              <View style={styles.infoIcon}><Feather name="clock" size={16} color="#7C3AED" /></View>
              <View>
                <Text style={styles.infoLabel}>Time</Text>
                <Text style={styles.infoValue}>{event.startTime}{event.endTime ? ` - ${event.endTime}` : ""}</Text>
              </View>
            </View>
            {event.location ? (
              <View style={styles.infoItem}>
                <View style={styles.infoIcon}><Feather name="map-pin" size={16} color="#7C3AED" /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.infoLabel}>Location</Text>
                  <Text style={styles.infoValue}>{event.location}</Text>
                </View>
              </View>
            ) : null}
            {event.onlineLink ? (
              <TouchableOpacity style={styles.infoItem} onPress={() => Linking.openURL(event.onlineLink!)}>
                <View style={styles.infoIcon}><Feather name="video" size={16} color="#7C3AED" /></View>
                <View>
                  <Text style={styles.infoLabel}>Online</Text>
                  <Text style={[styles.infoValue, styles.link]}>Join Link</Text>
                </View>
              </TouchableOpacity>
            ) : null}
            {event.maxSeats ? (
              <View style={styles.infoItem}>
                <View style={styles.infoIcon}><Feather name="users" size={16} color="#7C3AED" /></View>
                <View>
                  <Text style={styles.infoLabel}>Capacity</Text>
                  <Text style={styles.infoValue}>{event.registeredCount}/{event.maxSeats} registered</Text>
                </View>
              </View>
            ) : null}
          </View>

          {event.description ? (
            <View style={styles.descSection}>
              <Text style={styles.sectionTitle}>About this event</Text>
              <Text style={styles.description}>{event.description}</Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        {myReg ? (
          <View style={styles.registeredBanner}>
            <Ionicons name="checkmark-circle" size={20} color="#10B981" />
            <Text style={styles.registeredText}>You're registered!</Text>
            <TouchableOpacity onPress={handleRegister} style={styles.cancelBtn}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.registerBtn, (!canRegister || !isAuthenticated) && styles.registerBtnDisabled]}
            onPress={handleRegister}
            activeOpacity={0.85}
            disabled={registerMutation.isPending || cancelMutation.isPending || event.status === "closed" || isFull}
          >
            {registerMutation.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.registerBtnText}>
                {!isAuthenticated ? "Login to Register" : isFull ? "Event Full" : event.status === "closed" ? "Registration Closed" : "Register for Event"}
              </Text>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  errorText: { fontFamily: "Inter_400Regular", fontSize: 16, color: C.textSecondary },
  heroImage: { width: "100%", height: 240 },
  heroPlaceholder: { backgroundColor: "#EDE9FE", alignItems: "center", justifyContent: "center" },
  backFab: {
    position: "absolute", left: 16, width: 40, height: 40, borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.9)",
    alignItems: "center", justifyContent: "center",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 6, elevation: 3,
  },
  content: { padding: 20 },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 },
  statusBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  publishedBadge: { backgroundColor: "#ECFDF5" },
  closedBadge: { backgroundColor: "#FEF2F2" },
  draftBadge: { backgroundColor: "#F3F4F6" },
  statusText: { fontFamily: "Inter_500Medium", fontSize: 12 },
  publishedText: { color: "#10B981" },
  closedText: { color: "#EF4444" },
  draftText: { color: "#9CA3AF" },
  spotsText: { fontFamily: "Inter_500Medium", fontSize: 12, color: "#6B7280" },
  title: { fontFamily: "Inter_700Bold", fontSize: 24, color: "#000", letterSpacing: -0.5, lineHeight: 30, marginBottom: 6 },
  subtitle: { fontFamily: "Inter_400Regular", fontSize: 15, color: "#6B7280", lineHeight: 22, marginBottom: 16 },
  speakerRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "#F9FAFB", borderRadius: 14, padding: 12, marginBottom: 16,
  },
  speakerAvatar: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: "#EDE9FE",
    alignItems: "center", justifyContent: "center",
  },
  speakerAvatarText: { fontFamily: "Inter_700Bold", fontSize: 16, color: "#7C3AED" },
  speakerLabel: { fontFamily: "Inter_400Regular", fontSize: 11, color: "#9CA3AF" },
  speakerName: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: "#000" },
  infoGrid: { gap: 12, marginBottom: 20 },
  infoItem: {
    flexDirection: "row", alignItems: "flex-start", gap: 12,
    backgroundColor: "#F9FAFB", borderRadius: 14, padding: 12,
  },
  infoIcon: { width: 32, height: 32, borderRadius: 8, backgroundColor: "#EDE9FE", alignItems: "center", justifyContent: "center" },
  infoLabel: { fontFamily: "Inter_400Regular", fontSize: 11, color: "#9CA3AF" },
  infoValue: { fontFamily: "Inter_500Medium", fontSize: 13, color: "#000", marginTop: 1 },
  link: { color: "#7C3AED" },
  descSection: { borderTopWidth: 1, borderTopColor: "#F3F4F6", paddingTop: 20 },
  sectionTitle: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: "#000", marginBottom: 10 },
  description: { fontFamily: "Inter_400Regular", fontSize: 14, color: "#4B5563", lineHeight: 22 },
  footer: {
    paddingHorizontal: 16, paddingTop: 12,
    backgroundColor: "#fff",
    borderTopWidth: 1, borderTopColor: "#F3F4F6",
  },
  registerBtn: {
    backgroundColor: "#000", borderRadius: 100,
    paddingVertical: 18, alignItems: "center",
    shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 10, elevation: 3,
  },
  registerBtnDisabled: { backgroundColor: "#D1D5DB" },
  registerBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: "#fff" },
  registeredBanner: {
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: "#ECFDF5", borderRadius: 14, padding: 16,
  },
  registeredText: { flex: 1, fontFamily: "Inter_600SemiBold", fontSize: 14, color: "#065F46" },
  cancelBtn: { backgroundColor: "#fff", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: "#D1D5DB" },
  cancelBtnText: { fontFamily: "Inter_500Medium", fontSize: 12, color: "#374151" },
});
