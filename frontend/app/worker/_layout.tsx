import { Stack } from 'expo-router';

export default function WorkerLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="home" />
      <Stack.Screen name="record" />
      <Stack.Screen name="processing" />
      <Stack.Screen name="report-detail" />
      <Stack.Screen name="share" />
    </Stack>
  );
}