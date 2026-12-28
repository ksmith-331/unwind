import { Stack } from 'expo-router';

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: 'transparent' },
        headerShown: false,
      }}>
      <Stack.Screen name="landing" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="profile/change-email" />
      <Stack.Screen name="profile/edit" />
      <Stack.Screen name="profile/security" />
      <Stack.Screen name="profile/settings" />
    </Stack>
  );
}