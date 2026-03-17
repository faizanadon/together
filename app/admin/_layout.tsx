import { Stack } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { Redirect } from "expo-router";

export default function AdminLayout() {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated || user?.role !== "admin") {
    return <Redirect href="/auth" />;
  }
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="events" />
      <Stack.Screen name="create-event" />
      <Stack.Screen name="event/[id]" />
      <Stack.Screen name="sessions" />
      <Stack.Screen name="create-session" />
      <Stack.Screen name="scanner" />
      <Stack.Screen name="users" />
      <Stack.Screen name="send-notification" />
    </Stack>
  );
}
