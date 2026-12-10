import { Ionicons } from '@expo/vector-icons';
import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';
import {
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
  getTransaction,
  Transaction,
} from '../../services/api';
import {
  formatMoney,
} from '../../utils/money';

export default function TransactionDetailsScreen() {
  const router = useRouter();

  const params =
    useLocalSearchParams<{
      transactionId: string;
    }>();

  const transactionId =
    Array.isArray(
      params.transactionId
    )
      ? params.transactionId[0]
      : params.transactionId;

  const [
    transaction,
    setTransaction,
  ] = useState<Transaction | null>(
    null
  );

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState('');

  const [feedback, setFeedback] =
    useState<
      'recognized' |
      'unrecognized' |
      null
    >(null);

  useEffect(() => {
    if (!transactionId) {
      return;
    }

    const load = async () => {
      try {
        setLoading(true);

        const data =
          await getTransaction(
            transactionId
          );

        setTransaction(data);
      } catch (requestError) {
        if (
          requestError instanceof Error
        ) {
          setError(
            requestError.message
          );
        } else {
          setError(
            'Unable to load transaction.'
          );
        }
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [transactionId]);

  if (loading) {
    return (
      <SafeAreaView
        style={styles.safeArea}
      >
        <View style={styles.center}>
          <ActivityIndicator />

          <Text
            style={styles.centerText}
          >
            Loading transaction...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!transaction || error) {
    return (
      <SafeAreaView
        style={styles.safeArea}
      >
        <View style={styles.center}>
          <Ionicons
            name="warning-outline"
            size={34}
            color="#F97066"
          />

          <Text style={styles.errorTitle}>
            Transaction unavailable
          </Text>

          <Text
            style={styles.centerText}
          >
            {error ||
              'Transaction not found.'}
          </Text>

          <Pressable
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace('/(tabs)/accounts')
            }
          >
            <Text
              style={styles.backLink}
            >
              Go Back
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const elevated =
    transaction.risk_level ===
    'elevated';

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
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace('/(tabs)/accounts')
            }
          >
            <Ionicons
              name="arrow-back"
              size={20}
              color="#98A2B3"
            />

            <Text style={styles.backText}>
              Transactions
            </Text>
          </Pressable>

          <View style={styles.header}>
            <View
              style={[
                styles.transactionIcon,
                elevated &&
                  styles.riskIcon,
              ]}
            >
              <Ionicons
                name={
                  elevated
                    ? 'warning-outline'
                    : 'receipt-outline'
                }
                size={27}
                color={
                  elevated
                    ? '#F97066'
                    : '#7EA1FF'
                }
              />
            </View>

            <Text style={styles.merchant}>
              {transaction.merchant}
            </Text>

            <Text
              style={[
                styles.amount,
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

            <Text style={styles.date}>
              {new Date(
                transaction.booked_at
              ).toLocaleString()}
            </Text>
          </View>

          <Text
            style={styles.sectionTitle}
          >
            Transaction details
          </Text>

          <View style={styles.card}>
            <InfoRow
              label="Description"
              value={
                transaction.description
              }
            />

            <Divider />

            <InfoRow
              label="Category"
              value={
                transaction.category
              }
            />

            <Divider />

            <InfoRow
              label="Status"
              value={
                transaction.status
              }
            />

            <Divider />

            <InfoRow
              label="Currency"
              value={
                transaction.currency
              }
            />
          </View>

          <Text
            style={styles.sectionTitle}
          >
            AI classification
          </Text>

          <View style={styles.card}>
            <InfoRow
              label="Category"
              value={
                transaction.category
              }
            />

            <Divider />

            <InfoRow
              label="Confidence"
              value={`${Math.round(
                transaction.classification_confidence *
                  100
              )}%`}
            />

            <Divider />

            <InfoRow
              label="Model version"
              value={
                transaction.classification_model_version
              }
            />
          </View>

          <Text
            style={styles.sectionTitle}
          >
            Anomaly analysis
          </Text>

          <View
            style={[
              styles.riskCard,
              elevated &&
                styles.riskCardElevated,
            ]}
          >
            <View
              style={styles.riskHeader}
            >
              <View>
                <Text
                  style={
                    styles.riskLabel
                  }
                >
                  Risk level
                </Text>

                <Text
                  style={[
                    styles.riskLevel,
                    elevated &&
                      styles.elevatedText,
                  ]}
                >
                  {
                    transaction.risk_level
                  }
                </Text>
              </View>

              <Text
                style={[
                  styles.riskScore,
                  elevated &&
                    styles.elevatedText,
                ]}
              >
                {Math.round(
                  transaction.anomaly_score *
                    100
                )}
                %
              </Text>
            </View>

            <View
              style={styles.riskDivider}
            />

            <InfoRow
              label="Model version"
              value={
                transaction.anomaly_model_version
              }
            />
          </View>

          <Text
            style={styles.sectionTitle}
          >
            Explainability
          </Text>

          <View style={styles.card}>
            {transaction.explanation.map(
              (
                explanation,
                index
              ) => (
                <View
                  key={`${explanation}-${index}`}
                >
                  <View
                    style={
                      styles.explanationRow
                    }
                  >
                    <Ionicons
                      name="information-circle-outline"
                      size={18}
                      color="#7EA1FF"
                    />

                    <Text
                      style={
                        styles.explanationText
                      }
                    >
                      {explanation}
                    </Text>
                  </View>

                  {index <
                  transaction.explanation
                    .length -
                    1 ? (
                    <Divider />
                  ) : null}
                </View>
              )
            )}
          </View>

          {elevated ? (
            <>
              <Text
                style={
                  styles.sectionTitle
                }
              >
                Your feedback
              </Text>

              <View
                style={
                  styles.feedbackCard
                }
              >
                <Text
                  style={
                    styles.feedbackText
                  }
                >
                  Do you recognize this
                  transaction?
                </Text>

                <Pressable
                  style={[
                    styles.feedbackButton,
                    feedback ===
                      'recognized' &&
                      styles.feedbackSelected,
                  ]}
                  onPress={() =>
                    setFeedback(
                      'recognized'
                    )
                  }
                >
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={19}
                    color="#4ADE80"
                  />

                  <Text
                    style={
                      styles.feedbackButtonText
                    }
                  >
                    I recognize this
                    transaction
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.feedbackButton,
                    feedback ===
                      'unrecognized' &&
                      styles.feedbackSelected,
                  ]}
                  onPress={() =>
                    setFeedback(
                      'unrecognized'
                    )
                  }
                >
                  <Ionicons
                    name="alert-circle-outline"
                    size={19}
                    color="#F97066"
                  />

                  <Text
                    style={
                      styles.feedbackButtonText
                    }
                  >
                    I don't recognize this
                    transaction
                  </Text>
                </Pressable>

                {feedback ? (
                  <Text
                    style={
                      styles.feedbackNote
                    }
                  >
                    Feedback is currently
                    stored only in the local
                    UI. Backend persistence
                    will be added later.
                  </Text>
                ) : null}
              </View>
            </>
          ) : null}

          <View
            style={styles.disclaimer}
          >
            <Ionicons
              name="shield-checkmark-outline"
              size={18}
              color="#7EA1FF"
            />

            <Text
              style={styles.disclaimerText}
            >
              AI results are advisory. An
              unusual transaction does not
              automatically mean fraud. The
              model values shown here belong
              to synthetic prototype data.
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
    paddingTop: 25,
    paddingBottom: 40,
  },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
    gap: 10,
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

  backLink: {
    color: '#7EA1FF',
    fontWeight: '700',
    marginTop: 10,
  },

  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    marginBottom: 24,
  },

  backText: {
    color: '#98A2B3',
    fontSize: 13,
  },

  header: {
    alignItems: 'center',
    marginBottom: 30,
  },

  transactionIcon: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: '#172033',
    alignItems: 'center',
    justifyContent: 'center',
  },

  riskIcon: {
    backgroundColor: '#2B1719',
  },

  merchant: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: '800',
    marginTop: 14,
  },

  amount: {
    color: '#FFFFFF',
    fontSize: 29,
    fontWeight: '800',
    marginTop: 8,
  },

  positiveAmount: {
    color: '#4ADE80',
  },

  date: {
    color: '#667085',
    fontSize: 10,
    marginTop: 7,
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
    marginBottom: 28,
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
    fontSize: 11,
  },

  infoValue: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'right',
    textTransform: 'capitalize',
  },

  divider: {
    height: 1,
    backgroundColor: '#1F2937',
  },

  riskCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 16,
    paddingHorizontal: 16,
    marginBottom: 28,
  },

  riskCardElevated: {
    backgroundColor: '#1B1114',
    borderColor: '#472227',
  },

  riskHeader: {
    minHeight: 78,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  riskLabel: {
    color: '#98A2B3',
    fontSize: 10,
  },

  riskLevel: {
    color: '#4ADE80',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 5,
    textTransform: 'capitalize',
  },

  riskScore: {
    color: '#4ADE80',
    fontSize: 25,
    fontWeight: '800',
  },

  elevatedText: {
    color: '#F97066',
  },

  riskDivider: {
    height: 1,
    backgroundColor: '#1F2937',
  },

  explanationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    paddingVertical: 15,
  },

  explanationText: {
    flex: 1,
    color: '#98A2B3',
    fontSize: 10,
    lineHeight: 16,
  },

  feedbackCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 16,
    padding: 16,
    marginBottom: 28,
  },

  feedbackText: {
    color: '#EAECF0',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 13,
  },

  feedbackButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderWidth: 1,
    borderColor: '#344054',
    borderRadius: 13,
    paddingHorizontal: 14,
    marginTop: 9,
  },

  feedbackSelected: {
    backgroundColor: '#172033',
    borderColor: '#5B8CFF',
  },

  feedbackButtonText: {
    color: '#EAECF0',
    fontSize: 10,
    fontWeight: '600',
  },

  feedbackNote: {
    color: '#667085',
    fontSize: 9,
    lineHeight: 15,
    marginTop: 13,
  },

  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    backgroundColor: '#111B31',
    borderWidth: 1,
    borderColor: '#294A8A',
    borderRadius: 14,
    padding: 14,
  },

  disclaimerText: {
    flex: 1,
    color: '#98A2B3',
    fontSize: 10,
    lineHeight: 16,
  },
});