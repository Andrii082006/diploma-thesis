import { Ionicons } from '@expo/vector-icons';
import { randomUUID } from 'expo-crypto';

import {
  Href,
  useLocalSearchParams,
  useRouter,
} from 'expo-router';

import {
  useState,
  useRef,
} from 'react';

import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  ApiError,
} from '../../../services/api';

import {
  createSyntheticTransaction,
  CreateSyntheticTransactionResponse,
} from '../../../services/transaction-creation';

import {
  formatMoney,
} from '../../../utils/money';


type TransactionType =
  | 'expense'
  | 'income';


function parseAmountMinor(
  value: string
): number | null {
  const normalized =
    value
      .trim()
      .replace(',', '.');

  if (!normalized) {
    return null;
  }

  const amount =
    Number(normalized);

  if (
    !Number.isFinite(amount)
    || amount <= 0
  ) {
    return null;
  }

  const amountMinor =
    Math.round(
      amount * 100
    );

  if (amountMinor <= 0) {
    return null;
  }

  return amountMinor;
}


export default function AddTransactionScreen() {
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
    transactionType,
    setTransactionType,
  ] = useState<TransactionType>(
    'expense'
  );

  const [
    merchant,
    setMerchant,
  ] = useState('');

  const [
    description,
    setDescription,
  ] = useState('');

  const [
    amount,
    setAmount,
  ] = useState('');

  const [
    sending,
    setSending,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState('');

  const [
    result,
    setResult,
  ] = useState<
    CreateSyntheticTransactionResponse
    | null
  >(null);


  const inFlight = useRef(false);
  const pendingIntent = useRef<{ fingerprint: string; key: string } | null>(null);

  const goToAccount = () => {
    if (!accountId) {
      router.replace(
        '/(tabs)/accounts'
      );

      return;
    }

    router.replace(
      {
        pathname:
          '/accounts/[accountId]',

        params: {
          accountId,
        },
      } as Href
    );
  };


  const resetForm = () => {
    pendingIntent.current = null;
    setTransactionType(
      'expense'
    );

    setMerchant('');
    setDescription('');
    setAmount('');
    setError('');
    setResult(null);
  };


  const submit = async () => {
    if (inFlight.current || result) return;
    if (!accountId) {
      setError(
        'Account identifier is missing.'
      );

      return;
    }

    const trimmedMerchant =
      merchant.trim();

    const trimmedDescription =
      description.trim();

    if (!trimmedMerchant) {
      setError(
        'Enter a merchant name.'
      );

      return;
    }

    if (!trimmedDescription) {
      setError(
        'Enter a transaction description.'
      );

      return;
    }

    const amountMinor =
      parseAmountMinor(
        amount
      );

    if (
      amountMinor === null
    ) {
      setError(
        'Enter a valid amount greater than 0.'
      );

      return;
    }

    const signedAmount =
      transactionType ===
      'expense'
        ? -amountMinor
        : amountMinor;

    const payload = {
      merchant: trimmedMerchant,
      description: trimmedDescription,
      amount_minor: signedAmount,
    };
    const fingerprint = JSON.stringify([accountId, payload]);
    if (pendingIntent.current && pendingIntent.current.fingerprint !== fingerprint) {
      setError('A previous submission is unresolved. Restore its original values and retry, or check transaction history before starting a new operation.');
      return;
    }

    const hadPendingIntent = pendingIntent.current !== null;
    inFlight.current = true;
    setSending(true);
    setError('');
    try {
      if (!pendingIntent.current) {
        pendingIntent.current = { fingerprint, key: randomUUID() };
      }
      const response = await createSyntheticTransaction(
        accountId, payload, pendingIntent.current.key
      );

      setResult(
        response
      );
    } catch (requestError) {
      if (
        requestError instanceof
          ApiError
        && (
          requestError.status ===
            401
          || requestError.status ===
            403
        )
      ) {
        router.replace(
          '/(auth)/sign-in'
        );

        return;
      }

      if (
        requestError instanceof
          ApiError
      ) {
        if (
          requestError.status ===
          503
        ) {
          setError(
            'The AI service is unavailable. Make sure it is running on port 8001.'
          );

          return;
        }

        if (!hadPendingIntent && requestError.status === 422) {
          pendingIntent.current = null;
        }
        setError(
          requestError.message
        );

        return;
      }

      if (
        requestError instanceof
          Error
      ) {
        setError(
          requestError.message
        );

        return;
      }

      setError(
        'Unable to create transaction.'
      );
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  };


  const openTransactions = () => {
    if (!accountId) {
      return;
    }

    router.replace(
      {
        pathname:
          '/accounts/[accountId]/transactions',

        params: {
          accountId,
        },
      } as Href
    );
  };


  if (result) {
    const confidence =
      Math.round(
        result
          .classification_confidence
        * 100
      );

    const classificationThreshold =
      Math.round(
        result
          .confidence_threshold
        * 100
      );

    const anomalyScore =
      Math.round(
        result
          .anomaly_score
        * 100
      );

    const anomalyThreshold =
      Math.round(
        result
          .anomaly_threshold
        * 100
      );

    const elevated =
      result.risk_level ===
      'elevated';

    const income =
      result.amount_minor > 0;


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
              style={styles.backButton}
              onPress={
                goToAccount
              }
            >
              <Ionicons
                name="arrow-back"
                size={20}
                color="#98A2B3"
              />

              <Text
                style={styles.backText}
              >
                Account
              </Text>
            </Pressable>

            <View
              style={styles.successHeader}
            >
              <View
                style={styles.successIcon}
              >
                <Ionicons
                  name="checkmark"
                  size={30}
                  color="#4ADE80"
                />
              </View>

              <Text
                style={styles.successTitle}
              >
                Transaction created
              </Text>

              <Text
                style={styles.successText}
              >
                Two ML models evaluated
                this synthetic transaction
                before it was saved in
                MongoDB.
              </Text>
            </View>

            <View
              style={styles.amountCard}
            >
              <Text
                style={styles.amountLabel}
              >
                Transaction amount
              </Text>

              <Text
                style={[
                  styles.amountValue,

                  income
                    ? styles.positive
                    : styles.negative,
                ]}
              >
                {income
                  ? '+'
                  : '-'}

                {formatMoney(
                  result.amount_minor,
                  result.currency
                )}
              </Text>

              <Text
                style={styles.merchant}
              >
                {result.merchant}
              </Text>

              <Text
                style={styles.description}
              >
                {result.description}
              </Text>
            </View>


            <SectionHeader
              icon="pricetag-outline"
              title="Category classification"
              subtitle={
                result
                  .classification_model_version
              }
            />

            <View
              style={styles.resultCard}
            >
              <InfoRow
                label="Assigned category"
                value={
                  result.category
                }
              />

              <Divider />

              <InfoRow
                label="Model prediction"
                value={
                  result
                    .predicted_category
                }
              />

              <Divider />

              <InfoRow
                label="Confidence"
                value={
                  `${confidence}%`
                }
              />

              <Divider />

              <InfoRow
                label="Review threshold"
                value={
                  `${classificationThreshold}%`
                }
              />

              <Divider />

              <InfoRow
                label="Model"
                value={
                  result
                    .classification_model_version
                }
              />

              <Divider />

              <InfoRow
                label="Source"
                value={
                  result
                    .classification_source
                }
              />
            </View>


            {result.review_required ? (
              <StatusCard
                type="warning"
                title="Category needs review"
                text={
                  'Classification confidence is below the configured threshold. The transaction was stored as Uncategorized.'
                }
              />
            ) : (
              <StatusCard
                type="success"
                title="Category accepted"
                text={
                  'Classification confidence meets the configured backend threshold.'
                }
              />
            )}


            <SectionHeader
              icon="pulse-outline"
              title="Anomaly detection"
              subtitle={
                result
                  .anomaly_model_version
              }
            />

            <View
              style={styles.resultCard}
            >
              <InfoRow
                label="Risk level"
                value={
                  elevated
                    ? 'Elevated'
                    : 'Normal'
                }
                valueStyle={
                  elevated
                    ? styles.elevatedText
                    : styles.normalText
                }
              />

              <Divider />

              <InfoRow
                label="Anomaly score"
                value={
                  `${anomalyScore}%`
                }
                valueStyle={
                  elevated
                    ? styles.elevatedText
                    : undefined
                }
              />

              <Divider />

              <InfoRow
                label="Risk threshold"
                value={
                  `${anomalyThreshold}%`
                }
              />

              <Divider />

              <InfoRow
                label="Category input"
                value={
                  result
                    .anomaly_category
                }
              />

              <Divider />

              <InfoRow
                label="Model"
                value={
                  result
                    .anomaly_model_version
                }
              />

              <Divider />

              <InfoRow
                label="Source"
                value={
                  result
                    .anomaly_source
                }
              />
            </View>


            {elevated ? (
              <StatusCard
                type="danger"
                title="Elevated anomaly risk"
                text={
                  'This transaction is unusually different from the synthetic normal transaction profile. An anomaly does not automatically mean fraud.'
                }
              />
            ) : (
              <StatusCard
                type="success"
                title="No elevated anomaly detected"
                text={
                  'The anomaly score is below the configured elevated-risk threshold.'
                }
              />
            )}


            <Text
              style={styles.sectionTitle}
            >
              Model explanation
            </Text>

            <View
              style={styles.explanationCard}
            >
              {result
                .anomaly_explanation
                .map(
                  (
                    explanation,
                    index
                  ) => (
                    <View
                      key={
                        `${index}-${explanation}`
                      }
                      style={
                        styles.explanationRow
                      }
                    >
                      <View
                        style={
                          styles.explanationDot
                        }
                      />

                      <Text
                        style={
                          styles.explanationText
                        }
                      >
                        {explanation}
                      </Text>
                    </View>
                  )
                )}
            </View>


            <Text
              style={styles.sectionTitle}
            >
              Account
            </Text>

            <View
              style={styles.balanceCard}
            >
              <Text
                style={styles.balanceLabel}
              >
                Balance after this transaction
              </Text>

              <Text
                style={styles.balanceValue}
              >
                {formatMoney(
                  result
                    .new_balance_minor,
                  result.currency
                )}
              </Text>
            </View>


            <Pressable
              style={styles.primaryButton}
              onPress={
                openTransactions
              }
            >
              <Ionicons
                name="receipt-outline"
                size={19}
                color="#FFFFFF"
              />

              <Text
                style={
                  styles.primaryButtonText
                }
              >
                View transactions
              </Text>
            </Pressable>


            <Pressable
              style={
                styles.secondaryButton
              }
              onPress={
                resetForm
              }
            >
              <Ionicons
                name="add-outline"
                size={18}
                color="#B2CCFF"
              />

              <Text
                style={
                  styles.secondaryButtonText
                }
              >
                Add another transaction
              </Text>
            </Pressable>


            <View
              style={styles.prototypeCard}
            >
              <Ionicons
                name="flask-outline"
                size={18}
                color="#7EA1FF"
              />

              <Text
                style={styles.prototypeText}
              >
                Anomaly score represents
                relative abnormality in the
                synthetic model dataset.
                It is not a probability of
                fraud.
              </Text>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }


  return (
    <SafeAreaView
      style={styles.safeArea}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}

        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : undefined
        }
      >
        <ScrollView
          contentContainerStyle={
            styles.scrollContent
          }

          keyboardShouldPersistTaps="handled"

          showsVerticalScrollIndicator={
            false
          }
        >
          <View
            style={styles.container}
          >
            <Pressable
              style={styles.backButton}

              onPress={
                goToAccount
              }
            >
              <Ionicons
                name="arrow-back"
                size={20}
                color="#98A2B3"
              />

              <Text
                style={styles.backText}
              >
                Account
              </Text>
            </Pressable>


            <View
              style={styles.header}
            >
              <View
                style={{ flex: 1 }}
              >
                <Text
                  style={styles.title}
                >
                  Add transaction
                </Text>

                <Text
                  style={styles.subtitle}
                >
                  Create a synthetic
                  transaction and evaluate
                  it with category and
                  anomaly ML models.
                </Text>
              </View>

              <View
                style={styles.headerIcon}
              >
                <Ionicons
                  name="sparkles-outline"
                  size={24}
                  color="#7EA1FF"
                />
              </View>
            </View>


            <View
              style={styles.mlCard}
            >
              <Ionicons
                name="hardware-chip-outline"
                size={21}
                color="#7EA1FF"
              />

              <View style={{ flex: 1 }}>
                <Text
                  style={styles.mlTitle}
                >
                  Two-model ML pipeline
                </Text>

                <Text
                  style={styles.mlText}
                >
                  Category classification
                  runs first. Its prediction
                  is then used together with
                  amount and transaction time
                  by the anomaly detector.
                </Text>
              </View>
            </View>


            <Text
              style={styles.fieldLabel}
            >
              Transaction type
            </Text>

            <View
              style={styles.typeRow}
            >
              <Pressable
                style={[
                  styles.typeButton,

                  transactionType ===
                    'expense'
                    && styles.expenseActive,
                ]}

                onPress={() =>
                  setTransactionType(
                    'expense'
                  )
                }
              >
                <Ionicons
                  name="arrow-up-outline"
                  size={19}

                  color={
                    transactionType ===
                    'expense'
                      ? '#FFFFFF'
                      : '#98A2B3'
                  }
                />

                <Text
                  style={styles.typeText}
                >
                  Expense
                </Text>
              </Pressable>


              <Pressable
                style={[
                  styles.typeButton,

                  transactionType ===
                    'income'
                    && styles.incomeActive,
                ]}

                onPress={() =>
                  setTransactionType(
                    'income'
                  )
                }
              >
                <Ionicons
                  name="arrow-down-outline"
                  size={19}

                  color={
                    transactionType ===
                    'income'
                      ? '#FFFFFF'
                      : '#98A2B3'
                  }
                />

                <Text
                  style={styles.typeText}
                >
                  Income
                </Text>
              </Pressable>
            </View>


            <Text
              style={styles.fieldLabel}
            >
              Merchant
            </Text>

            <TextInput
              style={styles.input}

              value={merchant}

              onChangeText={
                setMerchant
              }

              placeholder="e.g. Local Supermarket"

              placeholderTextColor="#475467"

              maxLength={100}

              editable={!sending}
            />


            <Text
              style={styles.fieldLabel}
            >
              Description
            </Text>

            <TextInput
              style={[
                styles.input,
                styles.descriptionInput,
              ]}

              value={description}

              onChangeText={
                setDescription
              }

              placeholder="e.g. Weekly groceries and vegetables"

              placeholderTextColor="#475467"

              maxLength={250}

              multiline

              textAlignVertical="top"

              editable={!sending}
            />


            <Text
              style={styles.fieldLabel}
            >
              Amount
            </Text>

            <View
              style={styles.amountInputRow}
            >
              <TextInput
                style={styles.amountInput}

                value={amount}

                onChangeText={
                  setAmount
                }

                placeholder="72.50"

                placeholderTextColor="#475467"

                keyboardType="decimal-pad"

                editable={!sending}
              />

              <View
                style={styles.currencyBadge}
              >
                <Text
                  style={styles.currencyText}
                >
                  PLN
                </Text>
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

                <Text
                  style={styles.errorText}
                >
                  {error}
                </Text>
              </View>
            ) : null}


            <Pressable
              style={[
                styles.primaryButton,

                sending
                  && styles.disabled,
              ]}

              disabled={sending}

              onPress={submit}
            >
              {sending ? (
                <>
                  <ActivityIndicator
                    size="small"
                    color="#FFFFFF"
                  />

                  <Text
                    style={
                      styles.primaryButtonText
                    }
                  >
                    Running ML models...
                  </Text>
                </>
              ) : (
                <>
                  <Ionicons
                    name="sparkles-outline"
                    size={19}
                    color="#FFFFFF"
                  />

                  <Text
                    style={
                      styles.primaryButtonText
                    }
                  >
                    Analyze and save
                  </Text>
                </>
              )}
            </Pressable>


            <Text
              style={styles.sectionTitle}
            >
              ML pipeline
            </Text>

            <View
              style={styles.pipelineCard}
            >
              <PipelineRow
                number="1"
                title="Category classifier"
                text={
                  'Predicts Food, Transport, Shopping, Subscriptions, Income or Transfer.'
                }
              />

              <PipelineDivider />

              <PipelineRow
                number="2"
                title="Confidence policy"
                text={
                  'Weak category predictions are marked for review.'
                }
              />

              <PipelineDivider />

              <PipelineRow
                number="3"
                title="Anomaly detector"
                text={
                  'Category-specific Isolation Forest evaluates amount and transaction time.'
                }
              />

              <PipelineDivider />

              <PipelineRow
                number="4"
                title="MongoDB"
                text={
                  'Stores both model results and updates the synthetic balance.'
                }
              />
            </View>


            <View
              style={styles.prototypeCard}
            >
              <Ionicons
                name="information-circle-outline"
                size={18}
                color="#7EA1FF"
              />

              <Text
                style={styles.prototypeText}
              >
                This feature uses only
                synthetic educational
                transactions and does not
                perform real banking
                operations.
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}


function SectionHeader({
  icon,
  title,
  subtitle,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
}) {
  return (
    <View
      style={styles.sectionHeader}
    >
      <View
        style={styles.sectionIcon}
      >
        <Ionicons
          name={icon}
          size={18}
          color="#7EA1FF"
        />
      </View>

      <View>
        <Text
          style={styles.sectionHeaderTitle}
        >
          {title}
        </Text>

        <Text
          style={styles.sectionSubtitle}
        >
          {subtitle}
        </Text>
      </View>
    </View>
  );
}


function InfoRow({
  label,
  value,
  valueStyle,
}: {
  label: string;
  value: string;
  valueStyle?: object;
}) {
  return (
    <View
      style={styles.infoRow}
    >
      <Text
        style={styles.infoLabel}
      >
        {label}
      </Text>

      <Text
        style={[
          styles.infoValue,
          valueStyle,
        ]}
      >
        {value}
      </Text>
    </View>
  );
}


function Divider() {
  return (
    <View
      style={styles.divider}
    />
  );
}


function StatusCard({
  type,
  title,
  text,
}: {
  type:
    | 'success'
    | 'warning'
    | 'danger';

  title: string;
  text: string;
}) {
  const config = {
    success: {
      icon:
        'shield-checkmark-outline' as const,

      color:
        '#4ADE80',

      background:
        '#14271E',

      border:
        '#1F4634',
    },

    warning: {
      icon:
        'warning-outline' as const,

      color:
        '#FEC84B',

      background:
        '#241D0F',

      border:
        '#5C4717',
    },

    danger: {
      icon:
        'alert-circle-outline' as const,

      color:
        '#F97066',

      background:
        '#281417',

      border:
        '#5A292F',
    },
  }[type];

  return (
    <View
      style={[
        styles.statusCard,

        {
          backgroundColor:
            config.background,

          borderColor:
            config.border,
        },
      ]}
    >
      <Ionicons
        name={config.icon}
        size={23}
        color={config.color}
      />

      <View
        style={{ flex: 1 }}
      >
        <Text
          style={[
            styles.statusTitle,

            {
              color:
                config.color,
            },
          ]}
        >
          {title}
        </Text>

        <Text
          style={styles.statusDescription}
        >
          {text}
        </Text>
      </View>
    </View>
  );
}


function PipelineRow({
  number,
  title,
  text,
}: {
  number: string;
  title: string;
  text: string;
}) {
  return (
    <View
      style={styles.pipelineRow}
    >
      <View
        style={styles.pipelineNumber}
      >
        <Text
          style={
            styles.pipelineNumberText
          }
        >
          {number}
        </Text>
      </View>

      <View style={{ flex: 1 }}>
        <Text
          style={styles.pipelineTitle}
        >
          {title}
        </Text>

        <Text
          style={styles.pipelineText}
        >
          {text}
        </Text>
      </View>
    </View>
  );
}


function PipelineDivider() {
  return (
    <View
      style={styles.pipelineDivider}
    />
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
    paddingBottom: 55,
  },

  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    marginBottom: 25,
  },

  backText: {
    color: '#98A2B3',
    fontSize: 13,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent:
      'space-between',
    gap: 15,
    marginBottom: 22,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
  },

  subtitle: {
    color: '#98A2B3',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 6,
  },

  headerIcon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: '#172033',
    borderWidth: 1,
    borderColor: '#294A8A',
    alignItems: 'center',
    justifyContent: 'center',
  },

  mlCard: {
    flexDirection: 'row',
    gap: 11,
    backgroundColor: '#111B31',
    borderWidth: 1,
    borderColor: '#294A8A',
    borderRadius: 15,
    padding: 15,
    marginBottom: 8,
  },

  mlTitle: {
    color: '#B2CCFF',
    fontSize: 11,
    fontWeight: '800',
  },

  mlText: {
    color: '#98A2B3',
    fontSize: 9,
    lineHeight: 15,
    marginTop: 4,
  },

  fieldLabel: {
    color: '#EAECF0',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 18,
    marginBottom: 8,
  },

  typeRow: {
    flexDirection: 'row',
    gap: 10,
  },

  typeButton: {
    flex: 1,
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#344054',
    borderRadius: 14,
  },

  expenseActive: {
    backgroundColor: '#702A33',
    borderColor: '#F97066',
  },

  incomeActive: {
    backgroundColor: '#1F563A',
    borderColor: '#4ADE80',
  },

  typeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  input: {
    minHeight: 52,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#344054',
    borderRadius: 14,
    paddingHorizontal: 14,
    color: '#FFFFFF',
    fontSize: 12,
  },

  descriptionInput: {
    minHeight: 100,
    paddingTop: 14,
  },

  amountInputRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#344054',
    borderRadius: 14,
    paddingLeft: 14,
    paddingRight: 9,
  },

  amountInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },

  currencyBadge: {
    backgroundColor: '#172033',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },

  currencyText: {
    color: '#B2CCFF',
    fontSize: 10,
    fontWeight: '800',
  },

  errorCard: {
    flexDirection: 'row',
    gap: 9,
    backgroundColor: '#281417',
    borderWidth: 1,
    borderColor: '#5A292F',
    borderRadius: 14,
    padding: 14,
    marginTop: 18,
  },

  errorText: {
    flex: 1,
    color: '#F97066',
    fontSize: 10,
    lineHeight: 16,
  },

  primaryButton: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#5B8CFF',
    borderRadius: 14,
    marginTop: 24,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },

  disabled: {
    opacity: 0.5,
  },

  secondaryButton: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#344054',
    borderRadius: 14,
    marginTop: 10,
  },

  secondaryButtonText: {
    color: '#B2CCFF',
    fontSize: 11,
    fontWeight: '700',
  },

  pipelineCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 16,
    padding: 16,
  },

  pipelineRow: {
    flexDirection: 'row',
    gap: 11,
  },

  pipelineNumber: {
    width: 29,
    height: 29,
    borderRadius: 10,
    backgroundColor: '#172033',
    alignItems: 'center',
    justifyContent: 'center',
  },

  pipelineNumberText: {
    color: '#7EA1FF',
    fontSize: 10,
    fontWeight: '800',
  },

  pipelineTitle: {
    color: '#EAECF0',
    fontSize: 10,
    fontWeight: '700',
  },

  pipelineText: {
    color: '#667085',
    fontSize: 9,
    lineHeight: 14,
    marginTop: 3,
  },

  pipelineDivider: {
    height: 15,
    width: 1,
    backgroundColor: '#344054',
    marginLeft: 14,
    marginVertical: 5,
  },

  successHeader: {
    alignItems: 'center',
    marginBottom: 28,
  },

  successIcon: {
    width: 66,
    height: 66,
    borderRadius: 22,
    backgroundColor: '#14271E',
    borderWidth: 1,
    borderColor: '#1F4634',
    alignItems: 'center',
    justifyContent: 'center',
  },

  successTitle: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: '800',
    marginTop: 15,
  },

  successText: {
    color: '#98A2B3',
    fontSize: 10,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 7,
    maxWidth: 350,
  },

  amountCard: {
    backgroundColor: '#16213A',
    borderWidth: 1,
    borderColor: '#294A8A',
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    marginBottom: 30,
  },

  amountLabel: {
    color: '#98A2B3',
    fontSize: 10,
  },

  amountValue: {
    fontSize: 29,
    fontWeight: '800',
    marginTop: 7,
  },

  positive: {
    color: '#4ADE80',
  },

  negative: {
    color: '#F97066',
  },

  merchant: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 9,
  },

  description: {
    color: '#667085',
    fontSize: 9,
    marginTop: 5,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 30,
    marginBottom: 12,
  },

  sectionIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#172033',
    alignItems: 'center',
    justifyContent: 'center',
  },

  sectionHeaderTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },

  sectionSubtitle: {
    color: '#667085',
    fontSize: 8,
    marginTop: 2,
  },

  resultCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 16,
    paddingHorizontal: 16,
  },

  infoRow: {
    minHeight: 57,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent:
      'space-between',
    gap: 15,
  },

  infoLabel: {
    color: '#98A2B3',
    fontSize: 10,
  },

  infoValue: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'right',
  },

  elevatedText: {
    color: '#F97066',
  },

  normalText: {
    color: '#4ADE80',
  },

  divider: {
    height: 1,
    backgroundColor: '#1F2937',
  },

  statusCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    borderWidth: 1,
    borderRadius: 15,
    padding: 15,
    marginTop: 14,
  },

  statusTitle: {
    fontSize: 12,
    fontWeight: '800',
  },

  statusDescription: {
    color: '#D0D5DD',
    fontSize: 9,
    lineHeight: 15,
    marginTop: 5,
  },

  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 30,
    marginBottom: 12,
  },

  explanationCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },

  explanationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },

  explanationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#7EA1FF',
    marginTop: 5,
  },

  explanationText: {
    flex: 1,
    color: '#98A2B3',
    fontSize: 9,
    lineHeight: 15,
  },

  balanceCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 16,
    padding: 18,
  },

  balanceLabel: {
    color: '#98A2B3',
    fontSize: 9,
  },

  balanceValue: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 6,
  },

  prototypeCard: {
    flexDirection: 'row',
    gap: 9,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 14,
    padding: 14,
    marginTop: 20,
  },

  prototypeText: {
    flex: 1,
    color: '#667085',
    fontSize: 9,
    lineHeight: 15,
  },
});