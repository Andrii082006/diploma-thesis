import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';

type Destination = '/(tabs)/budgets' | '/(tabs)/forecast';

type Props = {
  title: string;
  description: string;
  route: Destination;
  action: string;
};

export function LegacyPreviewNotice({ title, description, route, action }: Props) {
  const router = useRouter();
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      <Text style={styles.note}>{description}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push(route as Href)}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Text style={styles.buttonText}>{action}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 7, flexShrink: 1, marginBottom: 8 },
  title: { color: '#F1F5F9', fontSize: 18, fontWeight: '700' },
  note: { color: '#B0BED1', fontSize: 13, lineHeight: 19 },
  button: { alignSelf: 'flex-start', borderRadius: 9, borderWidth: 1,
    borderColor: '#466CAA', backgroundColor: '#16253D',
    minHeight: 40, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8 },
  buttonText: { color: '#93C5FD', fontWeight: '600', fontSize: 13 },
  pressed: { opacity: 0.75 },
});
