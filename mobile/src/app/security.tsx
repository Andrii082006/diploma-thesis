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

export default function SecurityScreen() {
  const router = useRouter();

  const [mfaEnabled, setMfaEnabled] =
    useState(false);

  const [biometricEnabled, setBiometricEnabled] =
    useState(false);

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
            <View style={styles.securityIcon}>
              <Ionicons
                name="shield-checkmark-outline"
                size={26}
                color="#7EA1FF"
              />
            </View>

            <Text style={styles.title}>
              Security
            </Text>

            <Text style={styles.subtitle}>
              Manage authentication and account protection.
            </Text>
          </View>

          <Text style={styles.sectionTitle}>
            Authentication
          </Text>

          <View style={styles.card}>
            <ActionRow
              icon="key-outline"
              title="Password"
              description="Password changes will require the current password."
              action="Change"
            />

            <Divider />

            <SwitchRow
              icon="phone-portrait-outline"
              title="Multi-factor authentication"
              description="Require an additional verification code during sign in."
              value={mfaEnabled}
              onValueChange={setMfaEnabled}
            />

            <Divider />

            <SwitchRow
              icon="finger-print-outline"
              title="Biometric unlock"
              description="Use supported device biometrics to unlock the application."
              value={biometricEnabled}
              onValueChange={setBiometricEnabled}
            />
          </View>

          <Text style={styles.sectionTitle}>
            Session
          </Text>

          <View style={styles.card}>
            <View style={styles.sessionRow}>
              <View style={styles.rowIcon}>
                <Ionicons
                  name="phone-portrait-outline"
                  size={20}
                  color="#4ADE80"
                />
              </View>

              <View style={styles.content}>
                <Text style={styles.rowTitle}>
                  Current session
                </Text>

                <Text style={styles.description}>
                  Development browser / Expo session
                </Text>
              </View>

              <View style={styles.activeBadge}>
                <Text style={styles.activeText}>
                  Active
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.warningCard}>
            <Ionicons
              name="warning-outline"
              size={19}
              color="#FBBF24"
            />

            <Text style={styles.warningText}>
              MFA, biometric authentication and password
              changes are currently interface demonstrations.
              Real security controls will be connected to the
              authentication backend later.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ActionRow({
  icon,
  title,
  description,
  action,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  action: string;
}) {
  return (
    <View style={styles.actionRow}>
      <View style={styles.rowIcon}>
        <Ionicons
          name={icon}
          size={20}
          color="#7EA1FF"
        />
      </View>

      <View style={styles.content}>
        <Text style={styles.rowTitle}>
          {title}
        </Text>

        <Text style={styles.description}>
          {description}
        </Text>
      </View>

      <Pressable>
        <Text style={styles.actionText}>
          {action}
        </Text>
      </Pressable>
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
    <View style={styles.actionRow}>
      <View style={styles.rowIcon}>
        <Ionicons
          name={icon}
          size={20}
          color="#7EA1FF"
        />
      </View>

      <View style={styles.content}>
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
    marginBottom: 28,
  },

  backText: {
    color: '#98A2B3',
    fontSize: 14,
  },

  header: {
    alignItems: 'center',
    marginBottom: 30,
  },

  securityIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: '#172033',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
  },

  subtitle: {
    color: '#98A2B3',
    fontSize: 13,
    marginTop: 7,
    textAlign: 'center',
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

  actionRow: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
  },

  sessionRow: {
    minHeight: 74,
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

  content: {
    flex: 1,
    paddingRight: 10,
  },

  rowTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  description: {
    color: '#667085',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 4,
  },

  actionText: {
    color: '#7EA1FF',
    fontSize: 11,
    fontWeight: '700',
  },

  divider: {
    height: 1,
    backgroundColor: '#1F2937',
  },

  activeBadge: {
    backgroundColor: '#102219',
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },

  activeText: {
    color: '#4ADE80',
    fontSize: 10,
    fontWeight: '700',
  },

  warningCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    backgroundColor: '#19170F',
    borderWidth: 1,
    borderColor: '#4C431A',
    borderRadius: 14,
    padding: 14,
  },

  warningText: {
    flex: 1,
    color: '#98A2B3',
    fontSize: 10,
    lineHeight: 16,
  },
});