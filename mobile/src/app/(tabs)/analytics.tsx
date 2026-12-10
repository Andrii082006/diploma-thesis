import { LegacyPreviewNotice } from '../../components/legacy-preview-notice';
import { Ionicons } from '@expo/vector-icons';
import {
  useFocusEffect,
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
  AnalyticsResponse,
  getAnalytics,
} from '../../services/api';
import {
  formatMoney,
} from '../../utils/money';


export default function AnalyticsScreen() {
  const [
    analytics,
    setAnalytics,
  ] = useState<AnalyticsResponse | null>(
    null
  );

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState('');

  const loadAnalytics =
    useCallback(async () => {
      setLoading(true);
      setError('');

      try {
        const data =
          await getAnalytics();

        setAnalytics(data);
      } catch (requestError) {
        if (
          requestError instanceof Error
        ) {
          setError(
            requestError.message
          );
        } else {
          setError(
            'Unable to load analytics.'
          );
        }
      } finally {
        setLoading(false);
      }
    }, []);

  useFocusEffect(
    useCallback(() => {
      loadAnalytics();
    }, [loadAnalytics])
  );

  if (loading) {
    return (
      <SafeAreaView
        style={styles.safeArea}
      >
        <View
          style={
            styles.center
          }
        >
          <ActivityIndicator
            size="large"
          />

          <Text
            style={
              styles.centerText
            }
          >
            Loading analytics...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!analytics) {
    return (
      <SafeAreaView
        style={styles.safeArea}
      >
        <View
          style={styles.center}
        >
          <Ionicons
            name="warning-outline"
            size={32}
            color="#F97066"
          />

          <Text
            style={styles.errorTitle}
          >
            Analytics unavailable
          </Text>

          <Text
            style={styles.centerText}
          >
            {error}
          </Text>

          <Pressable
            onPress={
              loadAnalytics
            }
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
              <Text style={styles.title}>
                Analytics
              </Text>

              <Text
                style={styles.subtitle}
              >
                {analytics.period_label}
              </Text>
            </View>

            <View
              style={
                styles.headerIcon
              }
            >
              <Ionicons
                name="analytics-outline"
                size={23}
                color="#7EA1FF"
              />
            </View>
          </View>

          <Text
            style={styles.sectionTitle}
          >
            Financial overview
          </Text>

          <View
            style={
              styles.overviewGrid
            }
          >
            <OverviewCard
              label="Income"
              value={`+${formatMoney(
                analytics.income_minor,
                analytics.currency
              )}`}
              icon="arrow-down-outline"
              positive
            />

            <OverviewCard
              label="Expenses"
              value={`-${formatMoney(
                analytics.expenses_minor,
                analytics.currency
              )}`}
              icon="arrow-up-outline"
            />
          </View>

          <View
            style={styles.netCard}
          >
            <Text
              style={styles.netLabel}
            >
              Net cash flow
            </Text>

            <Text
              style={[
                styles.netValue,
                analytics.net_minor >=
                0
                  ? styles.positive
                  : styles.negative,
              ]}
            >
              {analytics.net_minor >=
              0
                ? '+'
                : '-'}
              {formatMoney(
                analytics.net_minor,
                analytics.currency
              )}
            </Text>
          </View>

          <Text
            style={styles.sectionTitle}
          >
            Spending by category
          </Text>

          <View style={styles.card}>
            {analytics.categories.map(
              (
                category,
                index
              ) => {
                const width =
                  `${Math.min(
                    category.share_percentage,
                    100
                  )}%` as `${number}%`;

                return (
                  <View
                    key={
                      category.category
                    }
                  >
                    <View
                      style={
                        styles.categoryRow
                      }
                    >
                      <View
                        style={{ flex: 1 }}
                      >
                        <View
                          style={
                            styles.categoryHeader
                          }
                        >
                          <Text
                            style={
                              styles.categoryName
                            }
                          >
                            {
                              category.category
                            }
                          </Text>

                          <Text
                            style={
                              styles.categoryAmount
                            }
                          >
                            {formatMoney(
                              category.amount_minor,
                              analytics.currency
                            )}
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
                                width,
                              },
                            ]}
                          />
                        </View>

                        <Text
                          style={
                            styles.shareText
                          }
                        >
                          {category.share_percentage.toFixed(
                            1
                          )}
                          % of expenses
                        </Text>
                      </View>
                    </View>

                    {index <
                    analytics
                      .categories
                      .length -
                      1 ? (
                      <View
                        style={
                          styles.divider
                        }
                      />
                    ) : null}
                  </View>
                );
              }
            )}

            {analytics.categories
              .length === 0 ? (
              <Text
                style={styles.emptyText}
              >
                No expense categories in
                this period.
              </Text>
            ) : null}
          </View>

          <LegacyPreviewNotice title={"Legacy category budget preview"} description={"Prototype category limits. Use Personal Budgets for the saved limits and the account-specific 28-day analysis."} route={"/(tabs)/budgets"} action={"Open Personal Budgets"} />

          <View
            style={styles.budgets}
          >
            {analytics.budgets.map(
              (budget) => {
                const width =
                  `${Math.min(
                    budget.usage_percentage,
                    100
                  )}%` as `${number}%`;

                const exceeded =
                  budget.spent_minor >
                  budget.limit_minor;

                return (
                  <View
                    key={
                      budget.category
                    }
                    style={
                      styles.budgetCard
                    }
                  >
                    <View
                      style={
                        styles.budgetHeader
                      }
                    >
                      <View>
                        <Text
                          style={
                            styles.budgetCategory
                          }
                        >
                          {
                            budget.category
                          }
                        </Text>

                        <Text
                          style={
                            styles.budgetValues
                          }
                        >
                          {formatMoney(
                            budget.spent_minor,
                            analytics.currency
                          )}
                          {' / '}
                          {formatMoney(
                            budget.limit_minor,
                            analytics.currency
                          )}
                        </Text>
                      </View>

                      <Text
                        style={[
                          styles.budgetPercent,
                          exceeded &&
                            styles.negative,
                        ]}
                      >
                        {Math.round(
                          budget.usage_percentage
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
                          exceeded &&
                            styles.exceededFill,
                          {
                            width,
                          },
                        ]}
                      />
                    </View>
                  </View>
                );
              }
            )}
          </View>

          <Text
            style={styles.sectionTitle}
          >
            Forecast preview
          </Text>

          <View
            style={
              styles.forecastCard
            }
          >
            <View
              style={
                styles.forecastIcon
              }
            >
              <Ionicons
                name="trending-up-outline"
                size={24}
                color="#7EA1FF"
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text
                style={
                  styles.forecastLabel
                }
              >
                Predicted month-end
                balance
              </Text>

              <Text
                style={
                  styles.forecastValue
                }
              >
                {formatMoney(
                  analytics.forecast
                    .predicted_balance_minor,
                  analytics.currency
                )}
              </Text>

              <Text
                style={
                  styles.forecastSecondary
                }
              >
                Expected expenses:{' '}
                {formatMoney(
                  analytics.forecast
                    .expected_monthly_expenses_minor,
                  analytics.currency
                )}
              </Text>

              <Text
                style={
                  styles.forecastMethod
                }
              >
                {
                  analytics.forecast
                    .method
                }
              </Text>
            </View>
          </View>

          <View
            style={styles.demoNotice}
          >
            <Ionicons
              name="flask-outline"
              size={18}
              color="#FEC84B"
            />

            <Text
              style={
                styles.demoNoticeText
              }
            >
              This forecast is a prototype
              heuristic. It is not a trained
              or experimentally evaluated
              forecasting model.
            </Text>
          </View>

          <Text
            style={styles.sectionTitle}
          >
            Insights
          </Text>

          <View
            style={styles.insights}
          >
            {analytics.insights.map(
              (
                insight,
                index
              ) => (
                <View
                  key={`${insight.kind}-${index}`}
                  style={
                    styles.insightCard
                  }
                >
                  <View
                    style={
                      styles.insightIcon
                    }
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
                  </View>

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

          <View
            style={
              styles.securityCard
            }
          >
            <Ionicons
              name="shield-checkmark-outline"
              size={20}
              color={
                analytics.unusual_transactions_count >
                0
                  ? '#F97066'
                  : '#4ADE80'
              }
            />

            <View style={{ flex: 1 }}>
              <Text
                style={
                  styles.securityTitle
                }
              >
                Security analytics
              </Text>

              <Text
                style={
                  styles.securityText
                }
              >
                {
                  analytics.unusual_transactions_count
                }{' '}
                elevated-risk transaction
                {analytics.unusual_transactions_count ===
                1
                  ? ''
                  : 's'}{' '}
                found in the analyzed
                period.
              </Text>
            </View>
          </View>

          <View style={styles.infoCard}>
            <Ionicons
              name="information-circle-outline"
              size={18}
              color="#7EA1FF"
            />

            <Text style={styles.infoText}>
              Analytics are calculated by
              FastAPI from authenticated
              synthetic transaction data in
              MongoDB. AI model evaluation
              will be implemented separately
              and its metrics must not be
              confused with these prototype
              values.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}


function OverviewCard({
  label,
  value,
  icon,
  positive = false,
}: {
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  positive?: boolean;
}) {
  return (
    <View style={styles.overviewCard}>
      <Ionicons
        name={icon}
        size={19}
        color={
          positive
            ? '#4ADE80'
            : '#F97066'
        }
      />

      <Text
        style={styles.overviewLabel}
      >
        {label}
      </Text>

      <Text
        style={[
          styles.overviewValue,
          positive
            ? styles.positive
            : styles.negative,
        ]}
      >
        {value}
      </Text>
    </View>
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

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 30,
  },

  centerText: {
    color: '#98A2B3',
    textAlign: 'center',
  },

  errorTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },

  retryText: {
    color: '#7EA1FF',
    fontWeight: '700',
    marginTop: 6,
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
    fontSize: 12,
    marginTop: 6,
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

  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 14,
    marginTop: 4,
  },

  overviewGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },

  overviewCard: {
    flex: 1,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 16,
    padding: 16,
  },

  overviewLabel: {
    color: '#98A2B3',
    fontSize: 9,
    marginTop: 10,
  },

  overviewValue: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 5,
  },

  positive: {
    color: '#4ADE80',
  },

  negative: {
    color: '#F97066',
  },

  netCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 16,
    padding: 16,
    marginBottom: 28,
  },

  netLabel: {
    color: '#98A2B3',
    fontSize: 11,
  },

  netValue: {
    fontSize: 17,
    fontWeight: '800',
  },

  card: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 16,
    paddingHorizontal: 16,
    marginBottom: 28,
  },

  categoryRow: {
    paddingVertical: 16,
  },

  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  categoryName: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  categoryAmount: {
    color: '#EAECF0',
    fontSize: 10,
    fontWeight: '700',
  },

  progressTrack: {
    height: 7,
    backgroundColor: '#1F2937',
    borderRadius: 5,
    marginTop: 11,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: '#5B8CFF',
    borderRadius: 5,
  },

  exceededFill: {
    backgroundColor: '#F97066',
  },

  shareText: {
    color: '#667085',
    fontSize: 8,
    marginTop: 7,
  },

  divider: {
    height: 1,
    backgroundColor: '#1F2937',
  },

  emptyText: {
    color: '#667085',
    textAlign: 'center',
    paddingVertical: 25,
  },

  budgets: {
    gap: 10,
    marginBottom: 28,
  },

  budgetCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 15,
    padding: 15,
  },

  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  budgetCategory: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  budgetValues: {
    color: '#667085',
    fontSize: 8,
    marginTop: 4,
  },

  budgetPercent: {
    color: '#7EA1FF',
    fontSize: 14,
    fontWeight: '800',
  },

  forecastCard: {
    flexDirection: 'row',
    gap: 13,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 16,
    padding: 17,
  },

  forecastIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#172033',
    alignItems: 'center',
    justifyContent: 'center',
  },

  forecastLabel: {
    color: '#98A2B3',
    fontSize: 9,
  },

  forecastValue: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 5,
  },

  forecastSecondary: {
    color: '#98A2B3',
    fontSize: 9,
    marginTop: 9,
  },

  forecastMethod: {
    color: '#667085',
    fontSize: 8,
    lineHeight: 13,
    marginTop: 7,
  },

  demoNotice: {
    flexDirection: 'row',
    gap: 9,
    backgroundColor: '#241D0F',
    borderWidth: 1,
    borderColor: '#5C4717',
    borderRadius: 13,
    padding: 13,
    marginTop: 10,
    marginBottom: 28,
  },

  demoNoticeText: {
    flex: 1,
    color: '#FEC84B',
    fontSize: 9,
    lineHeight: 15,
  },

  insights: {
    gap: 10,
    marginBottom: 28,
  },

  insightCard: {
    flexDirection: 'row',
    gap: 11,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 15,
    padding: 15,
  },

  insightIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#172033',
    alignItems: 'center',
    justifyContent: 'center',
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

  securityCard: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 15,
    padding: 15,
    marginBottom: 20,
  },

  securityTitle: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  securityText: {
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