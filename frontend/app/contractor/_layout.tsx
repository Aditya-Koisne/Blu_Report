import { Stack } from 'expo-router';

export default function ContractorLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="report-detail" />
    </Stack>
  );
}