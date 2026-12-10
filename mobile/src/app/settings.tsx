import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

export default function SettingsScreen() {
  const router = useRouter();

  const [notificationsEnabled, setNotificationsEnabled] =
    useState(true);

  const [aiInsightsEnabled, setAiInsightsEnabled] =
    useState(true);

  const [budgetAlertsEnabled, setBudgetAlertsEnabled] =
    useState(true);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/profile')}
          >
            <Ionicons
              name="arrow-back"
              size={20}
              color="#98A2B3"
            />

            <Text style={styles.backText}>
              Profile
            </Text>
          </Pressable>

          <View style={styles.header}>
            <Text style={styles.title}>
              Application Settings
            </Text>

            <Text style={styles.subtitle}>
              Configure your application preferences.
            </Text>
          </View>

          <Text style={styles.sectionTitle}>
            General
          </Text>

          <View style={styles.card}>
            <StaticRow
              icon="language-outline"
              title="Language"
              value="English"
            />

            <Divider />

            <StaticRow
              icon="cash-outline"
              title="Base currency"
              value="PLN"
            />
          </View>

          <Text style={styles.sectionTitle}>
            Notifications
          </Text>

          <View style={styles.card}>
            <SwitchRow
              icon="notifications-outline"
              title="Notifications"
              description="Receive important application notifications."
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
            />

            <Divider />

            <SwitchRow
              icon="sparkles-outline"
              title="AI insights"
              description="Receive personalized AI-generated insights."
              value={aiInsightsEnabled}
              onValueChange={setAiInsightsEnabled}
            />

            <Divider />

            <SwitchRow
              icon="wallet-outline"
              title="Budget alerts"
              description="Receive warnings when budgets approach their limits."
              value={budgetAlertsEnabled}
              onValueChange={setBudgetAlertsEnabled}
            />
          </View>

          <View style={styles.infoCard}>
            <Ionicons
              name="information-circle-outline"
              size={19}
              color="#7EA1FF"
            />

            <Text style={styles.infoText}>
              Settings are currently stored only in local
              component state. They will later be persisted in
              the user profile stored by the backend.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StaticRow({
  icon,
  title,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  value: string;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowIcon}>
        <Ionicons
          name={icon}
          size={20}
          color="#7EA1FF"
        />
      </View>

      <Text style={styles.rowTitle}>{title}</Text>

      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

function SwitchRow({
  icon,
  title,
  description,
  value,
  onValueChange,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.switchRow}>
      <View style={styles.rowIcon}>
        <Ionicons
          name={icon}
          size={20}
          color="#7EA1FF"
        />
      </View>

      <View style={styles.switchContent}>
        <Text style={styles.rowTitle}>
          {title}
        </Text>

        <Text style={styles.description}>
          {description}
        </Text>
      </View>

      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{
          false: '#344054',
          true: '#5B8CFF',
        }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0B0F17',
  },

  scrollContent: {
    flexGrow: 1,
  },

  container: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 26,
    paddingBottom: 40,
  },

  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    marginBottom: 30,
  },

  backText: {
    color: '#98A2B3',
    fontSize: 14,
  },

  header: {
    marginBottom: 30,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
  },

  subtitle: {
    color: '#98A2B3',
    fontSize: 14,
    marginTop: 7,
  },

  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 14,
  },

  card: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 16,
    paddingHorizontal: 15,
    marginBottom: 30,
  },

  row: {
    minHeight: 70,
    flexDirection: 'row',
    alignItems: 'center',
  },

  switchRow: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
  },

  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#172033',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  rowTitle: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  rowValue: {
    color: '#667085',
    fontSize: 12,
  },

  switchContent: {
    flex: 1,
    paddingRight: 12,
  },

  description: {
    color: '#667085',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 4,
  },

  divider: {
    height: 1,
    backgroundColor: '#1F2937',
  },

  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 14,
    padding: 14,
  },

  infoText: {
    flex: 1,
    color: '#667085',
    fontSize: 10,
    lineHeight: 16,
  },
});