import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  useEffect,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  restoreSession,
} from '../services/auth-session';

export default function WelcomeScreen() {
  const router = useRouter();

  const [
    checkingSession,
    setCheckingSession,
  ] = useState(true);

  useEffect(() => {
    let active = true;

    const checkSession =
      async () => {
        try {
          const user =
            await restoreSession();

          if (
            active &&
            user
          ) {
            router.replace(
              '/(tabs)/home'
            );

            return;
          }
        } catch {
          // The welcome screen remains available
          // if the backend cannot be reached.
        } finally {
          if (active) {
            setCheckingSession(
              false
            );
          }
        }
      };

    checkSession();

    return () => {
      active = false;
    };
  }, [router]);

  if (checkingSession) {
    return (
      <SafeAreaView
        style={styles.safeArea}
      >
        <View
          style={
            styles.loadingContainer
          }
        >
          <ActivityIndicator
            size="large"
          />

          <Text
            style={styles.loadingText}
          >
            Restoring session...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.content}>
          <View style={styles.logo}>
            <Ionicons
              name="shield-checkmark-outline"
              size={36}
              color="#B2CCFF"
            />
          </View>

          <Text style={styles.brand}>
            AI Banking
          </Text>

          <Text style={styles.title}>
            Smart banking powered by
            artificial intelligence
          </Text>

          <Text style={styles.subtitle}>
            Analyze your spending, detect
            unusual transactions and
            understand your finances in one
            place.
          </Text>
        </View>

        <View style={styles.actions}>
          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              pressed &&
                styles.pressed,
            ]}
            onPress={() =>
              router.push(
                '/(auth)/sign-in'
              )
            }
          >
            <Text
              style={
                styles.primaryButtonText
              }
            >
              Sign In
            </Text>

            <Ionicons
              name="arrow-forward"
              size={19}
              color="#FFFFFF"
            />
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed &&
                styles.pressed,
            ]}
            onPress={() =>
              router.push(
                '/(auth)/sign-up'
              )
            }
          >
            <Text
              style={
                styles.secondaryButtonText
              }
            >
              Create Account
            </Text>
          </Pressable>
        </View>

        <Text style={styles.disclaimer}>
          Educational prototype using
          synthetic banking data. No real
          money or banking infrastructure is
          connected.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0B0F17',
  },

  container: {
    flex: 1,
    width: '100%',
    maxWidth: 620,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 30,
  },

  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },

  loadingText: {
    color: '#98A2B3',
    fontSize: 13,
  },

  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  logo: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: '#1C376B',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },

  brand: {
    color: '#7EA1FF',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 16,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '800',
    textAlign: 'center',
    maxWidth: 520,
  },

  subtitle: {
    color: '#98A2B3',
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 470,
    marginTop: 18,
  },

  actions: {
    width: '100%',
    gap: 12,
  },

  primaryButton: {
    minHeight: 55,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: '#5B8CFF',
    borderRadius: 14,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  secondaryButton: {
    minHeight: 55,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#344054',
    borderRadius: 14,
  },

  secondaryButtonText: {
    color: '#EAECF0',
    fontSize: 14,
    fontWeight: '700',
  },

  pressed: {
    opacity: 0.8,
  },

  disclaimer: {
    color: '#475467',
    fontSize: 10,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 24,
  },
});