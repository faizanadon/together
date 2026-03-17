import React from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Platform, Linking
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { api } from "@/lib/api";
import { WebView } from "react-native-webview";
import Colors from "@/constants/colors";

const C = Colors.light;

interface Session {
  id: string;
  title: string;
  description?: string;
  videoUrl: string;
  thumbnailUrl?: string;
  linkedEvent?: { id: string; title: string } | null;
  createdAt: string;
}

function getEmbedUrl(url: string): string | null {
  // YouTube
  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/);
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1`;
  // Vimeo
  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`;
  return null;
}

export default function SessionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const { data: session, isLoading } = useQuery({
    queryKey: ["session", id],
    queryFn: () => api.get<Session>(`/sessions/${id}`),
  });

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  }
  if (!session) return null;

  const embedUrl = getEmbedUrl(session.videoUrl);

  return (
    <View style={styles.container}>
      <TouchableOpacity style={[styles.backFab, { top: topInset + 8 }]} onPress={() => router.back()} activeOpacity={0.85}>
        <Ionicons name="arrow-back" size={20} color="#000" />
      </TouchableOpacity>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }} showsVerticalScrollIndicator={false}>
        <View style={styles.videoContainer}>
          {embedUrl && Platform.OS !== "web" ? (
            <WebView
              source={{ uri: embedUrl }}
              style={styles.webview}
              allowsFullscreenVideo
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction={false}
            />
          ) : (
            <TouchableOpacity style={styles.videoFallback} onPress={() => Linking.openURL(session.videoUrl)} activeOpacity={0.85}>
              <Ionicons name="play-circle" size={56} color="#7C3AED" />
              <Text style={styles.videoFallbackText}>Open in Browser</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.content}>
          <Text style={styles.title}>{session.title}</Text>
          {session.linkedEvent ? (
            <TouchableOpacity style={styles.eventTag} onPress={() => router.push(`/event/${session.linkedEvent!.id}` as any)}>
              <Ionicons name="calendar" size={13} color="#7C3AED" />
              <Text style={styles.eventTagText}>{session.linkedEvent.title}</Text>
              <Feather name="chevron-right" size={12} color="#7C3AED" />
            </TouchableOpacity>
          ) : null}
          {session.description ? (
            <>
              <Text style={styles.sectionTitle}>About this session</Text>
              <Text style={styles.description}>{session.description}</Text>
            </>
          ) : null}

          <TouchableOpacity style={styles.openBtn} onPress={() => Linking.openURL(session.videoUrl)} activeOpacity={0.85}>
            <Feather name="external-link" size={16} color="#000" />
            <Text style={styles.openBtnText}>Open original link</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  backFab: {
    position: "absolute", left: 16, zIndex: 10, width: 40, height: 40, borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.9)",
    alignItems: "center", justifyContent: "center",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 6, elevation: 3,
  },
  videoContainer: { height: 240, backgroundColor: "#000" },
  webview: { flex: 1 },
  videoFallback: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#1C1C1E", gap: 12 },
  videoFallbackText: { fontFamily: "Inter_500Medium", fontSize: 15, color: "#fff" },
  content: { padding: 20 },
  title: { fontFamily: "Inter_700Bold", fontSize: 22, color: "#000", letterSpacing: -0.5, lineHeight: 28, marginBottom: 12 },
  eventTag: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "#EDE9FE", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7,
    alignSelf: "flex-start", marginBottom: 16,
  },
  eventTagText: { fontFamily: "Inter_500Medium", fontSize: 13, color: "#7C3AED" },
  sectionTitle: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: "#000", marginBottom: 8 },
  description: { fontFamily: "Inter_400Regular", fontSize: 14, color: "#4B5563", lineHeight: 22, marginBottom: 20 },
  openBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "#F9FAFB", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12,
    alignSelf: "flex-start",
    borderWidth: 1, borderColor: "#E5E7EB",
  },
  openBtnText: { fontFamily: "Inter_500Medium", fontSize: 14, color: "#000" },
});
