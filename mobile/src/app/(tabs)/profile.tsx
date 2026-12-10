import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  useCallback,
  useEffect,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  User,
} from '../../services/api';

import {
  restoreSession,
  signOutSession,
} from '../../services/auth-session';

export default function ProfileScreen() {
  const router = useRouter();

  const [user, setUser] =
    useState<User | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [loggingOut, setLoggingOut] =
    useState(false);

  const [error, setError] =
    useState('');

  const loadProfile =
    useCallback(async () => {
      setLoading(true);
      setError('');

      try {
        const currentUser =
          await restoreSession();

        if (!currentUser) {
          router.replace(
            '/(auth)/sign-in'
          );

          return;
        }

        setUser(currentUser);
      } catch (requestError) {
        if (
          requestError instanceof Error
        ) {
          setError(
            requestError.message
          );
        } else {
          setError(
            'Unable to load the profile.'
          );
        }
      } finally {
        setLoading(false);
      }
    }, [router]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleLogout =
    async () => {
      if (loggingOut) {
        return;
      }

      setLoggingOut(true);

      try {
        await signOutSession();
      } finally {
        router.replace('/');
        setLoggingOut(false);
      }
    };

  const initials = user
    ? `${user.first_name.charAt(0)}${user.last_name.charAt(0)}`.toUpperCase()
    : '--';

  if (loading) {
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
            Loading profile...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={
          styles.scrollContent
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>
                Profile
              </Text>

              <Text style={styles.subtitle}>
                Manage your account, privacy
                and security.
              </Text>
            </View>

            <View
              style={styles.headerIcon}
            >
              <Ionicons
                name="person-outline"
                size={23}
                color="#7EA1FF"
              />
            </View>
          </View>

          {error ? (
            <View
              style={styles.errorCard}
            >
              <Ionicons
                name="warning-outline"
                size={20}
                color="#F97066"
              />

              <View
                style={
                  styles.errorContent
                }
              >
                <Text
                  style={
                    styles.errorTitle
                  }
                >
                  Unable to load profile
                </Text>

                <Text
                  style={
                    styles.errorText
                  }
                >
                  {error}
                </Text>

                <Pressable
                  onPress={loadProfile}
                >
                  <Text
                    style={
                      styles.retryText
                    }
                  >
                    Try Again
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {user ? (
            <>
              <View
                style={
                  styles.profileCard
                }
              >
                <View
                  style={styles.avatar}
                >
                  <Text
                    style={
                      styles.avatarText
                    }
                  >
                    {initials}
                  </Text>
                </View>

                <View
                  style={
                    styles.profileInfo
                  }
                >
                  <Text
                    style={
                      styles.userName
                    }
                  >
                    {user.first_name}{' '}
                    {user.last_name}
                  </Text>

                  <Text
                    style={
                      styles.userEmail
                    }
                  >
                    {user.email}
                  </Text>

                  <View
                    style={
                      styles.accountStatus
                    }
                  >
                    <View
                      style={
                        styles.statusDot
                      }
                    />

                    <Text
                      style={
                        styles.statusText
                      }
                    >
                      Active account
                    </Text>
                  </View>
                </View>
              </View>

              <Text
                style={
                  styles.sectionTitle
                }
              >
                Personal information
              </Text>

              <View
                style={styles.infoCard}
              >
                <InfoRow
                  label="First name"
                  value={user.first_name}
                />

                <Divider />

                <InfoRow
                  label="Last name"
                  value={user.last_name}
                />

                <Divider />

                <InfoRow
                  label="Email"
                  value={user.email}
                />

                <Divider />

                <InfoRow
                  label="Base currency"
                  value={
                    user.base_currency
                  }
                />
              </View>
            </>
          ) : null}

          <Text
            style={styles.sectionTitle}
          >
            Account settings
          </Text>

          <View
            style={styles.menuCard}
          >
            <MenuRow
              icon="settings-outline"
              title="Application settings"
              description="Language, notifications and preferences"
              onPress={() =>
                router.push('/settings')
              }
            />

            <Divider />

            <MenuRow
              icon="shield-checkmark-outline"
              title="Security"
              description="Password, MFA and authentication"
              onPress={() =>
                router.push('/security')
              }
            />

            <Divider />

            <MenuRow
              icon="lock-closed-outline"
              title="Privacy"
              description="Data retention and privacy controls"
              onPress={() =>
                router.push('/privacy')
              }
            />
          </View>

          <Text
            style={styles.sectionTitle}
          >
            Development
          </Text>

          <View
            style={styles.menuCard}
          >
            <MenuRow
              icon="server-outline"
              title="Backend status"
              description="Check the FastAPI and MongoDB connection"
              onPress={() =>
                router.push(
                  '/backend-status'
                )
              }
            />
          </View>

          <Text
            style={styles.sectionTitle}
          >
            Application
          </Text>

          <View
            style={styles.menuCard}
          >
            <StaticMenuRow
              icon="information-circle-outline"
              title="Application version"
              value="0.1.0"
            />

            <Divider />

            <StaticMenuRow
              icon="flask-outline"
              title="Environment"
              value="Development"
            />

            <Divider />

            <StaticMenuRow
              icon="server-outline"
              title="Banking data"
              value="Synthetic"
            />
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.logoutButton,
              pressed &&
                !loggingOut &&
                styles.pressed,
              loggingOut &&
                styles.disabled,
            ]}
            disabled={loggingOut}
            onPress={handleLogout}
          >
            <Ionicons
              name="log-out-outline"
              size={20}
              color="#F97066"
            />

            <Text
              style={styles.logoutText}
            >
              {loggingOut
                ? 'Signing Out...'
                : 'Sign Out'}
            </Text>
          </Pressable>

          <View style={styles.infoBox}>
            <Ionicons
              name="shield-checkmark-outline"
              size={18}
              color="#7EA1FF"
            />

            <Text
              style={styles.infoBoxText}
            >
              Account information is loaded
              from the authenticated FastAPI
              endpoint. Access tokens can be
              automatically renewed using
              rotating refresh tokens.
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

type MenuRowProps = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  onPress: () => void;
};

function MenuRow({
  icon,
  title,
  description,
  onPress,
}: MenuRowProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.menuRow,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
    >
      <View style={styles.menuIcon}>
        <Ionicons
          name={icon}
          size={20}
          color="#7EA1FF"
        />
      </View>

      <View style={styles.menuContent}>
        <Text style={styles.menuTitle}>
          {title}
        </Text>

        <Text
          style={styles.menuDescription}
        >
          {description}
        </Text>
      </View>

      <Ionicons
        name="chevron-forward"
        size={18}
        color="#475467"
      />
    </Pressable>
  );
}

function StaticMenuRow({
  icon,
  title,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  value: string;
}) {
  return (
    <View style={styles.menuRow}>
      <View style={styles.menuIcon}>
        <Ionicons
          name={icon}
          size={20}
          color="#7EA1FF"
        />
      </View>

      <Text
        style={styles.staticTitle}
      >
        {title}
      </Text>

      <Text
        style={styles.staticValue}
      >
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
    paddingTop: 28,
    paddingBottom: 40,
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

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 28,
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

  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    alignItems: 'center',
    justifyContent: 'center',
  },

  errorCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#1B1114',
    borderWidth: 1,
    borderColor: '#472227',
    borderRadius: 14,
    padding: 14,
    marginBottom: 24,
  },

  errorContent: {
    flex: 1,
  },

  errorTitle: {
    color: '#F97066',
    fontSize: 13,
    fontWeight: '700',
  },

  errorText: {
    color: '#98A2B3',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
  },

  retryText: {
    color: '#7EA1FF',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 9,
  },

  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 18,
    padding: 18,
    marginBottom: 30,
  },

  avatar: {
    width: 64,
    height: 64,
    borderRadius: 21,
    backgroundColor: '#1C376B',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 15,
  },

  avatarText: {
    color: '#B2CCFF',
    fontSize: 20,
    fontWeight: '800',
  },

  profileInfo: {
    flex: 1,
  },

  userName: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
  },

  userEmail: {
    color: '#98A2B3',
    fontSize: 12,
    marginTop: 5,
  },

  accountStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 9,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#4ADE80',
    marginRight: 6,
  },

  statusText: {
    color: '#667085',
    fontSize: 10,
  },

  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 14,
  },

  infoCard: {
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
    gap: 20,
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

  menuCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 16,
    paddingHorizontal: 15,
    marginBottom: 30,
  },

  menuRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
  },

  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#172033',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  menuContent: {
    flex: 1,
  },

  menuTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  menuDescription: {
    color: '#667085',
    fontSize: 10,
    marginTop: 4,
  },

  staticTitle: {
    flex: 1,
    color: '#EAECF0',
    fontSize: 13,
    fontWeight: '600',
  },

  staticValue: {
    color: '#667085',
    fontSize: 11,
  },

  divider: {
    height: 1,
    backgroundColor: '#1F2937',
  },

  pressed: {
    opacity: 0.75,
  },

  disabled: {
    opacity: 0.5,
  },

  logoutButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#472227',
    backgroundColor: '#1B1114',
    borderRadius: 14,
    marginBottom: 22,
  },

  logoutText: {
    color: '#F97066',
    fontSize: 14,
    fontWeight: '700',
  },

  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 14,
    padding: 14,
  },

  infoBoxText: {
    flex: 1,
    color: '#667085',
    fontSize: 10,
    lineHeight: 16,
  },
});