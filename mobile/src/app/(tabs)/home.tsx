import { LegacyPreviewNotice } from '../../components/legacy-preview-notice';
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
  DashboardResponse,
  getCurrentUser,
  getDashboard,
  User,
} from '../../services/api';
import {
  formatMoney,
} from '../../utils/money';


function getGreeting(): string {
  const hour =
    new Date().getHours();

  if (hour < 12) {
    return 'Good morning';
  }

  if (hour < 18) {
    return 'Good afternoon';
  }

  return 'Good evening';
}


function capitalizeName(
  value: string
): string {
  if (!value) {
    return value;
  }

  return (
    value.charAt(0).toUpperCase()
    + value.slice(1)
  );
}


export default function HomeScreen() {
  const router = useRouter();

  const [user, setUser] =
    useState<User | null>(null);

  const [
    dashboard,
    setDashboard,
  ] = useState<DashboardResponse | null>(
    null
  );

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState('');

  const loadDashboard =
    useCallback(async () => {
      setLoading(true);
      setError('');

      try {
        const [
          currentUser,
          dashboardData,
        ] = await Promise.all([
          getCurrentUser(),
          getDashboard(),
        ]);

        setUser(currentUser);
        setDashboard(
          dashboardData
        );
      } catch (requestError) {
        if (
          requestError instanceof Error
        ) {
          setError(
            requestError.message
          );
        } else {
          setError(
            'Unable to load dashboard.'
          );
        }
      } finally {
        setLoading(false);
      }
    }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  const budgetWidth =
    useMemo(() => {
      if (!dashboard) {
        return '0%' as const;
      }

      const percentage = Math.min(
        dashboard.budget
          .usage_percentage,
        100
      );

      return `${percentage}%` as `${number}%`;
    }, [dashboard]);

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
            Loading dashboard...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!dashboard) {
    return (
      <SafeAreaView
        style={styles.safeArea}
      >
        <View
          style={
            styles.loadingContainer
          }
        >
          <Ionicons
            name="warning-outline"
            size={32}
            color="#F97066"
          />

          <Text
            style={styles.errorTitle}
          >
            Dashboard unavailable
          </Text>

          <Text
            style={styles.errorText}
          >
            {error}
          </Text>

          <Pressable
            onPress={loadDashboard}
          >
            <Text
              style={styles.retryText}
            >
              Try Again
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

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
        <View style={styles.container}>
          <View style={styles.header}>
            <View>
              <Text
                style={styles.greeting}
              >
                {getGreeting()}
              </Text>

              <Text style={styles.name}>
                {user
                  ? capitalizeName(
                      user.first_name
                    )
                  : 'User'}
              </Text>
            </View>

            <View
              style={
                styles.notificationButton
              }
            >
              <Ionicons
                name="notifications-outline"
                size={22}
                color="#EAECF0"
              />
            </View>
          </View>

          <View
            style={styles.balanceCard}
          >
            <Text
              style={
                styles.balanceLabel
              }
            >
              Total balance
            </Text>

            <Text
              style={styles.balance}
            >
              {formatMoney(
                dashboard.total_balance_minor,
                dashboard.currency
              )}
            </Text>

            <Text
              style={styles.balanceHint}
            >
              Across your active accounts
            </Text>

            <View
              style={
                styles.monthlyDivider
              }
            />

            <View
              style={styles.flowRow}
            >
              <View
                style={styles.flowItem}
              >
                <View
                  style={styles.flowHeader}
                >
                  <Ionicons
                    name="arrow-down-outline"
                    size={16}
                    color="#4ADE80"
                  />

                  <Text
                    style={
                      styles.flowLabel
                    }
                  >
                    Income
                  </Text>
                </View>

                <Text
                  style={
                    styles.incomeValue
                  }
                >
                  +
                  {formatMoney(
                    dashboard.monthly_income_minor,
                    dashboard.currency
                  )}
                </Text>
              </View>

              <View
                style={styles.flowItem}
              >
                <View
                  style={styles.flowHeader}
                >
                  <Ionicons
                    name="arrow-up-outline"
                    size={16}
                    color="#F97066"
                  />

                  <Text
                    style={
                      styles.flowLabel
                    }
                  >
                    Expenses
                  </Text>
                </View>

                <Text
                  style={
                    styles.expenseValue
                  }
                >
                  -
                  {formatMoney(
                    dashboard.monthly_expenses_minor,
                    dashboard.currency
                  )}
                </Text>
              </View>
            </View>
          </View>

          {dashboard
            .unusual_transactions_count >
          0 ? (
            <View
              style={styles.alertCard}
            >
              <View
                style={styles.alertIcon}
              >
                <Ionicons
                  name="shield-outline"
                  size={21}
                  color="#F97066"
                />
              </View>

              <View
                style={
                  styles.alertContent
                }
              >
                <Text
                  style={
                    styles.alertTitle
                  }
                >
                  Unusual activity
                </Text>

                <Text
                  style={
                    styles.alertText
                  }
                >
                  {
                    dashboard
                      .unusual_transactions_count
                  }{' '}
                  elevated-risk transaction
                  {dashboard
                    .unusual_transactions_count ===
                  1
                    ? ''
                    : 's'}{' '}
                  detected.
                </Text>
              </View>
            </View>
          ) : null}

          <LegacyPreviewNotice title={"Legacy monthly budget preview"} description={"Prototype overview. This is separate from the saved account-specific budget limits in Personal Budgets."} route={"/(tabs)/budgets"} action={"Open Personal Budgets"} />

          <View style={styles.card}>
            <View
              style={
                styles.budgetHeader
              }
            >
              <View>
                <Text
                  style={
                    styles.cardLabel
                  }
                >
                  Spent this month
                </Text>

                <Text
                  style={
                    styles.cardValue
                  }
                >
                  {formatMoney(
                    dashboard.budget
                      .spent_minor,
                    dashboard.currency
                  )}
                </Text>
              </View>

              <Text
                style={
                  styles.budgetPercent
                }
              >
                {Math.round(
                  dashboard.budget
                    .usage_percentage
                )}
                %
              </Text>
            </View>

            <View
              style={
                styles.progressTrack
              }
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    width:
                      budgetWidth,
                  },
                ]}
              />
            </View>

            <View
              style={
                styles.budgetFooter
              }
            >
              <Text
                style={
                  styles.smallText
                }
              >
                Remaining
              </Text>

              <Text
                style={
                  styles.smallValue
                }
              >
                {formatMoney(
                  dashboard.budget
                    .remaining_minor,
                  dashboard.currency
                )}
              </Text>
            </View>
          </View>

          <LegacyPreviewNotice title={"Legacy forecast preview"} description={"Prototype spending-pace estimate, not the ML forecast. Open Forecast to select an account and a 7-day or 30-day horizon."} route={"/(tabs)/forecast"} action={"Open ML Forecast"} />

          <View style={styles.card}>
            <View
              style={
                styles.forecastHeader
              }
            >
              <View
                style={
                  styles.forecastIcon
                }
              >
                <Ionicons
                  name="trending-up-outline"
                  size={22}
                  color="#7EA1FF"
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text
                  style={
                    styles.cardLabel
                  }
                >
                  Predicted month-end
                  balance
                </Text>

                <Text
                  style={
                    styles.cardValue
                  }
                >
                  {formatMoney(
                    dashboard.forecast
                      .predicted_balance_minor,
                    dashboard.currency
                  )}
                </Text>
              </View>
            </View>

            <Text
              style={
                styles.forecastMethod
              }
            >
              {
                dashboard.forecast
                  .method
              }
            </Text>

            <View
              style={styles.demoBadge}
            >
              <Text
                style={
                  styles.demoBadgeText
                }
              >
                PROTOTYPE HEURISTIC
              </Text>
            </View>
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
              onPress={() =>
                router.push(
                  '/(tabs)/accounts'
                )
              }
            >
              <Text
                style={styles.viewAll}
              >
                Accounts
              </Text>
            </Pressable>
          </View>

          <View
            style={
              styles.transactionsCard
            }
          >
            {dashboard.recent_transactions.map(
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
                      router.push({
                        pathname:
                          '/transactions/[transactionId]',
                        params: {
                          transactionId:
                            transaction.id,
                        },
                      })
                    }
                  >
                    <View
                      style={[
                        styles.transactionIcon,
                        transaction.risk_level ===
                          'elevated' &&
                          styles.riskIcon,
                      ]}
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
                        size={18}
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
                          0 &&
                          styles.positiveAmount,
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
                  dashboard
                    .recent_transactions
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
          </View>

          <Text
            style={styles.sectionTitle}
          >
            Financial insights
          </Text>

          <View style={styles.insights}>
            {dashboard.insights.map(
              (
                insight,
                index
              ) => (
                <View
                  style={
                    styles.insightCard
                  }
                  key={`${insight.kind}-${index}`}
                >
                  <Ionicons
                    name={
                      insight.kind ===
                      'security'
                        ? 'shield-outline'
                        : insight.kind ===
                            'spending'
                          ? 'pie-chart-outline'
                          : 'cash-outline'
                    }
                    size={20}
                    color="#7EA1FF"
                  />

                  <View
                    style={
                      styles.insightContent
                    }
                  >
                    <Text
                      style={
                        styles.insightTitle
                      }
                    >
                      {insight.title}
                    </Text>

                    <Text
                      style={
                        styles.insightText
                      }
                    >
                      {
                        insight.message
                      }
                    </Text>
                  </View>
                </View>
              )
            )}
          </View>

          <View style={styles.infoCard}>
            <Ionicons
              name="information-circle-outline"
              size={18}
              color="#7EA1FF"
            />

            <Text style={styles.infoText}>
              Dashboard values are calculated
              by FastAPI from synthetic
              transactions stored in MongoDB.
              The forecast is a prototype
              heuristic, not an evaluated AI
              model.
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

  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 13,
    padding: 30,
  },

  loadingText: {
    color: '#98A2B3',
  },

  errorTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },

  errorText: {
    color: '#98A2B3',
    textAlign: 'center',
  },

  retryText: {
    color: '#7EA1FF',
    fontWeight: '700',
    marginTop: 6,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 25,
  },

  greeting: {
    color: '#98A2B3',
    fontSize: 12,
  },

  name: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '800',
    marginTop: 3,
  },

  notificationButton: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    alignItems: 'center',
    justifyContent: 'center',
  },

  balanceCard: {
    backgroundColor: '#16213A',
    borderWidth: 1,
    borderColor: '#294A8A',
    borderRadius: 20,
    padding: 22,
    marginBottom: 20,
  },

  balanceLabel: {
    color: '#98A2B3',
    fontSize: 11,
  },

  balance: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
    marginTop: 7,
  },

  balanceHint: {
    color: '#667085',
    fontSize: 9,
    marginTop: 7,
  },

  monthlyDivider: {
    height: 1,
    backgroundColor: '#294A8A',
    marginVertical: 20,
  },

  flowRow: {
    flexDirection: 'row',
    gap: 20,
  },

  flowItem: {
    flex: 1,
  },

  flowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  flowLabel: {
    color: '#98A2B3',
    fontSize: 9,
  },

  incomeValue: {
    color: '#4ADE80',
    fontWeight: '700',
    marginTop: 5,
  },

  expenseValue: {
    color: '#F97066',
    fontWeight: '700',
    marginTop: 5,
  },

  alertCard: {
    flexDirection: 'row',
    gap: 11,
    backgroundColor: '#1B1114',
    borderWidth: 1,
    borderColor: '#472227',
    borderRadius: 15,
    padding: 15,
    marginBottom: 28,
  },

  alertIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#2B1719',
    alignItems: 'center',
    justifyContent: 'center',
  },

  alertContent: {
    flex: 1,
  },

  alertTitle: {
    color: '#F97066',
    fontSize: 12,
    fontWeight: '700',
  },

  alertText: {
    color: '#98A2B3',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 4,
  },

  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 13,
    marginTop: 5,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 13,
    marginTop: 5,
  },

  sectionTitleNoMargin: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },

  viewAll: {
    color: '#7EA1FF',
    fontSize: 10,
    fontWeight: '700',
  },

  card: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 17,
    padding: 17,
    marginBottom: 28,
  },

  cardLabel: {
    color: '#98A2B3',
    fontSize: 10,
  },

  cardValue: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
    marginTop: 5,
  },

  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  budgetPercent: {
    color: '#7EA1FF',
    fontSize: 18,
    fontWeight: '800',
  },

  progressTrack: {
    height: 8,
    backgroundColor: '#1F2937',
    borderRadius: 5,
    marginTop: 18,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: '#5B8CFF',
    borderRadius: 5,
  },

  budgetFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },

  smallText: {
    color: '#667085',
    fontSize: 9,
  },

  smallValue: {
    color: '#EAECF0',
    fontSize: 10,
    fontWeight: '700',
  },

  forecastHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  forecastIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: '#172033',
    alignItems: 'center',
    justifyContent: 'center',
  },

  forecastMethod: {
    color: '#667085',
    fontSize: 9,
    lineHeight: 15,
    marginTop: 15,
  },

  demoBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#172033',
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 5,
    marginTop: 12,
  },

  demoBadgeText: {
    color: '#7EA1FF',
    fontSize: 8,
    fontWeight: '800',
  },

  transactionsCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 16,
    paddingHorizontal: 15,
    marginBottom: 28,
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

  riskIcon: {
    backgroundColor: '#2B1719',
  },

  transactionMain: {
    flex: 1,
  },

  transactionMerchant: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  transactionCategory: {
    color: '#667085',
    fontSize: 9,
    marginTop: 4,
  },

  transactionAmount: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  positiveAmount: {
    color: '#4ADE80',
  },

  divider: {
    height: 1,
    backgroundColor: '#1F2937',
  },

  insights: {
    gap: 10,
    marginBottom: 28,
  },

  insightCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 15,
    padding: 15,
  },

  insightContent: {
    flex: 1,
  },

  insightTitle: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  insightText: {
    color: '#667085',
    fontSize: 9,
    lineHeight: 15,
    marginTop: 4,
  },

  infoCard: {
    flexDirection: 'row',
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
    fontSize: 9,
    lineHeight: 15,
  },
});