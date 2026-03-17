import React, { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import * as AuthSession from "expo-auth-session";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import Colors from "@/constants/colors";

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ?? "";

const discovery = {
  authorizationEndpoint: "https://accounts.google.com/o/oauth2/v2/auth",
  tokenEndpoint: "https://oauth2.googleapis.com/token",
  revocationEndpoint: "https://oauth2.googleapis.com/revoke",
};

type Screen = "welcome" | "email-login" | "email-signup" | "phone" | "otp";
type AuthResponse = { token: string; user: any };

export default function AuthScreen() {
  const insets = useSafeAreaInsets();
  const { signIn } = useAuth();
  const [screen, setScreen] = useState<Screen>("welcome");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [devCode, setDevCode] = useState("");

  const redirectUri = AuthSession.makeRedirectUri({ scheme: "together" });

  const [googleRequest, googleResponse, promptGoogleAsync] = AuthSession.useAuthRequest(
    {
      clientId: GOOGLE_CLIENT_ID,
      redirectUri,
      scopes: ["openid", "profile", "email"],
      responseType: AuthSession.ResponseType.Token,
    },
    discovery
  );

  const clearError = () => setError("");

  async function handleEmailSignup() {
    if (!fullName || !email || !password) { setError("All fields required"); return; }
    setLoading(true); clearError();
    try {
      const data = await api.post<AuthResponse>("/auth/signup/email", { fullName, email, password });
      await signIn(data.token, data.user);
      navigateByRole(data.user.role);
    } catch (e: any) {
      setError(e.message);
    } finally { setLoading(false); }
  }

  async function handleEmailLogin() {
    if (!email || !password) { setError("Email and password required"); return; }
    setLoading(true); clearError();
    try {
      const data = await api.post<AuthResponse>("/auth/login/email", { email, password });
      await signIn(data.token, data.user);
      navigateByRole(data.user.role);
    } catch (e: any) {
      setError(e.message);
    } finally { setLoading(false); }
  }

  async function handleSendOtp() {
    if (!phone) { setError("Phone number required"); return; }
    setLoading(true); clearError();
    try {
      const res = await api.post<{ message: string; devCode?: string }>("/auth/otp/send", { phoneNumber: phone });
      if (res.devCode) {
        setDevCode(res.devCode);
        setOtp(res.devCode);
      }
      setScreen("otp");
    } catch (e: any) {
      setError(e.message);
    } finally { setLoading(false); }
  }

  async function handleVerifyOtp() {
    if (!otp) { setError("Enter OTP"); return; }
    setLoading(true); clearError();
    try {
      const data = await api.post<AuthResponse>("/auth/otp/verify", { phoneNumber: phone, otp, fullName });
      await signIn(data.token, data.user);
      navigateByRole(data.user.role);
    } catch (e: any) {
      setError(e.message);
    } finally { setLoading(false); }
  }

  async function handleGoogleSignIn() {
    if (!GOOGLE_CLIENT_ID) {
      setError("Google sign-in is not configured yet.");
      return;
    }
    setLoading(true); clearError();
    try {
      const result = await promptGoogleAsync();
      if (result.type !== "success") { setLoading(false); return; }

      const accessToken = result.params?.access_token ?? (result as any).authentication?.accessToken;
      if (!accessToken) throw new Error("No access token received");

      const userInfoResp = await fetch(
        "https://www.googleapis.com/oauth2/v3/userinfo",
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const userInfo = await userInfoResp.json();

      const data = await api.post<AuthResponse>("/auth/google", {
        idToken: accessToken,
        email: userInfo.email,
        fullName: userInfo.name,
      });
      await signIn(data.token, data.user);
      navigateByRole(data.user.role);
    } catch (e: any) {
      setError(e.message ?? "Google sign-in failed");
    } finally { setLoading(false); }
  }

  async function handleAppleSignIn() {
    if (Platform.OS !== "ios") {
      setError("Apple Sign-In is only available on iPhone.");
      return;
    }
    setLoading(true); clearError();
    try {
      const AppleAuthentication = await import("expo-apple-authentication");
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      const data = await api.post<AuthResponse>("/auth/apple", {
        identityToken: credential.identityToken,
        fullName: credential.fullName
          ? [credential.fullName.givenName, credential.fullName.familyName].filter(Boolean).join(" ")
          : undefined,
        email: credential.email,
        appleUserId: credential.user,
      });
      await signIn(data.token, data.user);
      navigateByRole(data.user.role);
    } catch (e: any) {
      if (e.code !== "ERR_REQUEST_CANCELED") {
        setError(e.message ?? "Apple sign-in failed");
      }
    } finally { setLoading(false); }
  }

  function navigateByRole(role: string) {
    if (role === "admin") router.replace("/admin");
    else router.replace("/(tabs)");
  }

  if (screen === "welcome") {
    return (
      <LinearGradient colors={["#FFF0F5", "#F5F0FF"]} style={styles.gradientBg}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <View style={[styles.welcomeContainer, { paddingTop: insets.top + 60, paddingBottom: insets.bottom + 40 }]}>
          <View style={styles.logoSection}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoLetter}>T</Text>
            </View>
            <Text style={styles.appTitle}>Together.pk</Text>
            <Text style={styles.appSubtitle}>Your high-ticket closing program</Text>
          </View>

          {error ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={16} color="#EF4444" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.authOptions}>
            <Text style={styles.sectionLabel}>Continue with</Text>

            <TouchableOpacity style={styles.authOptionBtn} onPress={() => { clearError(); setScreen("email-signup"); }} activeOpacity={0.85}>
              <View style={styles.authOptionIcon}><Feather name="mail" size={20} color="#000" /></View>
              <Text style={styles.authOptionText}>Email</Text>
              <Feather name="chevron-right" size={18} color="#9CA3AF" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.authOptionBtn} onPress={handleGoogleSignIn} activeOpacity={0.85} disabled={loading}>
              <View style={[styles.authOptionIcon, { backgroundColor: "#fff" }]}>
                {loading ? <ActivityIndicator size="small" color="#EA4335" /> : <GoogleIcon />}
              </View>
              <Text style={styles.authOptionText}>Google</Text>
              <Feather name="chevron-right" size={18} color="#9CA3AF" />
            </TouchableOpacity>

            {Platform.OS === "ios" && (
              <TouchableOpacity style={[styles.authOptionBtn, styles.appleBtn]} onPress={handleAppleSignIn} activeOpacity={0.85} disabled={loading}>
                <View style={[styles.authOptionIcon, { backgroundColor: "#fff" }]}>
                  {loading ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="logo-apple" size={22} color="#000" />}
                </View>
                <Text style={[styles.authOptionText, { color: "#000" }]}>Apple</Text>
                <Feather name="chevron-right" size={18} color="#9CA3AF" />
              </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.authOptionBtn} onPress={() => { clearError(); setScreen("phone"); }} activeOpacity={0.85}>
              <View style={styles.authOptionIcon}><Ionicons name="logo-whatsapp" size={20} color="#25D366" /></View>
              <Text style={styles.authOptionText}>WhatsApp OTP</Text>
              <Feather name="chevron-right" size={18} color="#9CA3AF" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity onPress={() => { clearError(); setScreen("email-login"); }}>
            <Text style={styles.loginLink}>Already have an account? <Text style={styles.loginLinkBold}>Sign in</Text></Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
      <ScrollView style={styles.bg} contentContainerStyle={[styles.formContainer, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 40 }]}
        keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => { setScreen("welcome"); clearError(); }} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#000" />
        </TouchableOpacity>

        <Text style={styles.formTitle}>
          {screen === "email-login" ? "Welcome back" :
           screen === "email-signup" ? "Create account" :
           screen === "phone" ? "Enter phone" : "Verify OTP"}
        </Text>
        <Text style={styles.formSubtitle}>
          {screen === "email-login" ? "Sign in to your account" :
           screen === "email-signup" ? "Join Together.pk today" :
           screen === "phone" ? "We'll send a code via WhatsApp" :
           `Code sent to ${phone}`}
        </Text>

        {error ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={16} color="#EF4444" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.fields}>
          {screen === "email-signup" && (
            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Full Name</Text>
              <TextInput style={styles.input} value={fullName} onChangeText={setFullName}
                placeholder="Your full name" autoCapitalize="words" />
            </View>
          )}
          {(screen === "email-login" || screen === "email-signup") && (
            <>
              <View style={styles.inputWrapper}>
                <Text style={styles.inputLabel}>Email</Text>
                <TextInput style={styles.input} value={email} onChangeText={setEmail}
                  placeholder="you@email.com" keyboardType="email-address" autoCapitalize="none" />
              </View>
              <View style={styles.inputWrapper}>
                <Text style={styles.inputLabel}>Password</Text>
                <View style={styles.passwordWrapper}>
                  <TextInput style={[styles.input, styles.passwordInput]} value={password} onChangeText={setPassword}
                    placeholder="••••••••" secureTextEntry={!showPassword} />
                  <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPassword(!showPassword)}>
                    <Feather name={showPassword ? "eye-off" : "eye"} size={18} color="#9CA3AF" />
                  </TouchableOpacity>
                </View>
              </View>
            </>
          )}
          {screen === "phone" && (
            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>WhatsApp Number</Text>
              <TextInput style={styles.input} value={phone} onChangeText={setPhone}
                placeholder="+92 300 0000000" keyboardType="phone-pad" />
            </View>
          )}
          {screen === "otp" && (
            <>
              {devCode ? (
                <View style={styles.devBanner}>
                  <Feather name="terminal" size={14} color="#7C3AED" />
                  <Text style={styles.devBannerText}>Dev mode — code auto-filled: <Text style={styles.devBannerCode}>{devCode}</Text></Text>
                </View>
              ) : null}
              <View style={styles.inputWrapper}>
                <Text style={styles.inputLabel}>6-digit OTP</Text>
                <TextInput style={[styles.input, styles.otpInput]} value={otp} onChangeText={setOtp}
                  placeholder="000000" keyboardType="number-pad" maxLength={6}
                  textAlign="center" letterSpacing={8} />
              </View>
            </>
          )}
        </View>

        <TouchableOpacity style={styles.submitBtn} activeOpacity={0.85}
          onPress={screen === "email-login" ? handleEmailLogin :
                   screen === "email-signup" ? handleEmailSignup :
                   screen === "phone" ? handleSendOtp : handleVerifyOtp}
          disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> :
            <Text style={styles.submitBtnText}>
              {screen === "email-login" ? "Sign In" :
               screen === "email-signup" ? "Create Account" :
               screen === "phone" ? "Send Code" : "Verify & Continue"}
            </Text>}
        </TouchableOpacity>

        {screen === "email-login" && (
          <>
            <TouchableOpacity onPress={() => setScreen("email-signup")} style={styles.switchLink}>
              <Text style={styles.switchText}>Don't have an account? <Text style={styles.switchBold}>Sign up</Text></Text>
            </TouchableOpacity>
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>
            <TouchableOpacity style={styles.socialBtn} onPress={handleGoogleSignIn} activeOpacity={0.85} disabled={loading}>
              <GoogleIcon />
              <Text style={styles.socialBtnText}>Continue with Google</Text>
            </TouchableOpacity>
            {Platform.OS === "ios" && (
              <TouchableOpacity style={[styles.socialBtn, styles.appleSocialBtn]} onPress={handleAppleSignIn} activeOpacity={0.85} disabled={loading}>
                <Ionicons name="logo-apple" size={20} color="#fff" />
                <Text style={[styles.socialBtnText, { color: "#fff" }]}>Continue with Apple</Text>
              </TouchableOpacity>
            )}
          </>
        )}

        {screen === "email-signup" && (
          <TouchableOpacity onPress={() => setScreen("email-login")} style={styles.switchLink}>
            <Text style={styles.switchText}>Already have an account? <Text style={styles.switchBold}>Sign in</Text></Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function GoogleIcon() {
  return (
    <View style={{ width: 20, height: 20, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ fontSize: 16, fontWeight: "bold", color: "#EA4335" }}>G</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  gradientBg: { flex: 1 },
  bg: { flex: 1, backgroundColor: "#fff" },
  welcomeContainer: { flex: 1, paddingHorizontal: 24, justifyContent: "space-between" },
  logoSection: { alignItems: "center", gap: 12 },
  logoCircle: {
    width: 80, height: 80, borderRadius: 24, backgroundColor: "#000",
    alignItems: "center", justifyContent: "center",
    shadowColor: "#000", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 16, elevation: 8,
  },
  logoLetter: { fontFamily: "Inter_700Bold", fontSize: 36, color: "#fff" },
  appTitle: { fontFamily: "Inter_700Bold", fontSize: 28, color: "#000", letterSpacing: -0.5 },
  appSubtitle: { fontFamily: "Inter_400Regular", fontSize: 14, color: "#6B7280", textAlign: "center" },
  authOptions: { gap: 12 },
  sectionLabel: { fontFamily: "Inter_500Medium", fontSize: 13, color: "#9CA3AF", marginBottom: 4 },
  authOptionBtn: {
    flexDirection: "row", alignItems: "center", backgroundColor: "#fff",
    borderRadius: 16, padding: 18, gap: 14,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
    borderWidth: 1, borderColor: "#F3F4F6",
  },
  appleBtn: { backgroundColor: "#fff" },
  authOptionIcon: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: "#F9FAFB",
    alignItems: "center", justifyContent: "center",
  },
  authOptionText: { flex: 1, fontFamily: "Inter_500Medium", fontSize: 15, color: "#000" },
  loginLink: { fontFamily: "Inter_400Regular", fontSize: 14, color: "#6B7280", textAlign: "center" },
  loginLinkBold: { fontFamily: "Inter_600SemiBold", color: "#000" },
  formContainer: { paddingHorizontal: 24 },
  backBtn: { width: 40, height: 40, justifyContent: "center", marginBottom: 24 },
  formTitle: { fontFamily: "Inter_700Bold", fontSize: 28, color: "#000", letterSpacing: -0.5, marginBottom: 6 },
  formSubtitle: { fontFamily: "Inter_400Regular", fontSize: 14, color: "#6B7280", marginBottom: 24 },
  errorBanner: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "#FEF2F2", borderRadius: 12, padding: 14, marginBottom: 16,
  },
  errorText: { fontFamily: "Inter_400Regular", fontSize: 13, color: "#EF4444", flex: 1 },
  fields: { gap: 16, marginBottom: 24 },
  inputWrapper: { gap: 6 },
  inputLabel: { fontFamily: "Inter_500Medium", fontSize: 13, color: "#374151" },
  input: {
    borderWidth: 1.5, borderColor: "#E5E7EB", borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 14,
    fontFamily: "Inter_400Regular", fontSize: 15, color: "#000",
    backgroundColor: "#FAFAFA",
  },
  passwordWrapper: { position: "relative" },
  passwordInput: { paddingRight: 50 },
  eyeBtn: { position: "absolute", right: 14, top: 0, bottom: 0, justifyContent: "center" },
  otpInput: { fontSize: 24, fontFamily: "Inter_700Bold", letterSpacing: 8 },
  submitBtn: {
    backgroundColor: "#000", borderRadius: 100,
    paddingVertical: 18, alignItems: "center",
    shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 12, elevation: 4,
  },
  submitBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: "#fff" },
  switchLink: { alignItems: "center", marginTop: 20 },
  switchText: { fontFamily: "Inter_400Regular", fontSize: 14, color: "#6B7280" },
  switchBold: { fontFamily: "Inter_600SemiBold", color: "#000" },
  divider: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: "#E5E7EB" },
  dividerText: { fontFamily: "Inter_400Regular", fontSize: 13, color: "#9CA3AF" },
  socialBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    borderWidth: 1.5, borderColor: "#E5E7EB", borderRadius: 100,
    paddingVertical: 16, backgroundColor: "#fff", marginBottom: 12,
  },
  appleSocialBtn: { backgroundColor: "#000", borderColor: "#000" },
  socialBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: "#000" },
  devBanner: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "#F5F3FF", borderRadius: 12, padding: 12,
    borderWidth: 1, borderColor: "#DDD6FE",
  },
  devBannerText: { fontFamily: "Inter_400Regular", fontSize: 13, color: "#5B21B6", flex: 1 },
  devBannerCode: { fontFamily: "Inter_700Bold", color: "#7C3AED" },
});
