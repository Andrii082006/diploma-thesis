import { StyleSheet as LinkStyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Link, type Href } from 'expo-router';
import { useEffect, useState } from 'react';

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
  ForecastAccount,
  getForecastAccounts,
} from '../../services/forecast';

import {
  FinancialRecommendation,
  RecommendationEvidence,
  RecommendationPriority,
  RecommendationResponse,
  RecommendationSource,
  getAccountRecommendations,
  saveRecommendationFeedback,
  FeedbackAction,
  RecommendationFeedbackResponse,
} from '../../services/recommendations';


const COLORS = {
  background: '#0B0F17',
  card: '#111827',
  border: '#1F2937',
  primary: '#5B8CFF',
  blue: '#7EA1FF',
  text: '#FFFFFF',
  secondary: '#98A2B3',
  muted: '#667085',
  green: '#4ADE80',
  red: '#F97066',
  yellow: '#FEC84B',
};

type IconName = keyof typeof Ionicons.glyphMap;

type PriorityFilter = 'all' | RecommendationPriority;

const FILTERS: PriorityFilter[] = [
  'all',
  'high',
  'medium',
  'low',
  'info',
];

const PRIORITIES: Record<
  RecommendationPriority,
  {
    label: string;
    color: string;
    background: string;
    border: string;
    icon: IconName;
  }
> = {
  high: {
    label: 'High',
    color: COLORS.red,
    background: '#281417',
    border: '#5A292F',
    icon: 'alert-circle-outline',
  },

  medium: {
    label: 'Medium',
    color: COLORS.yellow,
    background: '#241D0F',
    border: '#5C4717',
    icon: 'warning-outline',
  },

  low: {
    label: 'Low',
    color: COLORS.blue,
    background: '#111B31',
    border: '#294A8A',
    icon: 'information-circle-outline',
  },

  info: {
    label: 'Info',
    color: COLORS.secondary,
    background: COLORS.card,
    border: COLORS.border,
    icon: 'information-circle-outline',
  },
};


const SOURCE_LABELS: Record<RecommendationSource, string> = {
  forecasting: 'Financial Forecasting',
  cashflow_analysis: 'Cashflow Analysis',
  category_analysis: 'Category Analysis',
  anomaly_detection: 'Anomaly Detection',
  history_analysis: 'History Analysis',
};


const SOURCE_ICONS: Record<RecommendationSource, IconName> = {
  forecasting: 'trending-down-outline',
  cashflow_analysis: 'wallet-outline',
  category_analysis: 'pie-chart-outline',
  anomaly_detection: 'shield-outline',
  history_analysis: 'time-outline',
};


function money(
  amount: number,
  currency = 'PLN'
): string {
  return new Intl.NumberFormat('en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount / 100) + ` ${currency}`;
}


function signedMoney(
  amount: number,
  currency: string
): string {
  return `${amount > 0 ? '+' : ''}${money(amount, currency)}`;
}


function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00Z`));
}


function formatEvidence(
  item: RecommendationEvidence,
  currency: string
): string {
  if (
    item.unit === 'minor' &&
    typeof item.value === 'number'
  ) {
    return money(item.value, currency);
  }

  if (
    item.unit === 'percent' &&
    typeof item.value === 'number'
  ) {
    return `${item.value.toFixed(2)}%`;
  }

  if (item.unit === 'date') {
    return formatDate(String(item.value));
  }

  if (item.unit === 'text') {
    return String(item.value);
  }

  return `${item.value} ${item.unit}`;
}


export default function RecommendationsScreen() {
  const [accounts, setAccounts] = useState<ForecastAccount[]>([]);

  const [accountId, setAccountId] = useState('');

  const [result, setResult] =
    useState<RecommendationResponse | null>(null);

  const [filter, setFilter] =
    useState<PriorityFilter>('all');

  const [accountsLoading, setAccountsLoading] =
    useState(true);

  const [recommendationsLoading, setRecommendationsLoading] =
    useState(false);

  const [accountError, setAccountError] = useState('');

  const [recommendationError, setRecommendationError] =
    useState('');

  const [reload, setReload] = useState(0);

  const [showDismissed, setShowDismissed] =
    useState(false);


  useEffect(() => {
    let active = true;

    async function loadAccounts() {
      setAccountsLoading(true);
      setAccountError('');

      try {
        const response = await getForecastAccounts();

        if (!active) return;

        setAccounts(response);

        setAccountId(previous => {
          if (response.some(account => account.id === previous)) {
            return previous;
          }

          return (
            response.find(account => account.name === 'Main Account')?.id ??
            response[0]?.id ??
            ''
          );
        });

      } catch (error) {
        if (active) {
          setAccountError(
            error instanceof Error
              ? error.message
              : 'Unable to load accounts.'
          );
        }

      } finally {
        if (active) {
          setAccountsLoading(false);
        }
      }
    }

    void loadAccounts();

    return () => {
      active = false;
    };
  }, [reload]);


  useEffect(() => {
    if (!accountId) {
      setResult(null);
      setRecommendationError('');
      setRecommendationsLoading(false);
      return;
    }

    let active = true;

    async function loadRecommendations() {
      setRecommendationsLoading(true);
      setRecommendationError('');
      setResult(null);

      try {
        const response =
          await getAccountRecommendations(accountId);

        if (active) {
          setResult(response);
        }

      } catch (error) {
        if (active) {
          setRecommendationError(
            error instanceof Error
              ? error.message
              : 'Unable to load recommendations.'
          );
        }

      } finally {
        if (active) {
          setRecommendationsLoading(false);
        }
      }
    }

    void loadRecommendations();

    return () => {
      active = false;
    };
  }, [accountId, reload]);


  function refresh() {
    setReload(previous => previous + 1);
  }


  function selectAccount(id: string) {
    if (id === accountId) return;

    setResult(null);
    setRecommendationError('');
    setFilter('all');
    setShowDismissed(false);
    setAccountId(id);
  }


  const visibleResult =
    result?.account_id === accountId
      ? result
      : null;

  const allRecommendations =
    visibleResult?.recommendations ?? [];

  const recommendations = allRecommendations.filter(
    item => item.feedback !== 'dismissed'
  );

  const dismissedRecommendations = allRecommendations.filter(
    item => item.feedback === 'dismissed'
  );

  const counts = {
    high: recommendations.filter(item => item.priority === 'high').length,
    medium: recommendations.filter(item => item.priority === 'medium').length,
    low: recommendations.filter(item => item.priority === 'low').length,
    info: recommendations.filter(item => item.priority === 'info').length,
  };

  const filteredRecommendations = showDismissed
    ? dismissedRecommendations
    : recommendations.filter(
        item => filter === 'all' || item.priority === filter
      );

  function applyFeedback(
    response: RecommendationFeedbackResponse
  ) {
    setResult(previous => {
      if (!previous || previous.account_id !== response.account_id) {
        return previous;
      }

      return {
        ...previous,
        recommendations: previous.recommendations.map(item =>
          item.id === response.recommendation_id &&
          item.fingerprint === response.fingerprint
            ? {
                ...item,
                feedback: response.feedback,
              }
            : item
        ),
      };
    });
  }


  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>

          <View style={styles.header}>
            <View style={styles.flex}>
              <Text style={styles.eyebrow}>AI BANKING</Text>

              <Text style={styles.title}>
                Financial Recommendations
              </Text>

              <Text style={styles.secondaryText}>
                Personalized insights based on your data.
              </Text>
            </View>

            <Pressable
              accessibilityLabel="Refresh recommendations"
              onPress={refresh}
              style={styles.iconButton}
            >
              <Ionicons
                name="refresh-outline"
                size={23}
                color={COLORS.blue}
              />
            </Pressable>
          </View>



          <View style={{ marginBottom: 14 }}>
            <Link
              href={{
                pathname: '/(tabs)/financial-assistant',
                params: { accountId },
              } as Href}
              asChild
            >
              <Pressable
                accessibilityLabel="Open intelligent financial assistant"
                style={LinkStyleSheet.flatten([
                  styles.banner,
                  {
                    backgroundColor: '#203354',
                    borderColor: '#5B8CFF',
                  },
                ])}
              >
                <Ionicons
                  name="sparkles-outline"
                  size={28}
                  color="#7EA1FF"
                />

                <View style={styles.flex}>
                  <Text style={styles.bannerTitle}>
                    AI Financial Assistant
                  </Text>

                  <Text style={styles.secondaryText}>
                    Analyze your finances through an
                    intelligent multi-tool conversation.
                  </Text>
                </View>

                <Ionicons
                  name="chevron-forward"
                  size={22}
                  color="#7EA1FF"
                />
              </Pressable>
            </Link>
          </View>

          <View style={styles.banner}>
            <Ionicons
              name="sparkles-outline"
              size={25}
              color={COLORS.blue}
            />

            <View style={styles.flex}>
              <Text style={styles.bannerTitle}>
                AI-assisted personalization
              </Text>

              <Text style={styles.secondaryText}>
                Recommendations combine recorded cashflows,
                transaction categories, anomaly signals and
                financial forecasts using transparent rules.
              </Text>
            </View>
          </View>


          {accountId !== '' && (
            <View style={{ marginTop: 12 }}>
              <Link
                href={{
                  pathname: '/(tabs)/budgets',
                  params: { accountId },
                } as Href}
                asChild
              >
                <Pressable
                  accessibilityLabel="Manage personal budgets"
                  style={styles.banner}
                >
                  <Ionicons
                    name="wallet-outline"
                    size={24}
                    color="#7EA1FF"
                  />

                  <View style={styles.flex}>
                    <Text style={styles.bannerTitle}>
                      Personal Budgets
                    </Text>

                    <Text style={styles.secondaryText}>
                      Set category spending limits and
                      receive personalized budget alerts.
                    </Text>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color="#7EA1FF"
                  />
                </Pressable>
              </Link>
            </View>
          )}

          <Text style={styles.sectionTitle}>
            Select account
          </Text>

          {accountsLoading ? (
            <LoadingCard message="Loading accounts..." />
          ) : accountError ? (
            <ErrorCard message={accountError} onRetry={refresh} />
          ) : accounts.length === 0 ? (
            <View style={styles.card}>
              <Text style={styles.secondaryText}>
                No PLN accounts are available.
              </Text>
            </View>
          ) : (
            <View style={styles.accountList}>
              {accounts.map(account => {
                const selected = account.id === accountId;

                return (
                  <Pressable
                    key={account.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => selectAccount(account.id)}
                    style={[
                      styles.accountCard,
                      selected && styles.selectedAccount,
                    ]}
                  >
                    <View style={styles.accountIcon}>
                      <Ionicons
                        name="wallet-outline"
                        size={22}
                        color={COLORS.blue}
                      />
                    </View>

                    <View style={styles.flex}>
                      <Text style={styles.accountName}>
                        {account.name}
                      </Text>

                      <Text style={styles.secondaryText}>
                        {money(account.balance_minor, account.currency)}
                      </Text>
                    </View>

                    <Ionicons
                      name={
                        selected
                          ? 'checkmark-circle'
                          : 'ellipse-outline'
                      }
                      size={22}
                      color={selected ? COLORS.blue : COLORS.muted}
                    />
                  </Pressable>
                );
              })}
            </View>
          )}


          {!accountsLoading && !accountError && accountId ? (
            recommendationsLoading ? (
              <LoadingCard message="Analyzing account history..." />
            ) : recommendationError ? (
              <ErrorCard
                message={recommendationError}
                onRetry={refresh}
              />
            ) : visibleResult ? (
              <>
                <Text style={styles.sectionTitle}>
                  Financial overview
                </Text>

                <View style={styles.overviewCard}>
                  <Text style={styles.secondaryText}>
                    Current balance
                  </Text>

                  <Text style={styles.balance}>
                    {money(
                      visibleResult.current_balance_minor,
                      visibleResult.currency
                    )}
                  </Text>

                  <Text style={styles.smallText}>
                    {formatDate(visibleResult.analysis_start)}
                    {' - '}
                    {formatDate(visibleResult.analysis_end)}
                    {' (UTC)'}
                  </Text>

                  <View style={styles.divider} />

                  <Text style={styles.secondaryText}>
                    Recorded net cashflow
                  </Text>

                  <Text style={[
                    styles.netValue,
                    {
                      color:
                        visibleResult.net_cashflow_minor >= 0
                          ? COLORS.green
                          : COLORS.red,
                    },
                  ]}>
                    {signedMoney(
                      visibleResult.net_cashflow_minor,
                      visibleResult.currency
                    )}
                  </Text>
                </View>


                <View style={styles.metricRow}>
                  <MetricCard
                    icon="arrow-down-outline"
                    label="Recorded inflows"
                    value={money(
                      visibleResult.total_income_minor,
                      visibleResult.currency
                    )}
                    color={COLORS.green}
                  />

                  <MetricCard
                    icon="arrow-up-outline"
                    label="Recorded outflows"
                    value={money(
                      visibleResult.total_expense_minor,
                      visibleResult.currency
                    )}
                    color={COLORS.red}
                  />
                </View>


                <View style={styles.metricRow}>
                  <MetricCard
                    icon="shield-outline"
                    label="Elevated anomaly signals"
                    value={String(
                      visibleResult.unusual_transactions_count
                    )}
                    color={
                      visibleResult.unusual_transactions_count > 0
                        ? COLORS.red
                        : COLORS.secondary
                    }
                  />

                  <MetricCard
                    icon="bulb-outline"
                    label="Recommendations"
                    value={String(
                      visibleResult.recommendations_count
                    )}
                    color={COLORS.blue}
                  />
                </View>


                <ForecastStatusCard result={visibleResult} />


                <Text style={styles.sectionTitle}>
                  Priority overview
                </Text>

                <View style={styles.priorityGrid}>
                  {([
                    'high',
                    'medium',
                    'low',
                    'info',
                  ] as const).map(priority => (
                    <Pressable
                      key={priority}
                      accessibilityRole="button"
                      accessibilityState={{
                        selected: filter === priority,
                      }}
                      onPress={() =>
                        setFilter(
                          filter === priority ? 'all' : priority
                        )
                      }
                      style={[
                        styles.priorityTile,
                        {
                          borderColor:
                            filter === priority
                              ? PRIORITIES[priority].color
                              : COLORS.border,
                        },
                      ]}
                    >
                      <Text style={[
                        styles.priorityCount,
                        { color: PRIORITIES[priority].color },
                      ]}>
                        {counts[priority]}
                      </Text>

                      <Text style={styles.smallText}>
                        {PRIORITIES[priority].label}
                      </Text>
                    </Pressable>
                  ))}
                </View>


                <Text style={styles.sectionTitle}>
                  Personalized insights
                </Text>

                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: showDismissed }}
                  onPress={() => setShowDismissed(previous => !previous)}
                  style={[
                    styles.evidenceButton,
                    { marginBottom: 12 },
                  ]}
                >
                  <Ionicons
                    name={showDismissed ? 'eye-outline' : 'eye-off-outline'}
                    size={20}
                    color={COLORS.blue}
                  />

                  <Text style={styles.evidenceButtonText}>
                    {showDismissed
                      ? 'Show active recommendations'
                      : `Show dismissed (${dismissedRecommendations.length})`}
                  </Text>
                </Pressable>

                {!showDismissed && (
                <View style={styles.filterRow}>
                  {FILTERS.map(item => (
                    <Pressable
                      key={item}
                      accessibilityRole="button"
                      accessibilityState={{
                        selected: filter === item,
                      }}
                      onPress={() => setFilter(item)}
                      style={[
                        styles.filterButton,
                        filter === item && styles.activeFilter,
                      ]}
                    >
                      <Text style={[
                        styles.filterText,
                        filter === item && styles.activeFilterText,
                      ]}>
                        {item === 'all'
                          ? 'All'
                          : PRIORITIES[item].label}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                )}

                <Text style={styles.smallText}>
                  Showing {filteredRecommendations.length}
                  {' of '}
                  {showDismissed
                    ? dismissedRecommendations.length
                    : recommendations.length}
                  {showDismissed
                    ? ' dismissed recommendations'
                    : ' active recommendations'}
                </Text>


                {filteredRecommendations.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Ionicons
                      name="information-circle-outline"
                      size={30}
                      color={COLORS.blue}
                    />

                    <Text style={styles.accountName}>
                      No matching recommendations
                    </Text>

                    <Text style={styles.secondaryText}>
                      {showDismissed
                        ? 'There are no dismissed recommendations.'
                        : 'Select another priority to view available insights.'}
                    </Text>
                  </View>
                ) : (
                  filteredRecommendations.map(item => (
                    <RecommendationCard
                      key={`${accountId}-${item.id}`}
                      recommendation={item}
                      currency={visibleResult.currency}
                      accountId={accountId}
                      onFeedback={applyFeedback}
                    />
                  ))
                )}


                <Text style={styles.sectionTitle}>
                  Recommendation engine
                </Text>

                <View style={styles.card}>
                  <InfoRow
                    label="Engine version"
                    value={visibleResult.engine_version}
                  />

                  <InfoRow
                    label="Engine type"
                    value="Rule-based / ML-assisted"
                  />

                  <InfoRow
                    label="Data source"
                    value="MongoDB"
                  />

                  <InfoRow
                    label="Analysis window"
                    value="28 complete days"
                  />

                  <InfoRow
                    label="Available history (max. 56 days)"
                    value={`${visibleResult.history_days} days`}
                  />

                  <InfoRow
                    label="Previous period"
                    value={
                      visibleResult.previous_period_available
                        ? 'Available'
                        : 'Not enough history'
                    }
                  />

                  <InfoRow
                    label="Forecast status"
                    value={visibleResult.forecast_status.replace(/_/g, ' ')}
                  />

                  <InfoRow
                    label="Forecast model"
                    value={
                      visibleResult.forecast_model_version ??
                      'Not available'
                    }
                  />
                </View>


                <View style={styles.disclaimer}>
                  <Ionicons
                    name="flask-outline"
                    size={21}
                    color={COLORS.blue}
                  />

                  <Text style={styles.disclaimerText}>
                    {visibleResult.disclaimer}
                  </Text>
                </View>
              </>
            ) : (
              <LoadingCard message="Preparing recommendations..." />
            )
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}


function RecommendationCard({
  recommendation,
  currency,
  accountId,
  onFeedback,
}: {
  recommendation: FinancialRecommendation;
  currency: string;
  accountId: string;
  onFeedback: (response: RecommendationFeedbackResponse) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  const config = PRIORITIES[recommendation.priority];

  const share = recommendation.evidence.find(
    item =>
      item.label === 'Category share' &&
      item.unit === 'percent' &&
      typeof item.value === 'number'
  );

  const percentage = share
    ? Math.max(0, Math.min(100, Number(share.value)))
    : null;

  return (
    <View style={[
      styles.recommendationCard,
      {
        backgroundColor: config.background,
        borderColor: config.border,
      },
    ]}>

      <View style={styles.recommendationHeader}>
        <View style={styles.recommendationIcon}>
          <Ionicons
            name={SOURCE_ICONS[recommendation.source]}
            color={config.color}
            size={24}
          />
        </View>

        <View style={styles.flex}>
          <Text style={[
            styles.recommendationTitle,
            { color: config.color },
          ]}>
            {recommendation.title}
          </Text>

          <Text style={styles.smallText}>
            {SOURCE_LABELS[recommendation.source]}
          </Text>
        </View>
      </View>


      <View style={styles.priorityLabel}>
        <Ionicons
          name={config.icon}
          size={15}
          color={config.color}
        />

        <Text style={[
          styles.priorityLabelText,
          { color: config.color },
        ]}>
          {config.label.toUpperCase()} PRIORITY
        </Text>
      </View>


      <Text style={styles.message}>
        {recommendation.message}
      </Text>


      {percentage !== null && (
        <View style={styles.shareContainer}>
          <View style={styles.between}>
            <Text style={styles.smallText}>
              Category share
            </Text>

            <Text style={[
              styles.accountName,
              { color: config.color },
            ]}>
              {percentage.toFixed(2)}%
            </Text>
          </View>

          <View style={styles.barTrack}>
            <View style={[
              styles.barFill,
              {
                width: `${percentage}%`,
                backgroundColor: config.color,
              },
            ]} />
          </View>
        </View>
      )}


      <View style={styles.divider} />

      <View style={styles.actionRow}>
        <Ionicons
          name="bulb-outline"
          size={20}
          color={config.color}
        />

        <View style={styles.flex}>
          <Text style={styles.actionTitle}>
            Suggested action
          </Text>

          <Text style={styles.message}>
            {recommendation.suggested_action}
          </Text>
        </View>
      </View>


      <FeedbackControls
        key={recommendation.fingerprint ?? recommendation.id}
        recommendation={recommendation}
        accountId={accountId}
        onFeedback={onFeedback}
      />

      {recommendation.evidence.length > 0 && (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            onPress={() => setExpanded(previous => !previous)}
            style={styles.evidenceButton}
          >
            <Text style={styles.evidenceButtonText}>
              {expanded ? 'Hide evidence' : 'View evidence'}
            </Text>

            <Ionicons
              name={expanded ? 'chevron-up' : 'chevron-down'}
              size={17}
              color={COLORS.blue}
            />
          </Pressable>

          {expanded && (
            <View style={styles.evidenceContainer}>
              {recommendation.evidence.map((item, index) => (
                <InfoRow
                  key={`${item.label}-${index}`}
                  label={item.label}
                  value={formatEvidence(item, currency)}
                />
              ))}
            </View>
          )}
        </>
      )}
    </View>
  );
}


function ForecastStatusCard({
  result,
}: {
  result: RecommendationResponse;
}) {
  const available = result.forecast_status === 'ok';

  const insufficient =
    result.forecast_status === 'insufficient_history';

  const color = available
    ? COLORS.green
    : COLORS.yellow;

  const title = available
    ? 'Forecasting available'
    : insufficient
      ? 'Not enough forecast history'
      : 'Forecasting temporarily unavailable';

  const description = available
    ? `Financial forecasts were evaluated using ${result.forecast_model_version ?? 'the available model'}.`
    : insufficient
      ? 'Historical recommendations remain available, but more history is required for forecasting.'
      : 'Historical and anomaly-based insights remain available. Forecast-based recommendations could not be evaluated.';

  return (
    <View style={[
      styles.forecastStatus,
      {
        backgroundColor: available ? '#14271E' : '#241D0F',
        borderColor: available ? '#1F4634' : '#5C4717',
      },
    ]}>
      <Ionicons
        name={
          available
            ? 'checkmark-circle-outline'
            : 'warning-outline'
        }
        size={25}
        color={color}
      />

      <View style={styles.flex}>
        <Text style={[
          styles.accountName,
          { color },
        ]}>
          {title}
        </Text>

        <Text style={styles.secondaryText}>
          {description}
        </Text>
      </View>
    </View>
  );
}


function MetricCard({
  icon,
  label,
  value,
  color,
}: {
  icon: IconName;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <View style={styles.metricCard}>
      <Ionicons name={icon} size={22} color={color} />

      <Text style={styles.metricLabel}>
        {label}
      </Text>

      <Text style={[
        styles.metricValue,
        { color },
      ]}>
        {value}
      </Text>
    </View>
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


function LoadingCard({
  message,
}: {
  message: string;
}) {
  return (
    <View style={styles.loadingCard}>
      <ActivityIndicator size="large" color={COLORS.primary} />

      <Text style={styles.secondaryText}>
        {message}
      </Text>
    </View>
  );
}


function ErrorCard({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <View style={styles.errorCard}>
      <Ionicons
        name="alert-circle-outline"
        size={26}
        color={COLORS.red}
      />

      <Text style={styles.errorTitle}>
        Unable to load data
      </Text>

      <Text style={styles.message}>
        {message}
      </Text>

      <Pressable
        style={styles.retryButton}
        onPress={onRetry}
      >
        <Text style={styles.retryText}>
          Try again
        </Text>
      </Pressable>
    </View>
  );
}


const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  scrollContent: {
    flexGrow: 1,
  },

  container: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 26,
    paddingBottom: 60,
  },

  flex: {
    flex: 1,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
  },

  eyebrow: {
    color: COLORS.blue,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 8,
  },

  title: {
    color: COLORS.text,
    fontSize: 27,
    fontWeight: '800',
    marginBottom: 8,
  },

  secondaryText: {
    color: COLORS.secondary,
    fontSize: 12,
    lineHeight: 19,
  },

  smallText: {
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 17,
  },

  iconButton: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#172033',
    borderWidth: 1,
    borderColor: '#294A8A',
    alignItems: 'center',
    justifyContent: 'center',
  },

  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#111B31',
    borderColor: '#294A8A',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
  },

  bannerTitle: {
    color: '#B2CCFF',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 5,
  },

  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 28,
    marginBottom: 12,
  },

  accountList: {
    gap: 9,
  },

  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 15,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  selectedAccount: {
    borderColor: COLORS.primary,
    backgroundColor: '#142039',
  },

  accountIcon: {
    width: 43,
    height: 43,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: '#172033',
  },

  accountName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },

  overviewCard: {
    padding: 19,
    borderRadius: 18,
    backgroundColor: '#16213A',
    borderWidth: 1,
    borderColor: '#294A8A',
    gap: 8,
  },

  balance: {
    color: COLORS.text,
    fontSize: 29,
    fontWeight: '800',
  },

  netValue: {
    fontSize: 24,
    fontWeight: '800',
  },

  metricRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },

  metricCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: COLORS.card,
    borderRadius: 15,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  metricLabel: {
    color: COLORS.secondary,
    fontSize: 11,
    marginTop: 10,
  },

  metricValue: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 7,
  },

  forecastStatus: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderWidth: 1,
    borderRadius: 15,
    padding: 16,
    marginTop: 16,
  },

  priorityGrid: {
    flexDirection: 'row',
    gap: 8,
  },

  priorityTile: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 15,
    gap: 5,
  },

  priorityCount: {
    fontSize: 25,
    fontWeight: '800',
  },

  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },

  filterButton: {
    minHeight: 36,
    justifyContent: 'center',
    borderRadius: 10,
    paddingHorizontal: 15,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  activeFilter: {
    backgroundColor: '#294A8A',
    borderColor: COLORS.primary,
  },

  filterText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
  },

  activeFilterText: {
    color: COLORS.text,
  },

  recommendationCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 17,
    marginTop: 13,
    gap: 12,
  },

  recommendationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  recommendationIcon: {
    width: 45,
    height: 45,
    borderRadius: 13,
    backgroundColor: '#172033',
    alignItems: 'center',
    justifyContent: 'center',
  },

  recommendationTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },

  priorityLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  priorityLabelText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },

  message: {
    color: '#D0D5DD',
    fontSize: 13,
    lineHeight: 20,
  },

  shareContainer: {
    gap: 9,
    marginTop: 4,
  },

  between: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },

  barTrack: {
    height: 9,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#344054',
  },

  barFill: {
    height: '100%',
    borderRadius: 6,
  },

  divider: {
    height: 1,
    backgroundColor: '#344054',
    marginVertical: 4,
  },

  actionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },

  actionTitle: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 5,
  },

  evidenceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 11,
    borderRadius: 10,
    backgroundColor: '#172033',
  },

  evidenceButtonText: {
    color: COLORS.blue,
    fontSize: 12,
    fontWeight: '700',
  },

  evidenceContainer: {
    paddingHorizontal: 12,
    borderRadius: 11,
    backgroundColor: COLORS.background,
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 45,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  infoLabel: {
    flex: 1,
    fontSize: 11,
    color: COLORS.secondary,
  },

  infoValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },

  card: {
    backgroundColor: COLORS.card,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  emptyCard: {
    backgroundColor: COLORS.card,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
    marginTop: 12,
  },

  loadingCard: {
    minHeight: 150,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    marginTop: 12,
  },

  errorCard: {
    backgroundColor: '#281417',
    borderColor: '#5A292F',
    borderWidth: 1,
    borderRadius: 16,
    padding: 17,
    gap: 12,
    marginTop: 12,
  },

  errorTitle: {
    color: COLORS.red,
    fontSize: 16,
    fontWeight: '800',
  },

  retryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  retryText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },

  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginTop: 24,
  },

  disclaimerText: {
    flex: 1,
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 18,
  },
});

function FeedbackControls({
  recommendation,
  accountId,
  onFeedback,
}: {
  recommendation: FinancialRecommendation;
  accountId: string;
  onFeedback: (response: RecommendationFeedbackResponse) => void;
}) {
  const [saving, setSaving] =
    useState<FeedbackAction | null>(null);

  const [error, setError] = useState('');

  const current = recommendation.feedback;

  const fingerprint = recommendation.fingerprint;

  if (!fingerprint) {
    return null;
  }

  async function submit(action: FeedbackAction) {
    if (saving !== null || !fingerprint) {
      return;
    }

    setSaving(action);
    setError('');

    try {
      const response = await saveRecommendationFeedback(
        accountId,
        recommendation.id,
        fingerprint,
        action
      );

      onFeedback(response);

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Unable to save feedback.'
      );

    } finally {
      setSaving(null);
    }
  }

  return (
    <View style={{ gap: 10 }}>
      <View style={styles.divider} />

      {current === 'dismissed' ? (
        <>
          <Text style={styles.secondaryText}>
            This recommendation is dismissed.
          </Text>

          <Pressable
            accessibilityRole="button"
            disabled={saving !== null}
            onPress={() => void submit('clear')}
            style={styles.evidenceButton}
          >
            <Ionicons
              name="arrow-undo-outline"
              size={20}
              color={COLORS.blue}
            />

            <Text style={styles.evidenceButtonText}>
              Restore recommendation
            </Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text style={styles.actionTitle}>
            Was this recommendation helpful?
          </Text>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            {([
              {
                action: 'helpful',
                label: 'Helpful',
                icon: 'thumbs-up-outline',
              },
              {
                action: 'not_helpful',
                label: 'Not helpful',
                icon: 'thumbs-down-outline',
              },
            ] as const).map(item => {
              const selected = current === item.action;

              const color = selected
                ? COLORS.green
                : COLORS.blue;

              return (
                <Pressable
                  key={item.action}
                  accessibilityRole="button"
                  accessibilityState={{
                    selected,
                    disabled: saving !== null,
                  }}
                  disabled={saving !== null}
                  onPress={() => void submit(item.action)}
                  style={{
                    flex: 1,
                    minHeight: 44,
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    padding: 10,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: selected
                      ? COLORS.green
                      : COLORS.border,
                    backgroundColor: '#172033',
                  }}
                >
                  <Ionicons
                    name={item.icon}
                    size={17}
                    color={color}
                  />

                  <Text style={{
                    color,
                    fontSize: 12,
                    fontWeight: '700',
                  }}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            accessibilityRole="button"
            disabled={saving !== null}
            onPress={() => void submit('dismissed')}
            style={styles.evidenceButton}
          >
            <Ionicons
              name="eye-off-outline"
              size={18}
              color={COLORS.secondary}
            />

            <Text style={styles.evidenceButtonText}>
              Dismiss recommendation
            </Text>
          </Pressable>

          {current !== null && (
            <Pressable
              accessibilityRole="button"
              disabled={saving !== null}
              onPress={() => void submit('clear')}
              style={styles.evidenceButton}
            >
              <Text style={styles.evidenceButtonText}>
                Clear feedback
              </Text>
            </Pressable>
          )}
        </>
      )}

      {saving !== null && (
        <ActivityIndicator color={COLORS.blue} />
      )}

      {current !== null && saving === null && (
        <Text style={{
          color: COLORS.green,
          fontSize: 11,
        }}>
          Feedback saved
        </Text>
      )}

      {!!error && (
        <Text style={{
          color: COLORS.red,
          fontSize: 12,
        }}>
          {error}
        </Text>
      )}
    </View>
  );
}
