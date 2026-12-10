import { Ionicons } from '@expo/vector-icons';
import {
  useFocusEffect,
  useRouter,
} from 'expo-router';
import {
  useCallback,
  useMemo,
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
  Account,
  ApiError,
  getAccounts,
} from '../../services/api';
import {
  formatMoney,
} from '../../utils/money';

export default function AccountsScreen() {
  const router = useRouter();

  const [accounts, setAccounts] =
    useState<Account[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState('');

  const loadAccounts =
    useCallback(async () => {
      setLoading(true);
      setError('');

      try {
        const data =
          await getAccounts();

        setAccounts(data);
      } catch (requestError) {
        if (
          requestError instanceof ApiError &&
          requestError.status === 401
        ) {
          router.replace(
            '/(auth)/sign-in'
          );

          return;
        }

        if (
          requestError instanceof Error
        ) {
          setError(
            requestError.message
          );
        } else {
          setError(
            'Unable to load accounts.'
          );
        }
      } finally {
        setLoading(false);
      }
    }, [router]);

  useFocusEffect(
    useCallback(() => {
      loadAccounts();
    }, [loadAccounts])
  );

  const totalBalance =
    useMemo(() => {
      return accounts
        .filter(
          (account) =>
            account.currency === 'PLN'
        )
        .reduce(
          (
            total,
            account
          ) =>
            total +
            account.balance_minor,
          0
        );
    }, [accounts]);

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
                Accounts
              </Text>

              <Text style={styles.subtitle}>
                Your banking accounts loaded
                securely from FastAPI.
              </Text>
            </View>

            <View style={styles.headerIcon}>
              <Ionicons
                name="wallet-outline"
                size={23}
                color="#7EA1FF"
              />
            </View>
          </View>

          {loading ? (
            <View
              style={
                styles.loadingCard
              }
            >
              <ActivityIndicator />

              <Text
                style={
                  styles.loadingText
                }
              >
                Loading accounts...
              </Text>
            </View>
          ) : null}

          {error ? (
            <View style={styles.errorCard}>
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
                  Unable to load accounts
                </Text>

                <Text
                  style={
                    styles.errorText
                  }
                >
                  {error}
                </Text>

                <Pressable
                  onPress={loadAccounts}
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

          {!loading &&
          !error ? (
            <>
              <View
                style={
                  styles.summaryCard
                }
              >
                <Text
                  style={
                    styles.summaryLabel
                  }
                >
                  Total balance
                </Text>

                <Text
                  style={
                    styles.summaryBalance
                  }
                >
                  {formatMoney(
                    totalBalance,
                    'PLN'
                  )}
                </Text>

                <Text
                  style={
                    styles.summaryHint
                  }
                >
                  Across{' '}
                  {accounts.length}{' '}
                  account
                  {accounts.length === 1
                    ? ''
                    : 's'}
                </Text>
              </View>

              <Text
                style={
                  styles.sectionTitle
                }
              >
                Your accounts
              </Text>

              <View
                style={
                  styles.accountsList
                }
              >
                {accounts.map(
                  (account) => (
                    <Pressable
                      key={account.id}
                      style={({
                        pressed,
                      }) => [
                        styles.accountCard,
                        pressed &&
                          styles.pressed,
                      ]}
                      onPress={() =>
                        router.push({
                          pathname:
                            '/accounts/[accountId]',
                          params: {
                            accountId:
                              account.id,
                          },
                        })
                      }
                    >
                      <View
                        style={
                          styles.accountTop
                        }
                      >
                        <View
                          style={
                            styles.accountIcon
                          }
                        >
                          <Ionicons
                            name="card-outline"
                            size={22}
                            color="#7EA1FF"
                          />
                        </View>

                        <View
                          style={
                            styles.accountMain
                          }
                        >
                          <Text
                            style={
                              styles.accountName
                            }
                          >
                            {account.name}
                          </Text>

                          <Text
                            style={
                              styles.accountNumber
                            }
                          >
                            {
                              account.masked_number
                            }
                          </Text>
                        </View>

                        <Ionicons
                          name="chevron-forward"
                          size={20}
                          color="#475467"
                        />
                      </View>

                      <View
                        style={
                          styles.accountBottom
                        }
                      >
                        <View>
                          <Text
                            style={
                              styles.balanceLabel
                            }
                          >
                            Balance
                          </Text>

                          <Text
                            style={
                              styles.balanceValue
                            }
                          >
                            {formatMoney(
                              account.balance_minor,
                              account.currency
                            )}
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.statusBadge,
                            account.status ===
                              'blocked' &&
                              styles.blockedBadge,
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusText,
                              account.status ===
                                'blocked' &&
                                styles.blockedText,
                            ]}
                          >
                            {account.status}
                          </Text>
                        </View>
                      </View>
                    </Pressable>
                  )
                )}
              </View>

              {accounts.length ===
              0 ? (
                <View
                  style={
                    styles.emptyCard
                  }
                >
                  <Ionicons
                    name="wallet-outline"
                    size={30}
                    color="#667085"
                  />

                  <Text
                    style={
                      styles.emptyTitle
                    }
                  >
                    No accounts
                  </Text>

                  <Text
                    style={
                      styles.emptyText
                    }
                  >
                    No banking accounts are
                    assigned to this user.
                  </Text>
                </View>
              ) : null}
            </>
          ) : null}

          <View style={styles.infoCard}>
            <Ionicons
              name="information-circle-outline"
              size={19}
              color="#7EA1FF"
            />

            <Text style={styles.infoText}>
              Account data is loaded from
              MongoDB through authenticated
              FastAPI endpoints. The financial
              values remain synthetic for this
              educational prototype.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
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

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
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

  loadingCard: {
    minHeight: 120,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#111827',
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#1F2937',
    marginBottom: 24,
  },

  loadingText: {
    color: '#98A2B3',
    fontSize: 12,
  },

  errorCard: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: '#1B1114',
    borderWidth: 1,
    borderColor: '#472227',
    borderRadius: 15,
    padding: 15,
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

  summaryCard: {
    backgroundColor: '#16213A',
    borderWidth: 1,
    borderColor: '#294A8A',
    borderRadius: 20,
    padding: 22,
    marginBottom: 30,
  },

  summaryLabel: {
    color: '#98A2B3',
    fontSize: 12,
  },

  summaryBalance: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
    marginTop: 7,
  },

  summaryHint: {
    color: '#667085',
    fontSize: 10,
    marginTop: 8,
  },

  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 14,
  },

  accountsList: {
    gap: 14,
    marginBottom: 30,
  },

  accountCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 18,
    padding: 18,
  },

  accountTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  accountIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: '#172033',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  accountMain: {
    flex: 1,
  },

  accountName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  accountNumber: {
    color: '#667085',
    fontSize: 10,
    marginTop: 5,
  },

  accountBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 22,
  },

  balanceLabel: {
    color: '#667085',
    fontSize: 10,
  },

  balanceValue: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 4,
  },

  statusBadge: {
    backgroundColor: '#14271E',
    borderWidth: 1,
    borderColor: '#1F4634',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },

  blockedBadge: {
    backgroundColor: '#2B1719',
    borderColor: '#472227',
  },

  statusText: {
    color: '#4ADE80',
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'capitalize',
  },

  blockedText: {
    color: '#F97066',
  },

  emptyCard: {
    alignItems: 'center',
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 16,
    padding: 30,
    marginBottom: 30,
  },

  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    marginTop: 10,
  },

  emptyText: {
    color: '#667085',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 6,
  },

  infoCard: {
    flexDirection: 'row',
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

  pressed: {
    opacity: 0.75,
  },
});