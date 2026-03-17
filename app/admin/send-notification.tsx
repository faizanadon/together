import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, ActivityIndicator, Alert, Platform
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

type TargetType = "all" | "participants" | "event";

export default function SendNotificationScreen() {
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [targetType, setTargetType] = useState<TargetType>("all");

  const mutation = useMutation({
    mutationFn: () => api.post<{ message: string; stats: { total: number; sent: number; errors: number } }>(
      "/notifications/send", { title, body, targetType }, token ?? undefined
    ),
    onSuccess: (data) => {
      const { total, sent, errors } = data.stats ?? { total: 0, sent: 0, errors: 0 };
      const msg = total === 0
        ? "No devices with notifications enabled yet. Once users install the app build and allow notifications, they'll receive future messages."
        : `Delivered to ${sent} of ${total} device${total !== 1 ? "s" : ""}${errors > 0 ? ` (${errors} failed)` : ""}.`;
      Alert.alert("Notification Sent", msg, [{ text: "OK", onPress: () => router.back() }]);
    },
    onError: (e: any) => Alert.alert("Error", e.message),
  });

  const targets: { value: TargetType; label: string; desc: string }[] = [
    { value: "all", label: "Everyone", desc: "All users" },
    { value: "participants", label: "Participants", desc: "Non-admin users" },
  ];

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Send Notification</Text>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Title *</Text>
          <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="Notification title" />
        </View>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Message *</Text>
          <TextInput style={[styles.input, styles.inputMulti]} value={body} onChangeText={setBody}
            placeholder="Your message here..." multiline numberOfLines={5} textAlignVertical="top" />
        </View>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Send to</Text>
          <View style={styles.targetOptions}>
            {targets.map(t => (
              <TouchableOpacity key={t.value}
                style={[styles.targetOption, targetType === t.value && styles.targetOptionActive]}
                onPress={() => setTargetType(t.value)}>
                <Text style={[styles.targetLabel, targetType === t.value && styles.targetLabelActive]}>{t.label}</Text>
                <Text style={[styles.targetDesc, targetType === t.value && styles.targetDescActive]}>{t.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.previewCard}>
          <Text style={styles.previewLabel}>Preview</Text>
          <View style={styles.previewNotif}>
            <View style={styles.previewAppIcon}><Text style={styles.previewAppIconText}>T</Text></View>
            <View style={styles.previewContent}>
              <Text style={styles.previewTitle}>{title || "Notification title"}</Text>
              <Text style={styles.previewBody}>{body || "Your message here..."}</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity style={styles.sendBtn} onPress={() => {
          if (!title || !body) { Alert.alert("Required", "Title and message required"); return; }
          mutation.mutate();
        }} disabled={mutation.isPending} activeOpacity={0.85}>
          {mutation.isPending ? <ActivityIndicator color="#fff" /> : (
            <><Ionicons name="send" size={18} color="#fff" /><Text style={styles.sendBtnText}>Send Notification</Text></>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 16, gap: 12 },
  backBtn: { width: 40, height: 40, justifyContent: "center" },
  headerTitle: { flex: 1, fontFamily: "Inter_700Bold", fontSize: 20, color: "#000" },
  content: { paddingHorizontal: 16, gap: 20 },
  field: { gap: 8 },
  fieldLabel: { fontFamily: "Inter_500Medium", fontSize: 13, color: "#374151" },
  input: {
    borderWidth: 1.5, borderColor: "#E5E7EB", borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12,
    fontFamily: "Inter_400Regular", fontSize: 14, color: "#000", backgroundColor: "#FAFAFA",
  },
  inputMulti: { height: 120 },
  targetOptions: { flexDirection: "row", gap: 10 },
  targetOption: {
    flex: 1, backgroundColor: "#F9FAFB", borderRadius: 14, padding: 14,
    borderWidth: 1.5, borderColor: "#E5E7EB", alignItems: "center",
  },
  targetOptionActive: { backgroundColor: "#000", borderColor: "#000" },
  targetLabel: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: "#374151" },
  targetLabelActive: { color: "#fff" },
  targetDesc: { fontFamily: "Inter_400Regular", fontSize: 11, color: "#9CA3AF", marginTop: 2 },
  targetDescActive: { color: "rgba(255,255,255,0.7)" },
  previewCard: { backgroundColor: "#F9FAFB", borderRadius: 16, padding: 16, gap: 10 },
  previewLabel: { fontFamily: "Inter_500Medium", fontSize: 12, color: "#9CA3AF", letterSpacing: 0.5 },
  previewNotif: {
    backgroundColor: "#fff", borderRadius: 14, padding: 14,
    flexDirection: "row", gap: 10, alignItems: "flex-start",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 1,
  },
  previewAppIcon: { width: 36, height: 36, borderRadius: 8, backgroundColor: "#000", alignItems: "center", justifyContent: "center" },
  previewAppIconText: { fontFamily: "Inter_700Bold", fontSize: 16, color: "#fff" },
  previewContent: { flex: 1 },
  previewTitle: { fontFamily: "Inter_600SemiBold", fontSize: 13, color: "#000" },
  previewBody: { fontFamily: "Inter_400Regular", fontSize: 12, color: "#6B7280", marginTop: 2 },
  sendBtn: {
    backgroundColor: "#000", borderRadius: 100, paddingVertical: 18,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 10, elevation: 3,
  },
  sendBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: "#fff" },
});
