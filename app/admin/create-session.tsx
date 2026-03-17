import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, ActivityIndicator, Alert, Platform
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

export default function CreateSessionScreen() {
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [linkedEventId, setLinkedEventId] = useState("");

  const { data: events } = useQuery({
    queryKey: ["events-for-link"],
    queryFn: () => api.get<any[]>("/events", token ?? undefined),
    enabled: !!token,
  });

  const mutation = useMutation({
    mutationFn: () => api.post("/sessions", {
      title, description: description || null, videoUrl,
      thumbnailUrl: thumbnailUrl || null, linkedEventId: linkedEventId || null,
    }, token ?? undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-sessions-all"] });
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
      Alert.alert("Success", "Session added!");
      router.back();
    },
    onError: (e: any) => Alert.alert("Error", e.message),
  });

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Session</Text>
        <TouchableOpacity style={styles.saveBtn} onPress={() => {
          if (!title || !videoUrl) { Alert.alert("Required", "Title and video URL required"); return; }
          mutation.mutate();
        }} disabled={mutation.isPending}>
          {mutation.isPending ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.saveBtnText}>Save</Text>}
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}>
        {[
          { label: "Title *", value: title, set: setTitle, placeholder: "Session title" },
          { label: "Video URL *", value: videoUrl, set: setVideoUrl, placeholder: "https://youtube.com/..." },
          { label: "Thumbnail URL", value: thumbnailUrl, set: setThumbnailUrl, placeholder: "https://..." },
        ].map(f => (
          <View key={f.label} style={styles.field}>
            <Text style={styles.fieldLabel}>{f.label}</Text>
            <TextInput style={styles.input} value={f.value} onChangeText={f.set} placeholder={f.placeholder} />
          </View>
        ))}
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Description</Text>
          <TextInput style={[styles.input, styles.inputMulti]} value={description} onChangeText={setDescription}
            placeholder="What's this session about?" multiline numberOfLines={4} textAlignVertical="top" />
        </View>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Link to Event (optional)</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.eventsScroll}>
            {[{ id: "", title: "None" }, ...(events ?? [])].map(e => (
              <TouchableOpacity key={e.id} style={[styles.eventChip, linkedEventId === e.id && styles.eventChipActive]}
                onPress={() => setLinkedEventId(e.id)}>
                <Text style={[styles.eventChipText, linkedEventId === e.id && styles.eventChipTextActive]}>{e.title}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 16, gap: 12 },
  backBtn: { width: 40, height: 40, justifyContent: "center" },
  headerTitle: { flex: 1, fontFamily: "Inter_700Bold", fontSize: 20, color: "#000" },
  saveBtn: { backgroundColor: "#000", borderRadius: 20, paddingHorizontal: 18, paddingVertical: 8, minWidth: 60, alignItems: "center" },
  saveBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: "#fff" },
  content: { paddingHorizontal: 16, gap: 16 },
  field: { gap: 6 },
  fieldLabel: { fontFamily: "Inter_500Medium", fontSize: 13, color: "#374151" },
  input: {
    borderWidth: 1.5, borderColor: "#E5E7EB", borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12,
    fontFamily: "Inter_400Regular", fontSize: 14, color: "#000", backgroundColor: "#FAFAFA",
  },
  inputMulti: { height: 100 },
  eventsScroll: { marginTop: 4 },
  eventChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 100,
    borderWidth: 1.5, borderColor: "#E5E7EB", marginRight: 8,
  },
  eventChipActive: { backgroundColor: "#000", borderColor: "#000" },
  eventChipText: { fontFamily: "Inter_500Medium", fontSize: 13, color: "#6B7280" },
  eventChipTextActive: { color: "#fff" },
});
