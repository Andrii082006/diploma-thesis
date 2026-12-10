import { Ionicons } from '@expo/vector-icons';
import {
  Href,
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from 'expo-router';
import {
  useCallback,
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
  getAccount,
  getAccountTransactions,
  Transaction,
} from '../../../services/api';

import {
  formatMoney,
} from '../../../utils/money';


export default function AccountDetailsScreen() {
  const router = useRouter();

  const params =
    useLocalSearchParams<{
      accountId: string;
    }>();

  const accountId =
    Array.isArray(
      params.accountId
    )
      ? params.accountId[0]
      : params.accountId;

  const [
    account,
    setAccount,
  ] = useState<Account | null>(
    null
  );

  const [
    transactions,
    setTransactions,
  ] = useState<Transaction[]>([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] = useState('');


  const loadAccount =
    useCallback(async () => {
      if (!accountId) {
        setError(
          'Account identifier is missing.'
        );

        setLoading(false);

        return;
      }

      try {
        setLoading(true);
        setError('');

        const [
          accountResponse,
          transactionsResponse,
        ] = await Promise.all([
          getAccount(
            accountId
          ),
          getAccountTransactions(
            accountId
          ),
        ]);

        setAccount(
          accountResponse
        );

        setTransactions(
          transactionsResponse
        );
      } catch (requestError) {
        if (
          requestError instanceof
          Error
        ) {
          setError(
            requestError.message
          );
        } else {
          setError(
            'Unable to load account.'
          );
        }
      } finally {
        setLoading(false);
      }
    }, [accountId]);


  useFocusEffect(
    useCallback(() => {
      loadAccount();
    }, [loadAccount])
  );


  const openTransactions = () => {
    if (!accountId) {
      return;
    }

    router.push({
      pathname:
        '/accounts/[accountId]/transactions',
      params: {
        accountId,
      },
    });
  };


  const openAddTransaction = () => {
    if (!accountId) {
      return;
    }

    router.push(
      {
        pathname:
          '/accounts/[accountId]/add-transaction',
        params: {
          accountId,
        },
      } as Href
    );
  };


  const openAnalytics = () => {
    router.push(
      '/(tabs)/analytics'
    );
  };


  const openTransaction = (
    transactionId: string
  ) => {
    router.push({
      pathname:
        '/transactions/[transactionId]',
      params: {
        transactionId,
      },
    });
  };


  if (loading) {
    return (
      <SafeAreaView
        style={styles.safeArea}
      >
        <View
          style={styles.center}
        >
          <ActivityIndicator />

          <Text
            style={
              styles.centerText
            }
          >
            Loading account...
          </Text>
        </View>
      </SafeAreaView>
    );
  }


  if (
    !account
    || error
  ) {
    return (
      <SafeAreaView
        style={styles.safeArea}
      >
        <View
          style={styles.center}
        >
          <Ionicons
            name="warning-outline"
            size={34}
            color="#F97066"
          />

          <Text
            style={
              styles.errorTitle
            }
          >
            Account unavailable
          </Text>

          <Text
            style={
              styles.centerText
            }
          >
            {error
              || 'Account not found.'}
          </Text>

          <Pressable
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace('/(tabs)/accounts')
            }
          >
            <Text
              style={
                styles.backLink
              }
            >
              Go Back
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }


  const recentTransactions =
    transactions.slice(
      0,
      3
    );


  return (
    <SafeAreaView
      style={styles.safeArea}
    >
      <ScrollView
        contentContainerStyle={
          styles.scrollContent
        }
        showsVerticalScrollIndicator={
          false
        }
      >
        <View
          style={styles.container}
        >
          <Pressable
            style={
              styles.backButton
            }
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace('/(tabs)/accounts')
            }
          >
            <Ionicons
              name="arrow-back"
              size={20}
              color="#98A2B3"
            />

            <Text
              style={
                styles.backText
              }
            >
              Accounts
            </Text>
          </Pressable>

          <Text
            style={styles.title}
          >
            {account.name}
          </Text>

          <Text
            style={
              styles.accountNumber
            }
          >
            {account.masked_number}
          </Text>

          <View
            style={
              styles.balanceCard
            }
          >
            <Text
              style={
                styles.balanceLabel
              }
            >
              Current balance
            </Text>

            <Text
              style={styles.balance}
            >
              {formatMoney(
                account.balance_minor,
                account.currency
              )}
            </Text>

            <View
              style={
                styles.balanceRow
              }
            >
              <View>
                <Text
                  style={
                    styles.smallLabel
                  }
                >
                  Available
                </Text>

                <Text
                  style={
                    styles.smallValue
                  }
                >
                  {formatMoney(
                    account
                      .available_balance_minor,
                    account.currency
                  )}
                </Text>
              </View>

              <View
                style={
                  styles.statusBadge
                }
              >
                <Text
                  style={
                    styles.statusText
                  }
                >
                  {account.status}
                </Text>
              </View>
            </View>
          </View>

          <Text
            style={
              styles.sectionTitle
            }
          >
            Quick actions
          </Text>

          <View
            style={
              styles.actionsRow
            }
          >
            <Pressable
              style={
                styles.actionCard
              }
              onPress={
                openTransactions
              }
            >
              <Ionicons
                name="receipt-outline"
                size={23}
                color="#7EA1FF"
              />

              <Text
                style={
                  styles.actionTitle
                }
              >
                Transactions
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.actionCard,
                styles
                  .addTransactionCard,
              ]}
              onPress={
                openAddTransaction
              }
            >
              <Ionicons
                name="add-circle-outline"
                size={25}
                color="#4ADE80"
              />

              <Text
                style={
                  styles.actionTitle
                }
              >
                Add transaction
              </Text>

              <View
                style={
                  styles.mlBadge
                }
              >
                <Text
                  style={
                    styles.mlBadgeText
                  }
                >
                  ML
                </Text>
              </View>
            </Pressable>

            <Pressable
              style={
                styles.actionCard
              }
              onPress={
                openAnalytics
              }
            >
              <Ionicons
                name="analytics-outline"
                size={23}
                color="#7EA1FF"
              />

              <Text
                style={
                  styles.actionTitle
                }
              >
                Analytics
              </Text>
            </Pressable>
          </View>

          <View
            style={
              styles.sectionHeader
            }
          >
            <Text
              style={
                styles.sectionTitleNoMargin
              }
            >
              Recent transactions
            </Text>

            <Pressable
              onPress={
                openTransactions
              }
            >
              <Text
                style={
                  styles.viewAll
                }
              >
                View all
              </Text>
            </Pressable>
          </View>

          <View
            style={
              styles.transactionsCard
            }
          >
            {recentTransactions.map(
              (
                transaction,
                index
              ) => (
                <View
                  key={
                    transaction.id
                  }
                >
                  <Pressable
                    style={
                      styles.transactionRow
                    }
                    onPress={() =>
                      openTransaction(
                        transaction.id
                      )
                    }
                  >
                    <View
                      style={
                        styles.transactionIcon
                      }
                    >
                      <Ionicons
                        name={
                          transaction.risk_level ===
                          'elevated'
                            ? 'warning-outline'
                            : transaction.amount_minor >
                                0
                              ? 'arrow-down-outline'
                              : 'card-outline'
                        }
                        size={19}
                        color={
                          transaction.risk_level ===
                          'elevated'
                            ? '#F97066'
                            : '#7EA1FF'
                        }
                      />
                    </View>

                    <View
                      style={
                        styles.transactionMain
                      }
                    >
                      <Text
                        style={
                          styles.transactionMerchant
                        }
                      >
                        {
                          transaction.merchant
                        }
                      </Text>

                      <Text
                        style={
                          styles.transactionCategory
                        }
                      >
                        {
                          transaction.category
                        }
                      </Text>
                    </View>

                    <Text
                      style={[
                        styles.transactionAmount,
                        transaction.amount_minor >
                          0
                          && styles
                            .positiveAmount,
                      ]}
                    >
                      {transaction.amount_minor >
                      0
                        ? '+'
                        : '-'}
                      {formatMoney(
                        transaction.amount_minor,
                        transaction.currency
                      )}
                    </Text>
                  </Pressable>

                  {index <
                  recentTransactions
                    .length -
                    1 ? (
                    <View
                      style={
                        styles.divider
                      }
                    />
                  ) : null}
                </View>
              )
            )}

            {recentTransactions.length ===
            0 ? (
              <View
                style={
                  styles.emptyState
                }
              >
                <Ionicons
                  name="receipt-outline"
                  size={29}
                  color="#667085"
                />

                <Text
                  style={
                    styles.emptyTitle
                  }
                >
                  No transactions
                </Text>

                <Text
                  style={
                    styles.emptyText
                  }
                >
                  Create a synthetic
                  transaction to test the
                  ML classification flow.
                </Text>
              </View>
            ) : null}
          </View>

          <View
            style={styles.infoCard}
          >
            <Ionicons
              name="information-circle-outline"
              size={18}
              color="#7EA1FF"
            />

            <Text
              style={
                styles.infoText
              }
            >
              Account and transaction
              data are loaded from MongoDB
              through authenticated FastAPI
              endpoints. New synthetic
              transactions can be classified
              by the ML service before they
              are stored.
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
    paddingTop: 25,
    paddingBottom: 40,
  },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },

  centerText: {
    color: '#98A2B3',
    textAlign: 'center',
    marginTop: 10,
  },

  errorTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 12,
  },

  backLink: {
    color: '#7EA1FF',
    fontWeight: '700',
    marginTop: 18,
  },

  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    marginBottom: 26,
  },

  backText: {
    color: '#98A2B3',
    fontSize: 13,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
  },

  accountNumber: {
    color: '#667085',
    fontSize: 12,
    marginTop: 6,
    marginBottom: 24,
  },

  balanceCard: {
    backgroundColor: '#16213A',
    borderWidth: 1,
    borderColor: '#294A8A',
    borderRadius: 20,
    padding: 22,
    marginBottom: 30,
  },

  balanceLabel: {
    color: '#98A2B3',
    fontSize: 11,
  },

  balance: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
    marginTop: 6,
  },

  balanceRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 22,
  },

  smallLabel: {
    color: '#667085',
    fontSize: 10,
  },

  smallValue: {
    color: '#EAECF0',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },

  statusBadge: {
    backgroundColor: '#14271E',
    borderWidth: 1,
    borderColor: '#1F4634',
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },

  statusText: {
    color: '#4ADE80',
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'capitalize',
  },

  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 14,
  },

  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 30,
  },

  actionCard: {
    flex: 1,
    minHeight: 110,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 16,
    paddingHorizontal: 8,
  },

  addTransactionCard: {
    borderColor: '#1F4634',
    backgroundColor: '#102019',
  },

  actionTitle: {
    color: '#EAECF0',
    fontSize: 9,
    fontWeight: '600',
    textAlign: 'center',
  },

  mlBadge: {
    backgroundColor: '#14271E',
    borderRadius: 15,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },

  mlBadgeText: {
    color: '#4ADE80',
    fontSize: 7,
    fontWeight: '800',
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },

  sectionTitleNoMargin: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },

  viewAll: {
    color: '#7EA1FF',
    fontSize: 11,
    fontWeight: '700',
  },

  transactionsCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 16,
    paddingHorizontal: 15,
    marginBottom: 30,
  },

  transactionRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
  },

  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#172033',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },

  transactionMain: {
    flex: 1,
  },

  transactionMerchant: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  transactionCategory: {
    color: '#667085',
    fontSize: 9,
    marginTop: 4,
  },

  transactionAmount: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  positiveAmount: {
    color: '#4ADE80',
  },

  divider: {
    height: 1,
    backgroundColor: '#1F2937',
  },

  emptyState: {
    alignItems: 'center',
    paddingVertical: 30,
  },

  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 9,
  },

  emptyText: {
    color: '#667085',
    fontSize: 9,
    lineHeight: 14,
    textAlign: 'center',
    marginTop: 5,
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
});