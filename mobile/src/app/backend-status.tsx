import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  useCallback,
  useEffect,
  useState,
} from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  API_BASE_URL,
  getHealth,
  HealthResponse,
} from '../services/api';

type ConnectionState =
  | 'loading'
  | 'connected'
  | 'error';

export default function BackendStatusScreen() {
  const router = useRouter();

  const [status, setStatus] =
    useState<ConnectionState>('loading');

  const [health, setHealth] =
    useState<HealthResponse | null>(null);

  const [error, setError] =
    useState('');

  const checkBackend = useCallback(async () => {
    setStatus('loading');
    setError('');

    try {
      const response = await getHealth();

      setHealth(response);
      setStatus('connected');
    } catch (requestError) {
      setHealth(null);
      setStatus('error');

      if (requestError instanceof Error) {
        setError(requestError.message);
      } else {
        setError(
          'An unknown connection error occurred.'
        );
      }
    }
  }, []);

  useEffect(() => {
    checkBackend();
  }, [checkBackend]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={
          styles.scrollContent
        }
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
            <View style={styles.serverIcon}>
              <Ionicons
                name="server-outline"
                size={28}
                color="#7EA1FF"
              />
            </View>

            <Text style={styles.title}>
              Backend Status
            </Text>

            <Text style={styles.subtitle}>
              Verify the connection between the
              mobile application and FastAPI.
            </Text>
          </View>

          <View
            style={[
              styles.statusCard,
              status === 'connected' &&
                styles.connectedCard,
              status === 'error' &&
                styles.errorCard,
            ]}
          >
            <View
              style={[
                styles.statusIcon,
                status === 'connected' &&
                  styles.connectedIcon,
                status === 'error' &&
                  styles.errorIcon,
              ]}
            >
              <Ionicons
                name={
                  status === 'loading'
                    ? 'sync-outline'
                    : status === 'connected'
                      ? 'checkmark-circle-outline'
                      : 'close-circle-outline'
                }
                size={25}
                color={
                  status === 'loading'
                    ? '#7EA1FF'
                    : status === 'connected'
                      ? '#4ADE80'
                      : '#F97066'
                }
              />
            </View>

            <View style={styles.statusContent}>
              <Text style={styles.statusLabel}>
                Connection
              </Text>

              <Text
                style={[
                  styles.statusValue,
                  status === 'connected' &&
                    styles.connectedText,
                  status === 'error' &&
                    styles.errorText,
                ]}
              >
                {status === 'loading'
                  ? 'Checking...'
                  : status === 'connected'
                    ? 'Connected'
                    : 'Connection failed'}
              </Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>
            API configuration
          </Text>

          <View style={styles.card}>
            <InfoRow
              label="Base URL"
              value={API_BASE_URL}
            />

            <Divider />

            <InfoRow
              label="Health endpoint"
              value="/api/v1/health"
            />
          </View>

          {health ? (
            <>
              <Text style={styles.sectionTitle}>
                Server response
              </Text>

              <View style={styles.card}>
                <InfoRow
                  label="Status"
                  value={health.status}
                />

                <Divider />

                <InfoRow
                  label="Service"
                  value={health.service}
                />

                <Divider />

                <InfoRow
                  label="Version"
                  value={health.version}
                />

                <Divider />

                <InfoRow
                  label="Environment"
                  value={health.environment}
                />
              </View>
            </>
          ) : null}

          {error ? (
            <View style={styles.errorMessage}>
              <Ionicons
                name="warning-outline"
                size={19}
                color="#F97066"
              />

              <View style={styles.errorContent}>
                <Text style={styles.errorTitle}>
                  Unable to reach FastAPI
                </Text>

                <Text
                  style={styles.errorDescription}
                >
                  {error}
                </Text>

                <Text style={styles.errorHint}>
                  Make sure Uvicorn is running on
                  port 8000 and that the API URL
                  is correct.
                </Text>
              </View>
            </View>
          ) : null}

          <Pressable
            style={({ pressed }) => [
              styles.refreshButton,
              pressed && styles.pressed,
            ]}
            onPress={checkBackend}
          >
            <Ionicons
              name="refresh-outline"
              size={19}
              color="#FFFFFF"
            />

            <Text style={styles.refreshText}>
              Check Connection
            </Text>
          </Pressable>

          <View style={styles.infoCard}>
            <Ionicons
              name="information-circle-outline"
              size={19}
              color="#7EA1FF"
            />

            <Text style={styles.infoText}>
              This screen performs a real HTTP
              request from the React Native
              application to the FastAPI backend.
              No banking data is transmitted yet.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>
        {label}
      </Text>

      <Text style={styles.infoValue}>
        {value}
      </Text>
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

  serverIcon: {
    width: 62,
    height: 62,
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
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 7,
    maxWidth: 420,
  },

  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 17,
    padding: 17,
    marginBottom: 30,
  },

  connectedCard: {
    backgroundColor: '#101C17',
    borderColor: '#1F4634',
  },

  errorCard: {
    backgroundColor: '#1B1114',
    borderColor: '#472227',
  },

  statusIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#172033',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },

  connectedIcon: {
    backgroundColor: '#14271E',
  },

  errorIcon: {
    backgroundColor: '#2B1719',
  },

  statusContent: {
    flex: 1,
  },

  statusLabel: {
    color: '#98A2B3',
    fontSize: 11,
  },

  statusValue: {
    color: '#7EA1FF',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
  },

  connectedText: {
    color: '#4ADE80',
  },

  errorText: {
    color: '#F97066',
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
    paddingHorizontal: 16,
    marginBottom: 30,
  },

  infoRow: {
    minHeight: 58,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 18,
  },

  infoLabel: {
    color: '#98A2B3',
    fontSize: 12,
  },

  infoValue: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'right',
  },

  divider: {
    height: 1,
    backgroundColor: '#1F2937',
  },

  errorMessage: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#1B1114',
    borderWidth: 1,
    borderColor: '#472227',
    borderRadius: 14,
    padding: 15,
    marginBottom: 20,
  },

  errorContent: {
    flex: 1,
  },

  errorTitle: {
    color: '#F97066',
    fontSize: 13,
    fontWeight: '700',
  },

  errorDescription: {
    color: '#EAECF0',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 6,
  },

  errorHint: {
    color: '#667085',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 7,
  },

  refreshButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#5B8CFF',
    borderRadius: 14,
    marginBottom: 20,
  },

  refreshText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  pressed: {
    opacity: 0.8,
  },

  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    backgroundColor: '#111B31',
    borderWidth: 1,
    borderColor: '#294A8A',
    borderRadius: 14,
    padding: 14,
  },

  infoText: {
    flex: 1,
    color: '#98A2B3',
    fontSize: 10,
    lineHeight: 16,
  },
});