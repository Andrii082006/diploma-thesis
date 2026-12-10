import { Link, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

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

import Svg, {
  Circle,
  Line,
  Polygon,
  Polyline,
} from 'react-native-svg';

import {
  AccountForecastResponse,
  ForecastAccount,
  ForecastHorizon,
  getAccountForecast,
  getForecastAccounts,
} from '../../services/forecast';


const COLORS = {
  background: '#0B0F17',
  card: '#111827',
  elevatedCard: '#16213A',
  border: '#1F2937',
  secondaryBorder: '#344054',

  primary: '#5B8CFF',
  primaryLight: '#7EA1FF',

  text: '#FFFFFF',
  secondary: '#98A2B3',
  muted: '#667085',

  green: '#4ADE80',
  red: '#F97066',
  yellow: '#FEC84B',
};


function money(
  amount: number | null,
  currency = 'PLN'
): string {
  if (amount === null) {
    return 'â€”';
  }

  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency,
    currencyDisplay: 'code',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount / 100);
}


function signedMoney(
  amount: number | null,
  currency = 'PLN'
): string {
  if (amount === null) {
    return 'â€”';
  }

  return `${amount > 0 ? '+' : ''}${money(
    amount,
    currency
  )}`;
}


function formatDate(value: string): string {
  const date = new Date(
    `${value}T00:00:00Z`
  );

  return new Intl.DateTimeFormat(
    'en-GB',
    {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }
  ).format(date);
}


function methodName(
  method: string | null
): string {
  switch (method) {
    case 'ridge_regression':
      return 'Ridge Regression';

    case 'historical_mean':
      return 'Historical mean';

    default:
      return 'Not available';
  }
}


export default function ForecastScreen() {
  const [accounts, setAccounts] = useState<
    ForecastAccount[]
  >([]);

  const [accountId, setAccountId] =
    useState('');

  const [horizon, setHorizon] =
    useState<ForecastHorizon>(30);

  const [forecast, setForecast] =
    useState<AccountForecastResponse | null>(
      null
    );

  const [accountsLoading, setAccountsLoading] =
    useState(true);

  const [forecastLoading, setForecastLoading] =
    useState(false);

  const [accountError, setAccountError] =
    useState('');

  const [forecastError, setForecastError] =
    useState('');

  const [accountsReload, setAccountsReload] =
    useState(0);

  const [forecastReload, setForecastReload] =
    useState(0);


  useEffect(() => {
    let active = true;

    async function loadAccounts() {
      setAccountsLoading(true);
      setAccountError('');

      try {
        const response =
          await getForecastAccounts();

        if (!active) {
          return;
        }

        setAccounts(response);

        setAccountId((previous) => {
          if (
            response.some(
              (account) =>
                account.id === previous
            )
          ) {
            return previous;
          }

          const demoAccount = response.find(
            (account) =>
              account.name ===
              'Forecast Demo Account'
          );

          return (
            demoAccount?.id ??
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
  }, [accountsReload]);


  useEffect(() => {
    if (!accountId) {
      setForecast(null);
      setForecastLoading(false);
      return;
    }

    let active = true;

    async function loadForecast() {
      setForecastLoading(true);
      setForecastError('');
      setForecast(null);

      try {
        const response =
          await getAccountForecast(
            accountId,
            horizon
          );

        if (active) {
          setForecast(response);
        }

      } catch (error) {
        if (active) {
          setForecastError(
            error instanceof Error
              ? error.message
              : 'Unable to generate forecast.'
          );
        }

      } finally {
        if (active) {
          setForecastLoading(false);
        }
      }
    }

    void loadForecast();

    return () => {
      active = false;
    };
  }, [
    accountId,
    horizon,
    forecastReload,
  ]);


  const selectedAccount = accounts.find(
    (account) =>
      account.id === accountId
  );

  const visibleForecast =
    forecast?.account_id === accountId &&
    forecast?.horizon_days === horizon
      ? forecast
      : null;

  const firstNegativePoint =
    visibleForecast?.points.find(
      (point) =>
        point.predicted_balance_minor < 0
    );


  function refresh() {
    setAccountsReload(
      (previous) => previous + 1
    );

    setForecastReload(
      (previous) => previous + 1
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
            <View style={styles.flex}>
              <Text style={styles.eyebrow}>
                AI BANKING
              </Text>

              <Text style={styles.title}>
                Financial Forecast
              </Text>

              <Text style={styles.subtitle}>
                Plan ahead with AI-powered
                financial insights.
              </Text>
            </View>

            <Pressable
              accessibilityLabel="Refresh forecast"
              style={styles.iconButton}
              onPress={refresh}
            >
              <Ionicons
                name="refresh-outline"
                size={23}
                color={COLORS.primaryLight}
              />
            </Pressable>
          </View>


          <Link
            href={"/(tabs)/recommendations" as Href}
            asChild
          >
            <Pressable
              accessibilityLabel="Open financial recommendations"
              style={styles.banner}
            >
              <Ionicons
                name="bulb-outline"
                size={24}
                color="#7EA1FF"
              />

              <View style={styles.flex}>
                <Text style={styles.bannerTitle}>
                  Financial Recommendations
                </Text>

                <Text style={styles.bannerText}>
                  Discover personalized insights based on
                  your transaction history and AI forecasts.
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={20}
                color="#7EA1FF"
              />
            </Pressable>
          </Link>
<View style={styles.banner}>
            <Ionicons
              name="sparkles-outline"
              size={24}
              color={COLORS.primaryLight}
            />

            <View style={styles.flex}>
              <Text style={styles.bannerTitle}>
                AI-powered forecasting
              </Text>

              <Text style={styles.bannerText}>
                Future cashflows are estimated
                using your transaction history
                and chronological model validation.
              </Text>
            </View>
          </View>


          <Text style={styles.sectionTitle}>
            Select account
          </Text>

          {accountsLoading ? (
            <LoadingCard
              message="Loading accounts..."
            />
          ) : accountError ? (
            <ErrorCard
              message={accountError}
              onRetry={refresh}
            />
          ) : accounts.length === 0 ? (
            <View style={styles.card}>
              <Text style={styles.secondaryText}>
                No PLN accounts are available.
              </Text>
            </View>
          ) : (
            <View style={styles.accountList}>
              {accounts.map((account) => {
                const selected =
                  account.id === accountId;

                return (
                  <Pressable
                    key={account.id}
                    accessibilityRole="button"
                    accessibilityState={{
                      selected,
                    }}
                    onPress={() =>
                      setAccountId(account.id)
                    }
                    style={[
                      styles.accountCard,
                      selected &&
                        styles.selectedAccount,
                    ]}
                  >
                    <View style={styles.accountIcon}>
                      <Ionicons
                        name="wallet-outline"
                        size={22}
                        color={COLORS.primaryLight}
                      />
                    </View>

                    <View style={styles.flex}>
                      <Text style={styles.accountName}>
                        {account.name}
                      </Text>

                      <Text style={styles.accountBalance}>
                        {money(
                          account.balance_minor,
                          account.currency
                        )}
                      </Text>
                    </View>

                    <Ionicons
                      name={
                        selected
                          ? 'checkmark-circle'
                          : 'ellipse-outline'
                      }
                      size={22}
                      color={
                        selected
                          ? COLORS.primaryLight
                          : COLORS.muted
                      }
                    />
                  </Pressable>
                );
              })}
            </View>
          )}


          <Text style={styles.sectionTitle}>
            Forecast horizon
          </Text>

          <View style={styles.horizonRow}>
            {([7, 30] as const).map(
              (days) => (
                <Pressable
                  key={days}
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: horizon === days,
                  }}
                  style={[
                    styles.horizonButton,
                    horizon === days &&
                      styles.horizonActive,
                  ]}
                  onPress={() =>
                    setHorizon(days)
                  }
                >
                  <Ionicons
                    name="calendar-outline"
                    size={18}
                    color={
                      horizon === days
                        ? COLORS.text
                        : COLORS.secondary
                    }
                  />

                  <Text
                    style={[
                      styles.horizonText,
                      horizon === days &&
                        styles.horizonTextActive,
                    ]}
                  >
                    {days} days
                  </Text>
                </Pressable>
              )
            )}
          </View>


          {forecastLoading ? (
            <LoadingCard
              message="Generating financial forecast..."
            />
          ) : forecastError ? (
            <ErrorCard
              message={forecastError}
              onRetry={refresh}
            />
          ) : visibleForecast ? (
            visibleForecast.status ===
            'insufficient_history' ? (

              <InsufficientHistoryCard
                forecast={visibleForecast}
              />

            ) : (

              <>
                <View style={styles.forecastCard}>
                  <View style={styles.forecastHeader}>
                    <View style={styles.flex}>
                      <Text style={styles.label}>
                        Projected balance
                      </Text>

                      <Text
                        style={[
                          styles.projectedBalance,

                          (
                            visibleForecast
                              .projected_balance_minor ??
                            0
                          ) < 0 &&
                            styles.negative,
                        ]}
                      >
                        {money(
                          visibleForecast
                            .projected_balance_minor,
                          visibleForecast.currency
                        )}
                      </Text>

                      <Text
                        style={[
                          styles.change,

                          (
                            visibleForecast
                              .projected_net_cashflow_minor ??
                            0
                          ) >= 0
                            ? styles.positive
                            : styles.negative,
                        ]}
                      >
                        {signedMoney(
                          visibleForecast
                            .projected_net_cashflow_minor,
                          visibleForecast.currency
                        )}
                        {' projected change'}
                      </Text>
                    </View>

                    <View style={styles.forecastIcon}>
                      <Ionicons
                        name="trending-up-outline"
                        color={COLORS.primaryLight}
                        size={25}
                      />
                    </View>
                  </View>

                  <BalanceChart
                    forecast={visibleForecast}
                  />

                  <View style={styles.chartFooter}>
                    <Text style={styles.smallText}>
                      {formatDate(
                        visibleForecast.as_of
                      )}
                    </Text>

                    <Text style={styles.smallText}>
                      {formatDate(
                        visibleForecast.points[
                          visibleForecast.points.length - 1
                        ]?.date ??
                        visibleForecast.as_of
                      )}
                    </Text>
                  </View>

                  <View style={styles.legend}>
                    <View style={styles.legendDot} />

                    <Text style={styles.smallText}>
                      Predicted account balance
                    </Text>
                  </View>
                </View>


                <View style={styles.metricRow}>
                  <MetricCard
                    icon="arrow-down-outline"
                    label="Projected inflow"
                    value={money(
                      visibleForecast
                        .projected_income_minor,
                      visibleForecast.currency
                    )}
                    color={COLORS.green}
                  />

                  <MetricCard
                    icon="arrow-up-outline"
                    label="Projected outflow"
                    value={money(
                      visibleForecast
                        .projected_expense_minor,
                      visibleForecast.currency
                    )}
                    color={COLORS.red}
                  />
                </View>


                <View style={styles.metricRow}>
                  <MetricCard
                    icon="wallet-outline"
                    label="Starting balance"
                    value={money(
                      visibleForecast
                        .current_balance_minor,
                      visibleForecast.currency
                    )}
                    color={COLORS.primaryLight}
                  />

                  <MetricCard
                    icon="cash-outline"
                    label="Live balance"
                    value={money(
                      visibleForecast
                        .live_balance_minor,
                      visibleForecast.currency
                    )}
                    color={COLORS.primaryLight}
                  />
                </View>


                {firstNegativePoint ? (
                  <View style={styles.warningCard}>
                    <Ionicons
                      name="warning-outline"
                      size={26}
                      color={COLORS.yellow}
                    />

                    <View style={styles.flex}>
                      <Text style={styles.warningTitle}>
                        Projected negative balance
                      </Text>

                      <Text style={styles.warningText}>
                        The estimated account balance
                        falls below zero on{' '}
                        {formatDate(
                          firstNegativePoint.date
                        )}.
                      </Text>

                      <Text style={styles.warningText}>
                        This is a forecast, not a
                        guaranteed financial outcome.
                      </Text>
                    </View>
                  </View>
                ) : (
                  <View style={styles.successCard}>
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={24}
                      color={COLORS.green}
                    />

                    <View style={styles.flex}>
                      <Text style={styles.successTitle}>
                        Positive balance forecast
                      </Text>

                      <Text style={styles.secondaryText}>
                        The projected balance does not
                        fall below zero during the
                        selected forecast period.
                      </Text>
                    </View>
                  </View>
                )}


                <Text style={styles.sectionTitle}>
                  Model information
                </Text>

                <View style={styles.card}>
                  <InfoRow
                    label="Algorithm"
                    value={methodName(
                      visibleForecast.method
                    )}
                  />

                  <Divider />

                  <InfoRow
                    label="Model version"
                    value={
                      visibleForecast.model_version
                    }
                  />

                  <Divider />

                  <InfoRow
                    label="History"
                    value={
                      `${visibleForecast.history_days} days`
                    }
                  />

                  <Divider />

                  <InfoRow
                    label="Data source"
                    value={
                      visibleForecast.data_source ===
                      'mongodb'
                        ? 'MongoDB'
                        : visibleForecast.data_source
                    }
                  />

                  <Divider />

                  <InfoRow
                    label="Validation folds"
                    value={String(
                      visibleForecast.backtest_folds
                    )}
                  />

                  <Divider />

                  <InfoRow
                    label="History timezone"
                    value={
                      visibleForecast.history_timezone
                    }
                  />

                  <Divider />

                  <InfoRow
                    label="Forecast origin"
                    value={
                      visibleForecast.as_of
                    }
                  />
                </View>


                {visibleForecast.backtest_folds > 0 ? (
                  <>
                    <Text style={styles.sectionTitle}>
                      Model validation
                    </Text>

                    <ValidationCard
                      forecast={visibleForecast}
                    />
                  </>
                ) : (
                  <View style={styles.banner}>
                    <Ionicons
                      name="information-circle-outline"
                      color={COLORS.primaryLight}
                      size={22}
                    />

                    <Text
                      style={[
                        styles.bannerText,
                        styles.flex,
                      ]}
                    >
                      The available history is too
                      short for model comparison.
                      The historical mean is used
                      as the baseline forecast.
                    </Text>
                  </View>
                )}


                <Text style={styles.sectionTitle}>
                  Daily forecast
                </Text>

                <View style={styles.card}>
                  {visibleForecast.points.map(
                    (point, index) => (
                      <View key={point.date}>
                        {index > 0 && <Divider />}

                        <View style={styles.dailyRow}>
                          <View style={styles.flex}>
                            <Text style={styles.dailyDate}>
                              {formatDate(point.date)}
                            </Text>

                            <Text
                              style={[
                                styles.dailyNet,

                                point
                                  .predicted_net_cashflow_minor
                                  >= 0
                                  ? styles.positive
                                  : styles.negative,
                              ]}
                            >
                              {signedMoney(
                                point
                                  .predicted_net_cashflow_minor,
                                visibleForecast.currency
                              )}
                            </Text>
                          </View>

                          <Text
                            style={[
                              styles.dailyBalance,

                              point
                                .predicted_balance_minor
                                < 0 &&
                                styles.negative,
                            ]}
                          >
                            {money(
                              point
                                .predicted_balance_minor,
                              visibleForecast.currency
                            )}
                          </Text>
                        </View>
                      </View>
                    )
                  )}
                </View>


                <Text style={styles.sectionTitle}>
                  Model explanation
                </Text>

                <View style={styles.card}>
                  {visibleForecast.explanation.map(
                    (item, index) => (
                      <View
                        key={`${index}-${item}`}
                        style={styles.explanationRow}
                      >
                        <View
                          style={styles.explanationDot}
                        />

                        <Text
                          style={styles.explanationText}
                        >
                          {item}
                        </Text>
                      </View>
                    )
                  )}
                </View>
              </>
            )
          ) : selectedAccount ? (
            <LoadingCard
              message="Preparing forecast..."
            />
          ) : null}


          <View style={styles.disclaimer}>
            <Ionicons
              name="flask-outline"
              size={20}
              color={COLORS.primaryLight}
            />

            <Text style={styles.disclaimerText}>
              AI Banking is an educational prototype
              using synthetic financial data.
              Forecasts are estimates and do not
              guarantee future financial outcomes.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}


function BalanceChart({
  forecast,
}: {
  forecast: AccountForecastResponse;
}) {
  const values = [
    forecast.current_balance_minor,

    ...forecast.points.map(
      (point) =>
        point.predicted_balance_minor
    ),
  ];

  const width = 320;
  const height = 170;
  const padding = 12;

  const minimum = Math.min(...values);
  const maximum = Math.max(...values);

  const range = Math.max(
    maximum - minimum,
    100
  );

  const lower = minimum - range * 0.1;
  const upper = maximum + range * 0.1;

  const coordinates = values.map(
    (value, index) => ({
      x:
        padding +
        (
          index /
          Math.max(values.length - 1, 1)
        ) *
        (width - padding * 2),

      y:
        padding +
        (
          (upper - value) /
          (upper - lower)
        ) *
        (height - padding * 2),
    })
  );

  const linePoints = coordinates
    .map(
      (point) => `${point.x},${point.y}`
    )
    .join(' ');

  const first = coordinates[0];

  const last = coordinates[
    coordinates.length - 1
  ];

  const areaPoints = [
    `${first.x},${height - padding}`,
    linePoints,
    `${last.x},${height - padding}`,
  ].join(' ');

  const zeroVisible =
    lower <= 0 && upper >= 0;

  const zeroY =
    padding +
    (
      upper /
      (upper - lower)
    ) *
    (height - padding * 2);

  return (
    <View style={styles.chartContainer}>
      <Text style={styles.chartAxis}>
        {money(maximum, forecast.currency)}
      </Text>

      <Svg
        width="100%"
        height={190}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
      >
        {[0, 1, 2, 3, 4].map(
          (index) => {
            const y =
              padding +
              (index / 4) *
              (height - padding * 2);

            return (
              <Line
                key={index}
                x1={padding}
                x2={width - padding}
                y1={y}
                y2={y}
                stroke="#344054"
                strokeWidth={1}
                strokeDasharray="4 4"
              />
            );
          }
        )}

        <Polygon
          points={areaPoints}
          fill={COLORS.primary}
          fillOpacity={0.12}
        />

        {zeroVisible && (
          <Line
            x1={padding}
            x2={width - padding}
            y1={zeroY}
            y2={zeroY}
            stroke={COLORS.red}
            strokeWidth={1.5}
            strokeDasharray="5 4"
          />
        )}

        <Polyline
          points={linePoints}
          fill="none"
          stroke={COLORS.primaryLight}
          strokeWidth={2.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <Circle
          cx={first.x}
          cy={first.y}
          r={3.5}
          fill={COLORS.primaryLight}
        />

        <Circle
          cx={last.x}
          cy={last.y}
          r={4.5}
          fill={COLORS.primaryLight}
          stroke={COLORS.text}
          strokeWidth={1.5}
        />
      </Svg>

      <Text style={styles.chartAxis}>
        {money(minimum, forecast.currency)}
      </Text>

      {zeroVisible && (
        <Text style={styles.zeroLabel}>
          Red dashed line: zero balance
        </Text>
      )}
    </View>
  );
}


function MetricCard({
  icon,
  label,
  value,
  color,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <View style={styles.metricCard}>
      <Ionicons
        name={icon}
        size={22}
        color={color}
      />

      <Text style={styles.metricLabel}>
        {label}
      </Text>

      <Text
        style={[
          styles.metricValue,
          { color },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}


function ValidationCard({
  forecast,
}: {
  forecast: AccountForecastResponse;
}) {
  const baseline =
    forecast.baseline_mae_minor;

  const ridge =
    forecast.ridge_mae_minor;

  const maximum = Math.max(
    baseline ?? 0,
    ridge ?? 0,
    1
  );

  const improvement =
    baseline !== null &&
    ridge !== null &&
    baseline > 0
      ? (
          (baseline - ridge) /
          baseline
        ) * 100
      : null;

  return (
    <View style={styles.card}>
      <Text style={styles.validationTitle}>
        Mean Absolute Error
      </Text>

      <Text style={styles.secondaryText}>
        Lower validation error indicates
        better historical forecasting performance.
      </Text>

      <ValidationBar
        label="Historical mean"
        value={baseline}
        maximum={maximum}
        currency={forecast.currency}
        selected={
          forecast.method ===
          'historical_mean'
        }
      />

      <ValidationBar
        label="Ridge Regression"
        value={ridge}
        maximum={maximum}
        currency={forecast.currency}
        selected={
          forecast.method ===
          'ridge_regression'
        }
      />

      <Divider />

      <InfoRow
        label="Selected method"
        value={methodName(
          forecast.method
        )}
      />

      <InfoRow
        label="Validation MAE"
        value={money(
          forecast.validation_mae_minor,
          forecast.currency
        )}
      />

      {improvement !== null &&
        improvement > 0 && (
          <Text style={styles.improvement}>
            Ridge Regression achieved{' '}
            {improvement.toFixed(1)}%
            {' lower validation MAE.'}
          </Text>
        )}
    </View>
  );
}


function ValidationBar({
  label,
  value,
  maximum,
  currency,
  selected,
}: {
  label: string;
  value: number | null;
  maximum: number;
  currency: string;
  selected: boolean;
}) {
  const percentage = Math.max(
    0,
    Math.min(
      100,
      ((value ?? 0) / maximum) * 100
    )
  );

  return (
    <View style={styles.validationBar}>
      <View style={styles.validationBarHeader}>
        <Text style={styles.secondaryText}>
          {label}
        </Text>

        <Text style={styles.validationValue}>
          {money(value, currency)}
        </Text>
      </View>

      <View style={styles.barTrack}>
        <View
          style={[
            styles.barFill,
            {
              width: `${percentage}%`,

              backgroundColor: selected
                ? COLORS.green
                : COLORS.muted,
            },
          ]}
        />
      </View>

      {selected && (
        <Text style={styles.selectedMethod}>
          Selected method
        </Text>
      )}
    </View>
  );
}


function InsufficientHistoryCard({
  forecast,
}: {
  forecast: AccountForecastResponse;
}) {
  const progress = Math.min(
    100,

    (
      forecast.history_days /
      Math.max(
        forecast.minimum_history_days,
        1
      )
    ) * 100
  );

  return (
    <View style={styles.insufficientCard}>
      <Ionicons
        name="hourglass-outline"
        size={32}
        color={COLORS.yellow}
      />

      <Text style={styles.insufficientTitle}>
        Not enough transaction history
      </Text>

      <Text style={styles.secondaryText}>
        At least {forecast.minimum_history_days}
        {' complete days of history are required '}
        to generate a forecast.
      </Text>

      <View style={styles.progressHeader}>
        <Text style={styles.secondaryText}>
          Available history
        </Text>

        <Text style={styles.validationValue}>
          {forecast.history_days}/
          {forecast.minimum_history_days} days
        </Text>
      </View>

      <View style={styles.barTrack}>
        <View
          style={[
            styles.barFill,
            {
              width: `${progress}%`,
              backgroundColor: COLORS.yellow,
            },
          ]}
        />
      </View>

      <Text style={styles.smallText}>
        No forecast was generated.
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


function Divider() {
  return (
    <View style={styles.divider} />
  );
}


function LoadingCard({
  message,
}: {
  message: string;
}) {
  return (
    <View style={styles.loadingCard}>
      <ActivityIndicator
        size="large"
        color={COLORS.primary}
      />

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
        size={27}
        color={COLORS.red}
      />

      <Text style={styles.errorTitle}>
        Unable to load data
      </Text>

      <Text style={styles.errorText}>
        {message}
      </Text>

      <Pressable
        style={styles.retryButton}
        onPress={onRetry}
      >
        <Ionicons
          name="refresh-outline"
          size={18}
          color={COLORS.text}
        />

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
    color: COLORS.primaryLight,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 8,
  },

  title: {
    color: COLORS.text,
    fontSize: 29,
    fontWeight: '800',
  },

  subtitle: {
    color: COLORS.secondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 7,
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
    marginTop: 12,
  },

  bannerTitle: {
    color: '#B2CCFF',
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 5,
  },

  bannerText: {
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 18,
  },

  sectionTitle: {
    color: COLORS.text,
    fontSize: 17,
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
    gap: 13,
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
    fontSize: 13,
    fontWeight: '700',
  },

  accountBalance: {
    color: COLORS.secondary,
    fontSize: 11,
    marginTop: 5,
  },

  horizonRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },

  horizonButton: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.card,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
  },

  horizonActive: {
    backgroundColor: '#294A8A',
    borderColor: COLORS.primary,
  },

  horizonText: {
    color: COLORS.secondary,
    fontSize: 13,
    fontWeight: '700',
  },

  horizonTextActive: {
    color: COLORS.text,
  },

  forecastCard: {
    padding: 18,
    backgroundColor: COLORS.elevatedCard,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#294A8A',
  },

  forecastHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },

  label: {
    fontSize: 12,
    color: COLORS.secondary,
  },

  projectedBalance: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: '800',
    marginTop: 8,
  },

  change: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 6,
  },

  positive: {
    color: COLORS.green,
  },

  negative: {
    color: COLORS.red,
  },

  forecastIcon: {
    width: 47,
    height: 47,
    borderRadius: 15,
    backgroundColor: '#203354',
    alignItems: 'center',
    justifyContent: 'center',
  },

  chartContainer: {
    marginTop: 24,
  },

  chartAxis: {
    color: COLORS.secondary,
    fontSize: 10,
    textAlign: 'right',
  },

  chartFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },

  zeroLabel: {
    color: COLORS.red,
    fontSize: 10,
    marginTop: 8,
  },

  smallText: {
    color: COLORS.secondary,
    fontSize: 10,
    lineHeight: 16,
  },

  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 18,
  },

  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.primaryLight,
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
    fontSize: 17,
    fontWeight: '800',
    marginTop: 7,
  },

  warningCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#241D0F',
    borderWidth: 1,
    borderColor: '#5C4717',
    borderRadius: 15,
    padding: 16,
    marginTop: 16,
  },

  warningTitle: {
    color: COLORS.yellow,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 5,
  },

  warningText: {
    color: '#D0D5DD',
    fontSize: 11,
    lineHeight: 18,
    marginTop: 4,
  },

  successCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#14271E',
    borderWidth: 1,
    borderColor: '#1F4634',
    borderRadius: 15,
    padding: 16,
    marginTop: 16,
  },

  successTitle: {
    color: COLORS.green,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 6,
  },

  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },

  secondaryText: {
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 18,
  },

  infoRow: {
    minHeight: 47,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
  },

  infoLabel: {
    color: COLORS.secondary,
    fontSize: 11,
  },

  infoValue: {
    flex: 1,
    color: COLORS.text,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '700',
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  validationTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 6,
  },

  validationBar: {
    marginTop: 20,
    marginBottom: 12,
  },

  validationBarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 9,
  },

  validationValue: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },

  barTrack: {
    height: 9,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#263244',
  },

  barFill: {
    height: '100%',
    borderRadius: 6,
  },

  selectedMethod: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.green,
    marginTop: 7,
  },

  improvement: {
    color: COLORS.green,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 10,
  },

  dailyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 58,
  },

  dailyDate: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },

  dailyNet: {
    fontSize: 11,
    marginTop: 5,
  },

  dailyBalance: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },

  explanationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginVertical: 6,
  },

  explanationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 6,
    backgroundColor: COLORS.primaryLight,
  },

  explanationText: {
    flex: 1,
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 17,
  },

  loadingCard: {
    minHeight: 150,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },

  insufficientCard: {
    padding: 20,
    gap: 12,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: '#5C4717',
    borderRadius: 17,
  },

  insufficientTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '800',
  },

  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },

  errorCard: {
    padding: 18,
    gap: 12,
    borderRadius: 16,
    backgroundColor: '#281417',
    borderWidth: 1,
    borderColor: '#5A292F',
  },

  errorTitle: {
    color: COLORS.red,
    fontSize: 16,
    fontWeight: '800',
  },

  errorText: {
    color: '#D0D5DD',
    fontSize: 12,
    lineHeight: 18,
  },

  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
  },

  retryText: {
    color: COLORS.text,
    fontWeight: '800',
    fontSize: 12,
  },

  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 24,
    padding: 15,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  disclaimerText: {
    flex: 1,
    fontSize: 10,
    color: COLORS.secondary,
    lineHeight: 17,
  },
});