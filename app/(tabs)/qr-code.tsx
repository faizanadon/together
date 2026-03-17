import React from "react";
import {
  View, Text, StyleSheet, Platform, Share, TouchableOpacity
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import QRCode from "react-native-qrcode-svg";
import { useAuth } from "@/context/AuthContext";
import { Ionicons, Feather } from "@expo/vector-icons";
import Colors from "@/constants/colors";

const C = Colors.light;

export default function QRCodeScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  async function handleShare() {
    try {
      await Share.share({
        message: `My Together.pk ID: ${user?.id}`,
      });
    } catch (e) {}
  }

  if (!user) return null;

  return (
    <View style={[styles.container, { paddingTop: topInset, paddingBottom: bottomInset + 90 }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My QR Code</Text>
        <Text style={styles.headerSubtitle}>Show this at events to check in</Text>
      </View>

      <View style={styles.cardContainer}>
        <View style={styles.card}>
          <View style={styles.avatarSection}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{user.fullName.charAt(0).toUpperCase()}</Text>
            </View>
            <Text style={styles.userName}>{user.fullName}</Text>
            {user.email ? <Text style={styles.userEmail}>{user.email}</Text> : null}
            <View style={styles.roleBadge}>
              <Ionicons name="shield-checkmark" size={12} color="#7C3AED" />
              <Text style={styles.roleText}>Participant</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.qrContainer}>
            <QRCode
              value={user.id}
              size={200}
              color="#000"
              backgroundColor="#fff"
            />
          </View>

          <View style={styles.idContainer}>
            <Text style={styles.idLabel}>Member ID</Text>
            <Text style={styles.idValue}>{user.id.toUpperCase()}</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.shareBtn} onPress={handleShare} activeOpacity={0.85}>
          <Feather name="share-2" size={18} color="#fff" />
          <Text style={styles.shareBtnText}>Share QR Code</Text>
        </TouchableOpacity>

        <View style={styles.infoBox}>
          <Ionicons name="information-circle" size={16} color="#7C3AED" />
          <Text style={styles.infoText}>Admins scan this code to verify your attendance and registration.</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAFAFA" },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 24, color: "#000", letterSpacing: -0.5 },
  headerSubtitle: { fontFamily: "Inter_400Regular", fontSize: 13, color: C.textSecondary, marginTop: 2 },
  cardContainer: { flex: 1, paddingHorizontal: 20, alignItems: "center", gap: 16 },
  card: {
    backgroundColor: "#fff", borderRadius: 24, padding: 28, width: "100%",
    alignItems: "center",
    shadowColor: "#7C3AED",
    shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.08, shadowRadius: 24, elevation: 8,
  },
  avatarSection: { alignItems: "center", gap: 6, width: "100%" },
  avatar: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: "#EDE9FE",
    alignItems: "center", justifyContent: "center",
    shadowColor: "#7C3AED", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 8, elevation: 4,
  },
  avatarText: { fontFamily: "Inter_700Bold", fontSize: 26, color: "#7C3AED" },
  userName: { fontFamily: "Inter_700Bold", fontSize: 18, color: "#000", marginTop: 4 },
  userEmail: { fontFamily: "Inter_400Regular", fontSize: 13, color: C.textSecondary },
  roleBadge: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "#EDE9FE", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4,
  },
  roleText: { fontFamily: "Inter_500Medium", fontSize: 12, color: "#7C3AED" },
  divider: { height: 1, width: "100%", backgroundColor: "#F3F4F6", marginVertical: 20 },
  qrContainer: {
    padding: 16, backgroundColor: "#fff",
    borderRadius: 16, borderWidth: 1, borderColor: "#F3F4F6",
  },
  idContainer: { alignItems: "center", marginTop: 16 },
  idLabel: { fontFamily: "Inter_400Regular", fontSize: 11, color: C.textSecondary, letterSpacing: 1 },
  idValue: { fontFamily: "Inter_600SemiBold", fontSize: 12, color: "#374151", letterSpacing: 1, marginTop: 2 },
  shareBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "#000", borderRadius: 100,
    paddingVertical: 14, paddingHorizontal: 28,
    shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 10, elevation: 3,
  },
  shareBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: "#fff" },
  infoBox: {
    flexDirection: "row", gap: 8, alignItems: "flex-start",
    backgroundColor: "#EDE9FE", borderRadius: 12, padding: 14, width: "100%",
  },
  infoText: { fontFamily: "Inter_400Regular", fontSize: 12, color: "#5B21B6", flex: 1, lineHeight: 16 },
});
