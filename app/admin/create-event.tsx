import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, ActivityIndicator, Alert, Platform
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import Colors from "@/constants/colors";

const C = Colors.light;

function Field({ label, value, onChangeText, placeholder, multiline, keyboardType }: any) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.inputMulti]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        multiline={multiline}
        numberOfLines={multiline ? 4 : 1}
        keyboardType={keyboardType ?? "default"}
        textAlignVertical={multiline ? "top" : undefined}
      />
    </View>
  );
}

export default function CreateEventScreen() {
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [description, setDescription] = useState("");
  const [speakerName, setSpeakerName] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [location, setLocation] = useState("");
  const [onlineLink, setOnlineLink] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [maxSeats, setMaxSeats] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("draft");

  const mutation = useMutation({
    mutationFn: () => api.post("/events", {
      title, subtitle: subtitle || null, description: description || null,
      speakerName: speakerName || null, eventDate, startTime, endTime: endTime || null,
      location: location || null, onlineLink: onlineLink || null, coverImage: coverImage || null,
      maxSeats: maxSeats ? parseInt(maxSeats) : null, status,
    }, token ?? undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-events-all"] });
      queryClient.invalidateQueries({ queryKey: ["events"] });
      Alert.alert("Success", "Event created!");
      router.back();
    },
    onError: (e: any) => Alert.alert("Error", e.message),
  });

  function handleSave() {
    if (!title || !eventDate || !startTime) {
      Alert.alert("Required", "Title, date and start time are required");
      return;
    }
    mutation.mutate();
  }

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create Event</Text>
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={mutation.isPending}>
          {mutation.isPending ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.saveBtnText}>Save</Text>}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]} showsVerticalScrollIndicator={false}>
        <Field label="Title *" value={title} onChangeText={setTitle} placeholder="Event title" />
        <Field label="Subtitle" value={subtitle} onChangeText={setSubtitle} placeholder="Short description" />
        <Field label="Description" value={description} onChangeText={setDescription} placeholder="Full event details..." multiline />
        <Field label="Speaker Name" value={speakerName} onChangeText={setSpeakerName} placeholder="Speaker name" />
        <Field label="Date * (YYYY-MM-DD)" value={eventDate} onChangeText={setEventDate} placeholder="2025-06-15" />
        <Field label="Start Time *" value={startTime} onChangeText={setStartTime} placeholder="10:00 AM" />
        <Field label="End Time" value={endTime} onChangeText={setEndTime} placeholder="12:00 PM" />
        <Field label="Location" value={location} onChangeText={setLocation} placeholder="Venue or address" />
        <Field label="Online Link" value={onlineLink} onChangeText={setOnlineLink} placeholder="https://..." />
        <Field label="Cover Image URL" value={coverImage} onChangeText={setCoverImage} placeholder="https://..." />
        <Field label="Max Seats" value={maxSeats} onChangeText={setMaxSeats} placeholder="100" keyboardType="number-pad" />

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Status</Text>
          <View style={styles.statusRow}>
            {(["draft", "published"] as const).map(s => (
              <TouchableOpacity key={s} style={[styles.statusBtn, status === s && styles.statusBtnActive]} onPress={() => setStatus(s)}>
                <Text style={[styles.statusBtnText, status === s && styles.statusBtnTextActive]}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>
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
    fontFamily: "Inter_400Regular", fontSize: 14, color: "#000",
    backgroundColor: "#FAFAFA",
  },
  inputMulti: { height: 100 },
  statusRow: { flexDirection: "row", gap: 10 },
  statusBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 100, borderWidth: 1.5, borderColor: "#E5E7EB" },
  statusBtnActive: { backgroundColor: "#000", borderColor: "#000" },
  statusBtnText: { fontFamily: "Inter_500Medium", fontSize: 14, color: "#6B7280" },
  statusBtnTextActive: { color: "#fff" },
});
