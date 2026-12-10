import { Redirect, useLocalSearchParams, type Href } from 'expo-router';
export default function LegacyAssistantRedirect() {
  const { accountId } = useLocalSearchParams<{accountId?: string}>();
  return <Redirect href={{pathname:'/(tabs)/financial-assistant',params:typeof accountId==='string'?{accountId}: {}} as Href} />;
}
