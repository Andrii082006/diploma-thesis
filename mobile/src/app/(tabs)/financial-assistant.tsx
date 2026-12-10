import { EvidencePanel } from '../../components/assistant-evidence';
import { AssistantWorkspaceTools } from '../../components/assistant-workspace-tools';
import { FinancialAlertsSummary } from '../../components/financial-controls';
import { SavingsGoalsSummary } from '../../components/savings-goals';
import { PersonalizationSummary } from '../../components/assistant-preferences';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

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

import Svg, {
  Circle,
  Line,
  Polygon,
  Polyline,
  Text as SvgText,
} from 'react-native-svg';

import {
  getForecastAccounts,
  type ForecastAccount,
} from '../../services/forecast';

import {
  queryIntelligentAssistantStreaming,
  getAssistantConversations,
  getAssistantConversation,
  type ConversationSummary,
  type AssistantToolName,
  type AssistantToolResult,
  type IntelligentAssistantResponse,
} from '../../services/intelligent-assistant';


const C = {
  background: '#0B0F17',
  card: '#111827',
  elevated: '#16213A',
  border: '#344054',
  primary: '#5B8CFF',
  blue: '#7EA1FF',
  text: '#FFFFFF',
  secondary: '#98A2B3',
  green: '#4ADE80',
  red: '#F97066',
  yellow: '#FEC84B',
};

type IconName = keyof typeof Ionicons.glyphMap;

type DataRecord = Record<string, unknown>;

type ChatTurn = {
  streamStage?: string;
  streamText?: string;
  id: string;
  question: string;
  response?: IntelligentAssistantResponse;
  error?: string;
};

const INITIAL_QUESTIONS = [
  'Analyze my finances.',
  'Show my five largest expenses.',
  'What if I spend an additional 2000 PLN?',
  'What is my projected balance in 30 days?',
  'Which personal budgets have I exceeded?',
  'Show my unusual transactions.',
  'Where do I spend the most money?',
  'What are my highest priority recommendations?',
];

const TOOL_ICONS: Record<AssistantToolName, IconName> = {
  account_balance: 'wallet-outline',
  financial_forecast: 'trending-up-outline',
  personal_budgets: 'pie-chart-outline',
  recommendations: 'bulb-outline',
  cashflow_analysis: 'swap-horizontal-outline',
  anomaly_analysis: 'shield-outline',
  category_analysis: 'stats-chart-outline',
  transaction_search: 'search-outline',
  what_if_simulation: 'calculator-outline',
  savings_goals: 'flag-outline',
  financial_alerts: 'notifications-outline',
};


function numeric(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : null;
}


function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}


function isRecord(value: unknown): value is DataRecord {
  return typeof value === 'object'
    && value !== null
    && !Array.isArray(value);
}


function records(value: unknown): DataRecord[] {
  return Array.isArray(value)
    ? value.filter(isRecord)
    : [];
}


function money(value: unknown): string {
  const amount = numeric(value);

  if (amount === null) return 'Not available';

  return new Intl.NumberFormat('en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount / 100) + ' PLN';
}


function signedMoney(value: unknown): string {
  const amount = numeric(value);

  if (amount === null) return 'Not available';

  return `${amount > 0 ? '+' : ''}${money(amount)}`;
}


function amountColor(value: unknown): string {
  const amount = numeric(value);

  if (amount === null) return C.secondary;

  return amount < 0 ? C.red : C.green;
}


function priorityColor(priority: unknown): string {
  if (priority === 'high') return C.red;
  if (priority === 'medium') return C.yellow;

  return C.blue;
}


export default function FinancialAssistantScreen() {
  const params = useLocalSearchParams<{
    accountId?: string;
  }>();

  const [accounts, setAccounts] = useState<ForecastAccount[]>([]);

  const [accountId, setAccountId] = useState('');

  const [accountsLoading, setAccountsLoading] = useState(true);

  const [accountError, setAccountError] = useState('');

  const [reload, setReload] = useState(0);

  const [draft, setDraft] = useState('');

  const [activeChats, setActiveChats] = useState<
    Record<string, string | null>
  >({});

  const [historyByAccount, setHistoryByAccount] = useState<
    Record<string, ConversationSummary[]>
  >({});

  const [showHistory, setShowHistory] = useState(false);

  const [historyLoading, setHistoryLoading] = useState(false);

  const [historyError, setHistoryError] = useState('');

  const [historyReload, setHistoryReload] = useState(0);

  const [sending, setSending] = useState(false);

  const [conversations, setConversations] = useState<
    Record<string, ChatTurn[]>
  >({});

  const scrollRef = useRef<ScrollView>(null);

  const busyRef = useRef(false);

  const sequenceRef = useRef(0);

  const selectedAccount = accounts.find(
    account => account.id === accountId
  );

  const turns = conversations[accountId] ?? [];
  const streamTurn = turns[turns.length - 1];

  const activeConversationId = activeChats[accountId] ?? null;

  const savedChats = historyByAccount[accountId] ?? [];

  const lastResponse = [...turns]
    .reverse()
    .find(turn => turn.response)?.response;

  const suggestions =
    lastResponse?.suggested_questions.length
      ? lastResponse.suggested_questions
      : INITIAL_QUESTIONS;


  useEffect(() => {
    let active = true;

    setAccountsLoading(true);
    setAccountError('');

    getForecastAccounts()
      .then(items => {
        if (!active) return;

        setAccounts(items);

        setAccountId(previous => {
          if (items.some(item => item.id === params.accountId)) {
            return params.accountId ?? '';
          }

          if (items.some(item => item.id === previous)) {
            return previous;
          }

          return (
            items.find(item => item.name === 'Main Account')?.id ??
            items[0]?.id ??
            ''
          );
        });
      })
      .catch(error => {
        if (active) {
          setAccountError(
            error instanceof Error
              ? error.message
              : 'Unable to load accounts.'
          );
        }
      })
      .finally(() => {
        if (active) setAccountsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reload, params.accountId]);


  useEffect(() => {
    if (!accountId) {
      setHistoryLoading(false);
      return;
    }

    let active = true;

    setHistoryLoading(true);
    setHistoryError('');

    getAssistantConversations(accountId)
      .then(items => {
        if (!active) return;

        setHistoryByAccount(previous => ({
          ...previous,
          [accountId]: items,
        }));
      })
      .catch(error => {
        if (active) {
          setHistoryError(
            error instanceof Error
              ? error.message
              : 'Unable to load conversation history.'
          );
        }
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accountId, historyReload, reload]);


  async function openConversation(id: string) {
    if (!selectedAccount || busyRef.current || accountError || accountsLoading) {
      return;
    }

    busyRef.current = true;
    setSending(true);
    setHistoryError('');

    const targetAccountId = accountId;

    try {
      const result = await getAssistantConversation(
        targetAccountId,
        id
      );

      if (
        result.account_id !== targetAccountId ||
        result.id !== id
      ) {
        throw new Error('Unexpected conversation response.');
      }

      setConversations(previous => ({
        ...previous,
        [targetAccountId]: result.turns.map(turn => ({
          id: turn.id,
          question: turn.question,
          response: turn.response,
        })),
      }));

      setActiveChats(previous => ({
        ...previous,
        [targetAccountId]: result.id,
      }));

      setDraft('');
      setShowHistory(false);

    } catch (error) {
      setHistoryError(
        error instanceof Error
          ? error.message
          : 'Unable to restore conversation.'
      );

    } finally {
      busyRef.current = false;
      setSending(false);
    }
  }


  function updateTurn(
    targetAccountId: string,
    turnId: string,
    changes: Partial<ChatTurn>
  ) {
    setConversations(previous => ({
      ...previous,
      [targetAccountId]: (
        previous[targetAccountId] ?? []
      ).map(turn =>
        turn.id === turnId
          ? { ...turn, ...changes }
          : turn
      ),
    }));
  }


  async function send(question = draft) {
    const message = question.trim();

    if (
      !selectedAccount ||
      !message ||
      message.length > 2000 ||
      busyRef.current ||
      accountsLoading ||
      accountError
    ) {
      return;
    }

    busyRef.current = true;

    const targetAccountId = accountId;

    const turnId =
      `${Date.now()}-${++sequenceRef.current}`;

    const newTurn: ChatTurn = {
      id: turnId,
      question: message,
    };

    setConversations(previous => ({
      ...previous,
      [targetAccountId]: [
        ...(previous[targetAccountId] ?? []),
        newTurn,
      ],
    }));

    setDraft('');
    setSending(true);

    try {
      const response = await queryIntelligentAssistantStreaming(
        targetAccountId, message, activeConversationId,
        ({ stage, text }) => updateTurn(targetAccountId, turnId, {
          streamStage: stage,
          streamText: text,
        })
      );

      if (response.account_id !== targetAccountId) {
        throw new Error(
          'Unexpected account in assistant response.'
        );
      }

      if (
        !response.conversation_id ||
        (
          activeConversationId !== null &&
          response.conversation_id !== activeConversationId
        )
      ) {
        throw new Error('Unexpected conversation identifier.');
      }

      setActiveChats(previous => ({
        ...previous,
        [targetAccountId]: response.conversation_id,
      }));

      updateTurn(
        targetAccountId,
        turnId,
        { response }
      );

      setHistoryReload(previous => previous + 1);

    } catch (error) {
      updateTurn(
        targetAccountId,
        turnId,
        {
          error:
            error instanceof Error
              ? error.message
              : 'Unable to generate a response.',
        }
      );

    } finally {
      busyRef.current = false;
      setSending(false);
    }
  }


  function startNewChat() {
    if (busyRef.current || !accountId) return;

    setConversations(previous => ({
      ...previous,
      [accountId]: [],
    }));

    setActiveChats(previous => ({
      ...previous,
      [accountId]: null,
    }));

    setShowHistory(false);
    setHistoryError('');
    setDraft('');
  }


  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.container}>

          <View style={styles.header}>
            <View style={styles.avatar}>
              <Ionicons
                name="sparkles-outline"
                size={27}
                color={C.blue}
              />
            </View>

            <View style={styles.flex}>
              <Text style={styles.eyebrow}>AI BANKING</Text>

              <Text style={styles.title}>
                Financial Assistant
              </Text>

              <Text style={styles.secondary}>
                Local AI-powered financial intelligence
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Start a new chat"
              disabled={sending}
              onPress={startNewChat}
              style={[
                styles.iconButton,
                sending && styles.disabled,
              ]}
            >
              <Ionicons
                name="create-outline"
                size={23}
                color={C.blue}
              />
            </Pressable>
          </View>


          <View style={styles.accountSection}>
            <View style={styles.between}>
              <Text style={styles.secondary}>
                Analysis account
              </Text>

              <Pressable
                disabled={sending || accountsLoading}
                accessibilityLabel="Refresh accounts"
                onPress={() => setReload(value => value + 1)}
              >
                <Ionicons
                  name="refresh-outline"
                  size={20}
                  color={C.blue}
                />
              </Pressable>
            </View>

            {accountsLoading ? (
              <ActivityIndicator color={C.blue} />
            ) : accountError ? (
              <Text style={styles.errorText}>
                {accountError}
              </Text>
            ) : accounts.length === 0 ? (
              <Text style={styles.secondary}>
                No PLN accounts available.
              </Text>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {accounts.map(account => (
                  <Pressable
                    key={account.id}
                    disabled={sending}
                    accessibilityRole="button"
                    accessibilityState={{
                      selected: account.id === accountId,
                      disabled: sending,
                    }}
                    onPress={() => {
                      setAccountId(account.id);
                      setDraft('');
                    }}
                    style={[
                      styles.accountChip,
                      account.id === accountId &&
                        styles.activeChip,
                    ]}
                  >
                    <Ionicons
                      name={
                        account.id === accountId
                          ? 'checkmark-circle'
                          : 'wallet-outline'
                      }
                      color={C.blue}
                      size={17}
                    />

                    <Text style={styles.chipText}>
                      {account.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}
          </View>


          <View style={{
            paddingHorizontal: 14,
            paddingVertical: 9,
            gap: 8,
          }}>
            <View style={styles.between}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: showHistory }}
                disabled={sending || accountsLoading}
                onPress={() => setShowHistory(previous => !previous)}
                style={[
                  styles.row,
                  { paddingVertical: 8 },
                ]}
              >
                <Ionicons
                  name="time-outline"
                  size={21}
                  color={C.blue}
                />

                <Text style={styles.bold}>
                  Chat history ({savedChats.length})
                </Text>

                <Ionicons
                  name={showHistory ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={C.secondary}
                />
              </Pressable>

              <Text style={styles.tiny}>
                {activeConversationId ? 'Saved chat' : 'New chat'}
              </Text>
            </View>

            {!!historyError && (
              <Text style={styles.errorText}>
                {historyError}
              </Text>
            )}

            {showHistory && (
              <View style={{
                backgroundColor: C.card,
                borderRadius: 13,
                padding: 12,
                gap: 8,
              }}>
                {historyLoading ? (
                  <ActivityIndicator color={C.blue} />
                ) : savedChats.length === 0 ? (
                  <Text style={styles.secondary}>
                    No saved conversations yet.
                  </Text>
                ) : (
                  <ScrollView
                    style={{ maxHeight: 220 }}
                    nestedScrollEnabled
                  >
                    {savedChats.map(chat => (
                      <Pressable
                        key={chat.id}
                        disabled={sending}
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: chat.id === activeConversationId,
                        }}
                        onPress={() => void openConversation(chat.id)}
                        style={[
                          styles.suggestion,
                          { marginBottom: 8 },
                          chat.id === activeConversationId &&
                            styles.activeChip,
                        ]}
                      >
                        <Ionicons
                          name="chatbubbles-outline"
                          size={20}
                          color={C.blue}
                        />

                        <View style={styles.flex}>
                          <Text
                            numberOfLines={2}
                            style={styles.bold}
                          >
                            {chat.title}
                          </Text>

                          <Text style={styles.tiny}>
                            {chat.turn_count} turns
                            {' | '}
                            {chat.updated_at.slice(0, 10)}
                          </Text>
                        </View>
                      </Pressable>
                    ))}
                  </ScrollView>
                )}

                <Pressable
                  disabled={sending}
                  onPress={() => setHistoryReload(previous => previous + 1)}
                  style={styles.secondaryButton}
                >
                  <Text style={styles.buttonText}>
                    Refresh history
                  </Text>
                </Pressable>
              </View>
            )}
          </View>

          {selectedAccount && accountId && !accountsLoading && !accountError && (
            <AssistantWorkspaceTools key={accountId} accountId={accountId} disabled={sending} />
          )}
          <ScrollView showsVerticalScrollIndicator={false}
            ref={scrollRef}
            style={styles.flex}
            contentContainerStyle={styles.chatContent}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={turns.length > 0 ? (() => {
              scrollRef.current?.scrollToEnd({
                animated: false,
              });
            }) : () => scrollRef.current?.scrollTo({y:0,animated:false})}
          >
            {turns.length === 0 && (
              <WelcomeCard
                accountName={selectedAccount?.name}
                onQuestion={question => void send(question)}
                disabled={
                  !selectedAccount ||
                  sending ||
                  accountsLoading ||
                  !!accountError
                }
              />
            )}

            {turns.map(turn => (
              <View key={turn.id} style={styles.turn}>
                <View style={styles.userRow}>
                  <View style={styles.userBubble}>
                    <Text style={styles.messageText}>
                      {turn.question}
                    </Text>
                  </View>
                </View>

                <View style={styles.assistantHeader}>
                  <Ionicons
                    name="sparkles-outline"
                    size={20}
                    color={C.blue}
                  />

                  <Text style={styles.bold}>
                    AI Financial Assistant
                  </Text>
                </View>

                {turn.response ? (
                  <AssistantResponse
                    response={turn.response}
                  />
                ) : turn.error ? (
                  <View style={styles.errorCard}>
                    <Text style={styles.errorText}>
                      {turn.error}
                    </Text>

                    <Pressable
                      disabled={sending}
                      onPress={() => void send(turn.question)}
                      style={styles.secondaryButton}
                    >
                      <Text style={styles.buttonText}>
                        Try again
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.loadingCard}>
                    <ActivityIndicator color={C.blue} />

                    <Text style={styles.secondary}>
                      Analyzing financial data...
                    </Text>
                  </View>
                )}
              </View>
            ))}
            {sending && streamTurn && !streamTurn.response && !streamTurn.error && !!streamTurn.streamStage && (
              <View style={[styles.innerCard, { gap: 8, marginVertical: 8 }]}>
                <View style={styles.row}>
                  <ActivityIndicator size="small" color={C.blue} />
                  <Text style={[styles.bold, { flex: 1 }]}>{streamTurn.streamStage}</Text>
                </View>
                {!!streamTurn.streamText && (
                  <Text selectable style={styles.messageText}>{streamTurn.streamText}</Text>
                )}
                <Text style={styles.tiny}>
                  Financial results are displayed after validation.
                </Text>
              </View>
            )}


            {turns.length > 0 && !sending && (
              <View style={styles.suggestions}>
                <Text style={styles.secondary}>
                  Suggested questions
                </Text>

                {suggestions.map(question => (
                  <Suggestion
                    key={question}
                    question={question}
                    onPress={() => void send(question)}
                    disabled={
                      accountsLoading ||
                      !!accountError ||
                      !selectedAccount
                    }
                  />
                ))}
              </View>
            )}
          </ScrollView>


          <View style={styles.composer}>
            <View style={styles.inputRow}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder="Ask about your finances..."
                placeholderTextColor={C.secondary}
                editable={!sending && !!selectedAccount}
                multiline
                maxLength={2000}
                style={styles.input}
                accessibilityLabel="Financial assistant message"
              />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Send message"
                disabled={
                  sending ||
                  !selectedAccount ||
                  !draft.trim() ||
                  accountsLoading ||
                  !!accountError
                }
                onPress={() => void send()}
                style={[
                  styles.sendButton,
                  (
                    sending ||
                    !selectedAccount ||
                    !draft.trim() ||
                    accountsLoading ||
                    !!accountError
                  ) && styles.disabled,
                ]}
              >
                {sending ? (
                  <ActivityIndicator color={C.text} />
                ) : (
                  <Ionicons
                    name="send"
                    size={21}
                    color={C.text}
                  />
                )}
              </Pressable>
            </View>

            <Text style={styles.footerText}>
              Synthetic data. Educational estimates.
              Conversations are saved to your account.
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}


function WelcomeCard({
  accountName,
  onQuestion,
  disabled,
}: {
  accountName?: string;
  onQuestion: (question: string) => void;
  disabled: boolean;
}) {
  return (
    <View style={styles.welcome}>
      <View style={styles.largeAvatar}>
        <Ionicons
          name="sparkles"
          size={36}
          color={C.blue}
        />
      </View>

      <Text style={styles.welcomeTitle}>
        Your personal financial intelligence
      </Text>

      <Text style={styles.welcomeText}>
        Explore spending, understand financial risks,
        manage budgets and forecast future balances
        using your account data.
      </Text>

      {accountName && (
        <Text style={styles.secondary}>
          Selected account: {accountName}
        </Text>
      )}

      <View style={styles.capabilities}>
        {([
          ['trending-up-outline', 'Forecasting'],
          ['shield-outline', 'Risk analysis'],
          ['pie-chart-outline', 'Budgets'],
          ['bulb-outline', 'Recommendations'],
        ] as const).map(([icon, label]) => (
          <View key={label} style={styles.capability}>
            <Ionicons
              name={icon}
              color={C.blue}
              size={22}
            />

            <Text style={styles.chipText}>
              {label}
            </Text>
          </View>
        ))}
      </View>

      <Text style={styles.bold}>
        How can I help?
      </Text>

      {INITIAL_QUESTIONS.map(question => (
        <Suggestion
          key={question}
          question={question}
          disabled={disabled}
          onPress={() => onQuestion(question)}
        />
      ))}
    </View>
  );
}


function Suggestion({
  question,
  onPress,
  disabled = false,
}: {
  question: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.suggestion,
        disabled && styles.disabled,
      ]}
    >
      <Ionicons
        name="chatbubble-ellipses-outline"
        color={C.blue}
        size={18}
      />

      <Text style={[styles.chipText, styles.flex]}>
        {question}
      </Text>

      <Ionicons
        name="chevron-forward"
        size={16}
        color={C.secondary}
      />
    </Pressable>
  );
}


function AssistantResponse({
  response,
}: {
  response: IntelligentAssistantResponse;
}) {
  const completed = response.tools.filter(
    tool => tool.status === 'completed'
  ).length;

  return (
    <View style={styles.response}>
      <View style={styles.between}>
        <Text style={[
          styles.bold,
          {
            color:
              response.status === 'completed'
                ? C.green
                : C.yellow,
          },
        ]}>
          {
            response.status === 'completed'
              ? 'Analysis completed'
              : response.status === 'partial'
                ? 'Partial analysis'
                : 'Unsupported question'
          }
        </Text>

        <Text style={styles.secondary}>
          {completed}/{response.tools.length} tools
        </Text>
      </View>

      {response.planner_mode === 'llm' && (
        <View style={styles.innerCard}>
          <View style={styles.row}>
            <Ionicons
              name="sparkles-outline"
              color={C.blue}
              size={22}
            />

            <Text style={styles.bold}>
              Local AI planning
            </Text>
          </View>

          <InfoRow
            label="Language model"
            value={response.planner_model ?? 'Qwen3'}
          />

          <InfoRow
            label="Planning time"
            value={
              typeof response.planner_latency_ms === 'number'
                ? `${(response.planner_latency_ms / 1000).toFixed(2)} s`
                : 'Not available'
            }
          />

          <Text style={styles.tiny}>
            A local language model selected the financial
            tools. Account values and predictions were
            calculated by validated backend services.
          </Text>
        </View>
      )}

      {response.planner_mode === 'rule_based_fallback' && (
        <View style={styles.warning}>
          <Text style={{ color: C.yellow, fontWeight: '700' }}>
            Local AI temporarily unavailable
          </Text>

          <Text style={styles.secondary}>
            The deterministic financial assistant
            processed this request instead.
          </Text>
        </View>
      )}

      {response.context_used && (
        <View style={styles.innerCard}>
          <View style={styles.row}>
            <Ionicons
              name="git-branch-outline"
              size={20}
              color={C.blue}
            />

            <Text style={styles.bold}>
              Conversation context used
            </Text>
          </View>

          <Text style={styles.secondary}>
            {response.planner_mode === 'llm'
              ? 'Previous conversation informed tool selection.'
              : 'Resolved question'}
          </Text>

          {response.planner_mode !== 'llm' && (
            <Text style={styles.messageText}>
              {response.resolved_message}
            </Text>
          )}
        </View>
      )}

      {response.response_mode === 'llm_generated' && (
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 7,
          backgroundColor: '#14271E',
          padding: 11,
          borderRadius: 10,
        }}>
          <Ionicons
            name="sparkles-outline"
            size={18}
            color={C.green}
          />

          <Text style={{
            color: C.green,
            fontWeight: '700',
            fontSize: 12,
          }}>
            AI-generated explanation
          </Text>

          {typeof response.response_latency_ms === 'number' && (
            <Text style={styles.tiny}>
              {(response.response_latency_ms / 1000).toFixed(2)} s
            </Text>
          )}
        </View>
      )}

      {response.response_mode === 'deterministic_fallback' && (
        <View style={styles.warning}>
          <Text style={{ color: C.yellow }}>
            Natural response generation was unavailable
            or failed validation. Original financial tool
            summaries are shown instead.
          </Text>
        </View>
      )}

      <Text selectable style={styles.messageText}>
        {response.answer}
      </Text>
      <EvidencePanel snapshot={response.explainability} />
      {response.personalization && <PersonalizationSummary snapshot={response.personalization} />}

      {response.response_mode === 'llm_generated' && (
        <Text style={styles.tiny}>
          Generated wording may contain interpretation errors.
          Refer to the financial cards and original tool
          summaries below for source results.
        </Text>
      )}

      {response.tools.length > 0 && (
        <View style={styles.toolTrace}>
          <Text style={styles.bold}>
            Tools used
          </Text>

          {response.tools.map(tool => (
            <View key={tool.name} style={styles.row}>
              <Ionicons
                name={
                  tool.status === 'completed'
                    ? 'checkmark-circle-outline'
                    : 'alert-circle-outline'
                }
                color={
                  tool.status === 'completed'
                    ? C.green
                    : C.yellow
                }
                size={19}
              />

              <Text style={[styles.secondary, styles.flex]}>
                {tool.title}
              </Text>

              <Text style={styles.tiny}>
                {tool.status.replace(/_/g, ' ')}
              </Text>
            </View>
          ))}
        </View>
      )}

      {response.tools.map(tool => (
        <ToolCard
          key={tool.name}
          tool={tool}
        />
      ))}

      <View style={styles.divider} />

      <Text style={styles.tiny}>
        {response.assistant_version}
        {' | '}
        {response.assistant_type}
      </Text>

      <Text style={styles.tiny}>
        {response.disclaimer}
      </Text>
    </View>
  );
}


function ToolCard({
  tool,
}: {
  tool: AssistantToolResult;
}) {
  const [expanded, setExpanded] = useState(true);

  const d = tool.data;

  return (
    <View style={styles.toolCard}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded(value => !value)}
        style={styles.row}
      >
        <Ionicons
          name={TOOL_ICONS[tool.name]}
          size={24}
          color={C.blue}
        />

        <Text style={[styles.bold, styles.flex]}>
          {tool.title}
        </Text>

        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={C.secondary}
        />
      </Pressable>

      {expanded && (
        <>
          {tool.status === 'completed' && (
            <View style={styles.innerCard}>
              <Text style={styles.bold}>
                Original tool summary
              </Text>

              <Text selectable style={styles.secondary}>
                {tool.summary}
              </Text>
            </View>
          )}

          {tool.status !== 'completed' ? (
            <View style={styles.warning}>
              <Text style={{ color: C.yellow }}>
                {tool.summary}
              </Text>
            </View>
          ) : (
            <>
              {tool.name === 'account_balance' && (
                <>
                  <Text style={styles.secondary}>
                    Current balance
                  </Text>

                  <Text style={styles.largeAmount}>
                    {money(d.balance_minor)}
                  </Text>

                  <Text style={styles.tiny}>
                    Source: MongoDB
                  </Text>
                </>
              )}

              {tool.name === 'financial_forecast' && (
                <ForecastContent data={d} />
              )}

              {tool.name === 'cashflow_analysis' && (
                <CashflowContent data={d} />
              )}

              {tool.name === 'personal_budgets' && (
                <BudgetsContent data={d} />
              )}

              {tool.name === 'recommendations' && (
                <RecommendationsContent data={d} />
              )}

              {tool.name === 'category_analysis' && (
                <CategoriesContent data={d} />
              )}

              {tool.name === 'transaction_search' && (
                <TransactionSearchContent data={d} />
              )}

              {tool.name === 'financial_alerts' && (
                <FinancialAlertsSummary data={d} />
              )}

              {tool.name === 'savings_goals' && (
                <SavingsGoalsSummary data={d} />
              )}

              {tool.name === 'what_if_simulation' && (
                <WhatIfSimulationContent data={d} />
              )}

              {tool.name === 'anomaly_analysis' && (
                <AnomalyContent data={d} />
              )}
            </>
          )}
        </>
      )}
    </View>
  );
}


function ForecastContent({
  data,
}: {
  data: DataRecord;
}) {
  const method =
    data.method === 'ridge_regression'
      ? 'Ridge Regression'
      : data.method === 'historical_mean'
        ? 'Historical mean'
        : 'Unknown method';

  return (
    <>
      <Text style={styles.secondary}>
        {numeric(data.horizon_days) ?? 0}-day projected balance
      </Text>

      <Text style={[
        styles.largeAmount,
        {
          color:
            (numeric(data.projected_balance_minor) ?? 0) < 0
              ? C.red
              : C.text,
        },
      ]}>
        {money(data.projected_balance_minor)}
      </Text>

      <Text style={{
        color: amountColor(data.projected_net_cashflow_minor),
        fontWeight: '700',
      }}>
        {signedMoney(data.projected_net_cashflow_minor)}
        {' projected change'}
      </Text>

      <ForecastChart data={data} />

      <View style={styles.metricRow}>
        <Metric
          label="Projected inflows"
          value={money(data.projected_income_minor)}
          color={C.green}
        />

        <Metric
          label="Projected outflows"
          value={money(data.projected_expense_minor)}
          color={C.red}
        />
      </View>

      {typeof data.first_negative_date === 'string' && (
        <View style={styles.warning}>
          <Text style={{ color: C.yellow }}>
            First predicted negative closing balance:
            {' '}{data.first_negative_date}
          </Text>
        </View>
      )}

      <InfoRow label="Method" value={method} />

      <InfoRow
        label="Model"
        value={text(data.model_version, 'Not available')}
      />

      <InfoRow
        label="History"
        value={`${numeric(data.history_days) ?? 0} days`}
      />

      <InfoRow
        label="Validation MAE"
        value={money(data.validation_mae_minor)}
      />

      <Text style={styles.tiny}>
        Forecasts are estimates, not guaranteed outcomes.
      </Text>
    </>
  );
}


function ForecastChart({
  data,
}: {
  data: DataRecord;
}) {
  const start = numeric(data.starting_balance_minor);

  const points = records(data.points);

  const values = points.map(
    point => numeric(point.predicted_balance_minor)
  );

  if (
    start === null ||
    values.length === 0 ||
    values.some(value => value === null)
  ) {
    return null;
  }

  const balances = [
    start,
    ...values.filter((value): value is number => value !== null),
  ];

  const W = 340;
  const H = 200;

  const left = 72;
  const right = W - 12;
  const top = 14;
  const bottom = H - 25;

  const minimum = Math.min(...balances);
  const maximum = Math.max(...balances);

  const padding = Math.max(
    (maximum - minimum) * 0.1,
    100
  );

  const lower = minimum - padding;
  const upper = maximum + padding;

  function getY(value: number) {
    return top +
      (upper - value) / (upper - lower) *
      (bottom - top);
  }

  const coordinates = balances.map((value, index) => ({
    x: left +
      index / (balances.length - 1) *
      (right - left),
    y: getY(value),
  }));

  const line = coordinates
    .map(point => `${point.x},${point.y}`)
    .join(' ');

  const first = coordinates[0];
  const last = coordinates[coordinates.length - 1];

  return (
    <View style={styles.chart}>
      <Svg
        width="100%"
        height={220}
        viewBox={`0 0 ${W} ${H}`}
      >
        {[0, 1, 2, 3, 4].map(index => {
          const value =
            upper - index / 4 * (upper - lower);

          const y = getY(value);

          return (
            <SvgGroup
              key={index}
              y={y}
              value={Math.round(value / 100)}
              left={left}
              right={right}
            />
          );
        })}

        {lower <= 0 && upper >= 0 && (
          <Line
            x1={left}
            x2={right}
            y1={getY(0)}
            y2={getY(0)}
            stroke={C.red}
            strokeDasharray="5 4"
            strokeWidth={1.5}
          />
        )}

        <Polygon
          points={
            `${first.x},${bottom} ${line} ${last.x},${bottom}`
          }
          fill={C.primary}
          fillOpacity={0.12}
        />

        <Polyline
          points={line}
          fill="none"
          stroke={C.blue}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <Circle
          cx={first.x}
          cy={first.y}
          r={3.5}
          fill={C.blue}
        />

        <Circle
          cx={last.x}
          cy={last.y}
          r={4.5}
          fill={C.blue}
          stroke={C.text}
          strokeWidth={1}
        />

        <SvgText
          x={left}
          y={H - 5}
          fontSize={10}
          fill={C.secondary}
        >
          {text(data.as_of)}
        </SvgText>

        <SvgText
          x={right}
          y={H - 5}
          textAnchor="end"
          fontSize={10}
          fill={C.secondary}
        >
          {text(points[points.length - 1]?.date)}
        </SvgText>
      </Svg>

      <Text style={styles.tiny}>
        Predicted daily closing balance (PLN)
      </Text>

      {lower <= 0 && upper >= 0 && (
        <Text style={styles.tiny}>
          Red dashed line: zero balance.
        </Text>
      )}
    </View>
  );
}


function SvgGroup({
  y,
  value,
  left,
  right,
}: {
  y: number;
  value: number;
  left: number;
  right: number;
}) {
  return (
    <>
      <Line
        x1={left}
        x2={right}
        y1={y}
        y2={y}
        stroke={C.border}
        strokeDasharray="4 4"
      />

      <SvgText
        x={left - 7}
        y={y + 3}
        textAnchor="end"
        fontSize={10}
        fill={C.secondary}
      >
        {value.toLocaleString('en-GB')}
      </SvgText>
    </>
  );
}


function CashflowContent({
  data,
}: {
  data: DataRecord;
}) {
  return (
    <>
      <Text style={styles.secondary}>
        {text(data.period_start)}
        {' to '}
        {text(data.period_end)}
        {' (UTC)'}
      </Text>

      <View style={styles.metricRow}>
        <Metric
          label="Recorded inflows"
          value={money(data.income_minor)}
          color={C.green}
        />

        <Metric
          label="Recorded outflows"
          value={money(data.expense_minor)}
          color={C.red}
        />
      </View>

      <Text style={styles.secondary}>Net cashflow</Text>

      <Text style={[
        styles.largeAmount,
        { color: amountColor(data.net_cashflow_minor) },
      ]}>
        {signedMoney(data.net_cashflow_minor)}
      </Text>

      <InfoRow
        label="Transactions"
        value={String(numeric(data.transaction_count) ?? 0)}
      />

      <Text style={styles.tiny}>
        Recorded cashflows may include transfers.
      </Text>
    </>
  );
}


function BudgetsContent({
  data,
}: {
  data: DataRecord;
}) {
  const budgets = records(data.budgets);

  const configured = budgets.filter(
    budget => numeric(budget.limit_minor) !== null
  );

  return (
    <>
      {configured.length === 0 && (
        <Text style={styles.secondary}>
          No personal budget limits configured.
        </Text>
      )}

      {configured.map(budget => {
        const usage =
          numeric(budget.usage_percentage) ?? 0;

        const color =
          budget.status === 'over_limit' ||
          budget.status === 'limit_reached'
            ? C.red
            : budget.status === 'near_limit'
              ? C.yellow
              : C.green;

        const remaining = numeric(budget.remaining_minor);

        return (
          <View
            key={text(budget.category)}
            style={styles.innerCard}
          >
            <View style={styles.between}>
              <Text style={styles.bold}>
                {text(budget.category)}
              </Text>

              <Text style={{ color, fontWeight: '700' }}>
                {usage.toFixed(2)}%
              </Text>
            </View>

            <Text style={styles.mediumAmount}>
              {money(budget.spent_minor)}
            </Text>

            <Text style={styles.secondary}>
              Limit: {money(budget.limit_minor)}
            </Text>

            <ProgressBar value={usage} color={color} />

            {remaining !== null && (
              <Text style={{ color, fontSize: 12 }}>
                {remaining < 0
                  ? `${money(Math.abs(remaining))} over budget`
                  : `${money(remaining)} remaining`}
              </Text>
            )}
          </View>
        );
      })}

      <Text style={styles.tiny}>
        Budgets cover the previous 28 complete UTC days.
      </Text>
    </>
  );
}


function RecommendationsContent({
  data,
}: {
  data: DataRecord;
}) {
  const recommendations = records(data.recommendations);

  return (
    <>
      <Text style={styles.secondary}>
        {recommendations.length} active recommendations
      </Text>

      {data.forecast_status !== 'ok' && (
        <View style={styles.warning}>
          <Text style={{ color: C.yellow }}>
            Forecast-based insights could not be fully evaluated.
          </Text>
        </View>
      )}

      {recommendations.map((item, index) => (
        <View
          key={text(item.id, String(index))}
          style={styles.innerCard}
        >
          <Text style={{
            color: priorityColor(item.priority),
            fontSize: 15,
            fontWeight: '800',
          }}>
            {text(item.title)}
          </Text>

          <Text style={styles.tiny}>
            {text(item.priority).toUpperCase()}
            {' PRIORITY'}
          </Text>

          <Text style={styles.messageText}>
            {text(item.message)}
          </Text>

          <Text style={styles.bold}>
            Suggested action
          </Text>

          <Text style={styles.secondary}>
            {text(item.suggested_action)}
          </Text>

          {item.feedback === 'helpful' && (
            <Text style={{ color: C.green, fontSize: 12 }}>
              Previously marked helpful
            </Text>
          )}

          {item.feedback === 'not_helpful' && (
            <Text style={styles.secondary}>
              Previously marked not helpful
            </Text>
          )}
        </View>
      ))}

      <Text style={styles.tiny}>
        Engine: {text(data.engine_version)}
      </Text>
    </>
  );
}


function CategoriesContent({
  data,
}: {
  data: DataRecord;
}) {
  const categories = records(data.categories);

  return (
    <>
      {categories.length === 0 && (
        <Text style={styles.secondary}>
          No categorized outflows recorded.
        </Text>
      )}

      {categories.map((category, index) => {
        const percentage =
          numeric(category.share_percentage) ?? 0;

        return (
          <View
            key={`${text(category.category)}-${index}`}
            style={styles.innerCard}
          >
            <View style={styles.between}>
              <Text style={styles.bold}>
                {text(category.category)}
              </Text>

              <Text style={styles.secondary}>
                {percentage.toFixed(1)}%
              </Text>
            </View>

            <Text style={styles.mediumAmount}>
              {money(category.amount_minor)}
            </Text>

            <ProgressBar
              value={percentage}
              color={C.blue}
            />
          </View>
        );
      })}

      <Text style={styles.tiny}>
        Based on stored transaction categories.
        Transfers are excluded.
      </Text>
    </>
  );
}


function AnomalyContent({
  data,
}: {
  data: DataRecord;
}) {
  const transactions = records(data.transactions);

  return (
    <>
      <Text style={styles.largeAmount}>
        {numeric(data.unusual_transactions_count) ?? 0}
      </Text>

      <Text style={styles.secondary}>
        Elevated anomaly signals
      </Text>

      {transactions.map((transaction, index) => {
        const score = numeric(transaction.anomaly_score);

        const explanations = Array.isArray(transaction.explanation)
          ? transaction.explanation.filter(
              (item): item is string => typeof item === 'string'
            )
          : [];

        return (
          <View
            key={text(transaction.id, String(index))}
            style={styles.innerCard}
          >
            <Text style={{ color: C.red, fontWeight: '800' }}>
              {text(transaction.merchant, 'Transaction')}
            </Text>

            <Text style={styles.mediumAmount}>
              {money(transaction.amount_minor)}
            </Text>

            <InfoRow
              label="Category"
              value={text(transaction.category)}
            />

            <InfoRow
              label="Anomaly score"
              value={
                score === null
                  ? 'Not available'
                  : score.toFixed(3)
              }
            />

            <InfoRow
              label="Model"
              value={text(transaction.model_version)}
            />

            {explanations.map((item, i) => (
              <Text key={i} style={styles.secondary}>
                {item}
              </Text>
            ))}
          </View>
        );
      })}

      <Text style={styles.tiny}>
        Anomaly scores are not fraud probabilities.
        No elevated signals does not guarantee safety.
      </Text>
    </>
  );
}


function Metric({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <View style={styles.metric}>
      <Text style={styles.secondary}>
        {label}
      </Text>

      <Text style={{
        color,
        fontSize: 17,
        fontWeight: '800',
      }}>
        {value}
      </Text>
    </View>
  );
}


function ProgressBar({
  value,
  color,
}: {
  value: number;
  color: string;
}) {
  return (
    <View style={styles.track}>
      <View style={[
        styles.fill,
        {
          width: `${Math.min(100, Math.max(0, value))}%`,
          backgroundColor: color,
        },
      ]} />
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
      <Text style={[styles.secondary, styles.flex]}>
        {label}
      </Text>

      <Text style={styles.infoValue}>
        {value}
      </Text>
    </View>
  );
}


const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.background,
  },

  flex: {
    flex: 1,
  },

  container: {
    flex: 1,
    width: '100%',
    maxWidth: 850,
    alignSelf: 'center',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },

  avatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#203354',
    alignItems: 'center',
    justifyContent: 'center',
  },

  eyebrow: {
    color: C.blue,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 4,
  },

  title: {
    color: C.text,
    fontSize: 21,
    fontWeight: '800',
  },

  secondary: {
    fontSize: 12,
    color: C.secondary,
    lineHeight: 18,
  },

  tiny: {
    fontSize: 10,
    color: C.secondary,
    lineHeight: 16,
  },

  bold: {
    color: C.text,
    fontSize: 13,
    fontWeight: '800',
  },

  iconButton: {
    padding: 12,
    borderRadius: 13,
    backgroundColor: C.elevated,
  },

  accountSection: {
    padding: 14,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },

  accountChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderWidth: 1,
    borderColor: C.border,
    padding: 10,
    borderRadius: 12,
    backgroundColor: C.card,
  },

  activeChip: {
    backgroundColor: '#203354',
    borderColor: C.primary,
  },

  chipText: {
    color: C.text,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
  },

  chatContent: {
    padding: 16,
    paddingBottom: 24,
    gap: 24,
  },

  welcome: {
    gap: 15,
    alignItems: 'stretch',
    paddingVertical: 15,
  },

  largeAvatar: {
    width: 80,
    height: 80,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 26,
    backgroundColor: '#203354',
    borderWidth: 1,
    borderColor: '#294A8A',
  },

  welcomeTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: C.text,
    textAlign: 'center',
  },

  welcomeText: {
    fontSize: 13,
    lineHeight: 21,
    color: C.secondary,
    textAlign: 'center',
  },

  capabilities: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginVertical: 10,
  },

  capability: {
    width: '48%',
    flexGrow: 1,
    minHeight: 85,
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    padding: 12,
  },

  suggestions: {
    gap: 8,
  },

  suggestion: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
    borderRadius: 13,
  },

  turn: {
    gap: 13,
  },

  userRow: {
    alignItems: 'flex-end',
  },

  userBubble: {
    backgroundColor: '#294A8A',
    borderRadius: 17,
    borderBottomRightRadius: 5,
    maxWidth: '90%',
    padding: 15,
  },

  messageText: {
    color: '#E4E7EC',
    fontSize: 14,
    lineHeight: 23,
  },

  assistantHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingLeft: 3,
  },

  response: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 18,
    borderTopLeftRadius: 5,
    padding: 15,
    gap: 15,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  between: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },

  toolTrace: {
    backgroundColor: C.background,
    borderRadius: 13,
    padding: 13,
    gap: 10,
  },

  toolCard: {
    backgroundColor: C.elevated,
    borderColor: '#294A8A',
    borderWidth: 1,
    borderRadius: 15,
    padding: 14,
    gap: 12,
  },

  innerCard: {
    backgroundColor: C.background,
    borderColor: C.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 13,
    gap: 9,
  },

  largeAmount: {
    fontSize: 27,
    color: C.text,
    fontWeight: '800',
  },

  mediumAmount: {
    fontSize: 21,
    color: C.text,
    fontWeight: '800',
  },

  chart: {
    width: '100%',
    alignItems: 'center',
    backgroundColor: C.background,
    borderRadius: 12,
    padding: 5,
  },

  metricRow: {
    flexDirection: 'row',
    gap: 8,
  },

  metric: {
    flex: 1,
    minWidth: 0,
    backgroundColor: C.background,
    borderRadius: 11,
    padding: 12,
    gap: 7,
  },

  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomColor: C.border,
    borderBottomWidth: 1,
    paddingVertical: 8,
    gap: 10,
  },

  infoValue: {
    flex: 1,
    fontSize: 12,
    color: C.text,
    fontWeight: '700',
    textAlign: 'right',
  },

  track: {
    height: 9,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: C.border,
  },

  fill: {
    height: '100%',
    borderRadius: 6,
  },

  warning: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#241D0F',
    borderColor: '#5C4717',
    borderWidth: 1,
  },

  divider: {
    height: 1,
    backgroundColor: C.border,
  },

  loadingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 18,
    borderRadius: 14,
    backgroundColor: C.card,
  },

  errorCard: {
    padding: 15,
    gap: 12,
    borderRadius: 13,
    backgroundColor: '#281417',
    borderColor: '#5A292F',
    borderWidth: 1,
  },

  errorText: {
    color: C.red,
    fontSize: 13,
    lineHeight: 20,
  },

  secondaryButton: {
    padding: 11,
    alignItems: 'center',
    borderRadius: 9,
    backgroundColor: '#294A8A',
  },

  buttonText: {
    color: C.text,
    fontWeight: '800',
  },

  composer: {
    borderTopWidth: 1,
    borderTopColor: C.border,
    backgroundColor: C.background,
    padding: 13,
    gap: 8,
  },

  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
    borderRadius: 17,
    padding: 8,
    gap: 8,
  },

  input: {
    flex: 1,
    color: C.text,
    fontSize: 14,
    minHeight: 43,
    maxHeight: 120,
    paddingHorizontal: 10,
    paddingVertical: 12,
  },

  sendButton: {
    height: 43,
    width: 43,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#294A8A',
  },

  footerText: {
    fontSize: 9,
    lineHeight: 14,
    color: C.secondary,
    textAlign: 'center',
  },

  disabled: {
    opacity: 0.5,
  },
});

function TransactionSearchContent({
  data,
}: {
  data: DataRecord;
}) {
  const transactions = records(data.transactions);

  const filters = isRecord(data.filters)
    ? data.filters
    : {};

  const count = numeric(data.matching_count) ?? 0;

  return (
    <>
      <View style={styles.row}>
        <Ionicons
          name="search-outline"
          color={C.blue}
          size={25}
        />

        <Text style={styles.bold}>
          Search results
        </Text>
      </View>

      <Text style={styles.largeAmount}>
        {count}
      </Text>

      <Text style={styles.secondary}>
        Matching completed transactions
      </Text>

      <View style={styles.innerCard}>
        <InfoRow
          label="From (UTC)"
          value={text(data.period_start)}
        />

        <InfoRow
          label="Until (exclusive)"
          value={text(data.period_end_exclusive)}
        />

        <InfoRow
          label="Direction"
          value={text(filters.direction, 'all')}
        />

        <InfoRow
          label="Category"
          value={text(filters.category, 'All categories')}
        />

        <InfoRow
          label="Merchant"
          value={text(filters.merchant, 'All merchants')}
        />

        <InfoRow
          label="Sort"
          value={text(filters.sort, 'recent')}
        />
      </View>

      <View style={styles.metricRow}>
        <Metric
          label="Matching inflows"
          value={money(data.income_minor)}
          color={C.green}
        />

        <Metric
          label="Matching outflows"
          value={money(data.expense_minor)}
          color={C.red}
        />
      </View>

      <Text style={styles.secondary}>
        Net cashflow of matching transactions
      </Text>

      <Text style={[
        styles.largeAmount,
        { color: amountColor(data.net_cashflow_minor) },
      ]}>
        {signedMoney(data.net_cashflow_minor)}
      </Text>

      <Text style={styles.bold}>
        Showing {transactions.length} of {count}
      </Text>

      {transactions.length === 0 && (
        <Text style={styles.secondary}>
          No transactions match the selected filters.
        </Text>
      )}

      {transactions.map((item, index) => (
        <View
          key={text(item.id, String(index))}
          style={styles.innerCard}
        >
          <View style={styles.row}>
            <View style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#203354',
            }}>
              <Ionicons
                name="card-outline"
                size={21}
                color={C.blue}
              />
            </View>

            <View style={styles.flex}>
              <Text style={styles.bold}>
                {text(item.merchant, 'Unknown merchant')}
              </Text>

              <Text style={styles.secondary}>
                {text(item.category, 'Uncategorized')}
              </Text>
            </View>

            <Text style={{
              color: amountColor(item.amount_minor),
              fontWeight: '800',
              fontSize: 15,
            }}>
              {signedMoney(item.amount_minor)}
            </Text>
          </View>

          <Text style={styles.tiny}>
            {text(item.booked_at).slice(0, 10)} UTC
          </Text>

          {item.risk_level === 'elevated' && (
            <Text style={{ color: C.yellow, fontSize: 12 }}>
              Stored elevated risk flag
            </Text>
          )}
        </View>
      ))}

      <Text style={styles.tiny}>
        Totals cover all matching transactions.
        Today's incomplete UTC day is excluded.
        Source: MongoDB
      </Text>
    </>
  );
}

function WhatIfSimulationContent({
  data,
}: {
  data: DataRecord;
}) {
  const points = records(data.points);

  const baseline = points.map(
    point => numeric(point.baseline_balance_minor) ?? 0
  );

  const simulated = points.map(
    point => numeric(point.simulated_balance_minor) ?? 0
  );

  const allValues = [0, ...baseline, ...simulated];

  const minimum = Math.min(...allValues);
  const maximum = Math.max(...allValues);
  const range = Math.max(1, maximum - minimum);

  const chartWidth = 320;
  const chartHeight = 160;
  const padding = 12;

  const x = (index: number) =>
    padding +
    index /
      Math.max(1, points.length - 1) *
      (chartWidth - padding * 2);

  const y = (value: number) =>
    chartHeight -
    padding -
    (value - minimum) /
      range *
      (chartHeight - padding * 2);

  const line = (values: number[]) =>
    values.map(
      (value, index) => `${x(index)},${y(value)}`
    ).join(' ');

  const closing =
    numeric(data.simulated_closing_balance_minor) ?? 0;

  const firstNegative =
    typeof data.simulated_first_negative_date === 'string'
      ? data.simulated_first_negative_date
      : null;

  return (
    <>
      <View style={styles.row}>
        <Ionicons
          name="calculator-outline"
          size={25}
          color={C.blue}
        />

        <Text style={styles.bold}>
          What-if scenario
        </Text>
      </View>

      <Text style={styles.secondary}>
        Additional one-time expense
      </Text>

      <Text style={{
        fontSize: 28,
        fontWeight: '800',
        color: C.red,
      }}>
        {money(data.extra_expense_minor)}
      </Text>

      <View style={styles.innerCard}>
        <InfoRow
          label="Forecast horizon"
          value={`${numeric(data.horizon_days) ?? 30} days`}
        />

        <InfoRow
          label="Simulated expense date"
          value={text(data.expense_date)}
        />

        <InfoRow
          label="Forecast method"
          value={text(data.forecast_method)}
        />

        <InfoRow
          label="Forecast model"
          value={text(data.forecast_model_version)}
        />
      </View>

      <View style={styles.innerCard}>
        <Text style={styles.secondary}>
          Original projected closing balance
        </Text>

        <Text style={{
          color: C.blue,
          fontSize: 24,
          fontWeight: '800',
        }}>
          {money(data.baseline_closing_balance_minor)}
        </Text>

        <Text style={styles.secondary}>
          Simulated projected closing balance
        </Text>

        <Text style={{
          color: closing < 0 ? C.red : C.green,
          fontSize: 28,
          fontWeight: '800',
        }}>
          {money(data.simulated_closing_balance_minor)}
        </Text>

        <InfoRow
          label="Balance impact"
          value={signedMoney(data.balance_impact_minor)}
        />
      </View>

      <View style={styles.innerCard}>
        <Text style={styles.bold}>
          Forecast comparison
        </Text>

        <View style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 12,
        }}>
          <View style={styles.row}>
            <View style={{
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: C.blue,
            }} />

            <Text style={styles.tiny}>
              Original
            </Text>
          </View>

          <View style={styles.row}>
            <View style={{
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: '#F59E0B',
            }} />

            <Text style={styles.tiny}>
              Simulated
            </Text>
          </View>
        </View>

        {points.length > 1 && (
          <Svg
            width="100%"
            height={180}
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          >
            <Line
              x1={padding}
              x2={chartWidth - padding}
              y1={y(0)}
              y2={y(0)}
              stroke="#64748B"
              strokeWidth={1}
              strokeDasharray="4 4"
            />

            <Polyline
              points={line(baseline)}
              fill="none"
              stroke={C.blue}
              strokeWidth={2.5}
            />

            <Polyline
              points={line(simulated)}
              fill="none"
              stroke="#F59E0B"
              strokeWidth={2.5}
            />
          </Svg>
        )}

        <View style={styles.between}>
          <Text style={styles.tiny}>
            {text(points[0]?.date, '')}
          </Text>

          <Text style={styles.tiny}>
            {text(points[points.length - 1]?.date, '')}
          </Text>
        </View>

        <InfoRow
          label="Chart maximum"
          value={money(maximum)}
        />

        <InfoRow
          label="Chart minimum"
          value={money(minimum)}
        />

        <Text style={styles.tiny}>
          Dashed line: zero balance.
        </Text>
      </View>

      <View style={styles.innerCard}>
        <Text style={styles.bold}>
          Cashflow impact
        </Text>

        <InfoRow
          label="Baseline expenses"
          value={money(data.baseline_expense_minor)}
        />

        <InfoRow
          label="Simulated expenses"
          value={money(data.simulated_expense_minor)}
        />

        <InfoRow
          label="Projected income"
          value={money(data.projected_income_minor)}
        />

        <InfoRow
          label="Lowest simulated daily balance"
          value={money(data.simulated_minimum_balance_minor)}
        />
      </View>

      {firstNegative ? (
        <View style={styles.warning}>
          <Text style={{
            color: C.yellow,
            fontWeight: '700',
          }}>
            Negative balance warning
          </Text>

          <Text style={styles.secondary}>
            The simulated balance first becomes negative
            on {firstNegative}.
          </Text>
        </View>
      ) : (
        <View style={styles.innerCard}>
          <Text style={{
            color: C.green,
            fontWeight: '700',
          }}>
            No negative daily balance projected
          </Text>

          <Text style={styles.tiny}>
            This does not guarantee affordability.
          </Text>
        </View>
      )}

      <View style={styles.innerCard}>
        <View style={styles.row}>
          <Ionicons
            name="shield-checkmark-outline"
            size={20}
            color={C.green}
          />

          <Text style={styles.bold}>
            Read-only simulation
          </Text>
        </View>

        <Text style={styles.secondary}>
          This scenario does not create transactions
          or modify the actual account balance.
          Other forecast cashflows remain unchanged.
        </Text>
      </View>

      <Text style={styles.tiny}>
        Source: Financial Forecasting + Deterministic
        Scenario Simulation
      </Text>
    </>
  );
}
