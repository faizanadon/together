import React, { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Platform, Alert
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import Colors from "@/constants/colors";
import { Camera, CameraView, useCameraPermissions } from "expo-camera";

const C = Colors.light;

export default function ScannerScreen() {
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  async function handleBarCodeScanned({ data }: { type: string; data: string }) {
    if (scanned || loading) return;
    setScanned(true);
    setLoading(true);
    try {
      const userId = data.trim();
      router.push(`/scanned-user/${userId}` as any);
    } catch (e: any) {
      Alert.alert("Error", "Could not scan QR code");
    } finally {
      setLoading(false);
    }
  }

  if (!permission) {
    return (
      <View style={[styles.container, { paddingTop: topInset }]}>
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[styles.permContainer, { paddingTop: topInset, paddingBottom: insets.bottom + 40 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#000" />
        </TouchableOpacity>
        <View style={styles.permContent}>
          <View style={styles.permIcon}><Ionicons name="camera" size={32} color="#7C3AED" /></View>
          <Text style={styles.permTitle}>Camera Access Required</Text>
          <Text style={styles.permSubtitle}>Allow camera access to scan participant QR codes</Text>
          <TouchableOpacity style={styles.permBtn} onPress={requestPermission} activeOpacity={0.85}>
            <Text style={styles.permBtnText}>Allow Camera</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFill}
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
      />
      <View style={[styles.overlay, { paddingTop: topInset + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backFab}>
          <Ionicons name="arrow-back" size={20} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.scanTitle}>Scan QR Code</Text>
        <Text style={styles.scanSubtitle}>Point camera at participant's QR code</Text>
      </View>

      <View style={styles.frameContainer}>
        <View style={styles.frame}>
          <View style={[styles.corner, styles.cornerTL]} />
          <View style={[styles.corner, styles.cornerTR]} />
          <View style={[styles.corner, styles.cornerBL]} />
          <View style={[styles.corner, styles.cornerBR]} />
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Looking up user...</Text>
        </View>
      ) : scanned ? (
        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 16 }]}>
          <TouchableOpacity style={styles.rescanBtn} onPress={() => setScanned(false)} activeOpacity={0.85}>
            <Feather name="rotate-ccw" size={16} color="#fff" />
            <Text style={styles.rescanText}>Scan Again</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  permContainer: { flex: 1, backgroundColor: "#fff", paddingHorizontal: 24 },
  backBtn: { width: 40, height: 40, justifyContent: "center" },
  permContent: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12 },
  permIcon: { width: 72, height: 72, borderRadius: 24, backgroundColor: "#EDE9FE", alignItems: "center", justifyContent: "center", marginBottom: 8 },
  permTitle: { fontFamily: "Inter_700Bold", fontSize: 22, color: "#000", textAlign: "center" },
  permSubtitle: { fontFamily: "Inter_400Regular", fontSize: 14, color: "#6B7280", textAlign: "center", lineHeight: 20 },
  permBtn: { backgroundColor: "#000", borderRadius: 100, paddingVertical: 16, paddingHorizontal: 32, marginTop: 8 },
  permBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: "#fff" },
  overlay: { position: "absolute", top: 0, left: 0, right: 0, paddingHorizontal: 20, alignItems: "center" },
  backFab: {
    position: "absolute", left: 20, top: 0,
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center",
  },
  scanTitle: { fontFamily: "Inter_700Bold", fontSize: 20, color: "#fff", marginTop: 8 },
  scanSubtitle: { fontFamily: "Inter_400Regular", fontSize: 13, color: "rgba(255,255,255,0.7)", marginTop: 4 },
  frameContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  frame: { width: 240, height: 240, position: "relative" },
  corner: { position: "absolute", width: 28, height: 28, borderColor: "#fff", borderWidth: 3 },
  cornerTL: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 8 },
  cornerTR: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 8 },
  cornerBL: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 8 },
  cornerBR: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 8 },
  loadingOverlay: { position: "absolute", bottom: 80, left: 0, right: 0, alignItems: "center", gap: 8 },
  loadingText: { fontFamily: "Inter_500Medium", fontSize: 14, color: "#fff" },
  bottomBar: { position: "absolute", bottom: 0, left: 0, right: 0, alignItems: "center", paddingHorizontal: 20, paddingTop: 16 },
  rescanBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "rgba(255,255,255,0.2)", borderRadius: 100,
    paddingVertical: 14, paddingHorizontal: 24, borderWidth: 1, borderColor: "rgba(255,255,255,0.3)",
  },
  rescanText: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: "#fff" },
});
