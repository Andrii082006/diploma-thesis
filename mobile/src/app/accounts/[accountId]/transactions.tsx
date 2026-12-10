import { Ionicons } from '@expo/vector-icons';
import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';
import {
  useEffect,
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
  TextInput,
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

type Filter =
  | 'all'
  | 'expenses'
  | 'income'
  | 'unusual';

export default function TransactionsScreen() {
  const router = useRouter();

  const params =
    useLocalSearchParams<{
      accountId: string;
    }>();

  const accountId =
    Array.isArray(params.accountId)
      ? params.accountId[0]
      : params.accountId;

  const [account, setAccount] =
    useState<Account | null>(null);

  const [
    transactions,
    setTransactions,
  ] = useState<Transaction[]>([]);

  const [search, setSearch] =
    useState('');

  const [filter, setFilter] =
    useState<Filter>('all');

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState('');

  useEffect(() => {
    if (!accountId) {
      return;
    }

    const load = async () => {
      try {
        setLoading(true);
        setError('');

        const [
          accountResponse,
          transactionsResponse,
        ] = await Promise.all([
          getAccount(accountId),
          getAccountTransactions(
            accountId
          ),
        ]);

        setAccount(accountResponse);
        setTransactions(
          transactionsResponse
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
            'Unable to load transactions.'
          );
        }
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [accountId]);

  const filteredTransactions =
    useMemo(() => {
      const query =
        search.trim().toLowerCase();

      return transactions.filter(
        (transaction) => {
          const matchesSearch =
            !query ||
            transaction.merchant
              .toLowerCase()
              .includes(query) ||
            transaction.category
              .toLowerCase()
              .includes(query) ||
            transaction.description
              .toLowerCase()
              .includes(query);

          const matchesFilter =
            filter === 'all' ||
            (
              filter === 'expenses' &&
              transaction.amount_minor < 0
            ) ||
            (
              filter === 'income' &&
              transaction.amount_minor > 0
            ) ||
            (
              filter === 'unusual' &&
              transaction.risk_level ===
                'elevated'
            );

          return (
            matchesSearch &&
            matchesFilter
          );
        }
      );
    }, [
      filter,
      search,
      transactions,
    ]);

  const visibleExpenses =
    useMemo(() => {
      return filteredTransactions
        .filter(
          (transaction) =>
            transaction.amount_minor < 0
        )
        .reduce(
          (
            total,
            transaction
          ) =>
            total +
            Math.abs(
              transaction.amount_minor
            ),
          0
        );
    }, [filteredTransactions]);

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
            Loading transactions...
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
              {account?.name ??
                'Account'}
            </Text>
          </Pressable>

          <Text style={styles.title}>
            Transactions
          </Text>

          <Text style={styles.subtitle}>
            Search and analyze synthetic
            transaction history.
          </Text>

          {error ? (
            <View
              style={styles.errorCard}
            >
              <Text
                style={styles.errorText}
              >
                {error}
              </Text>
            </View>
          ) : null}

          <View
            style={styles.searchContainer}
          >
            <Ionicons
              name="search-outline"
              size={19}
              color="#667085"
            />

            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Search transactions"
              placeholderTextColor="#475467"
              autoCorrect={false}
            />

            {search ? (
              <Pressable
                onPress={() =>
                  setSearch('')
                }
              >
                <Ionicons
                  name="close-circle"
                  size={19}
                  color="#667085"
                />
              </Pressable>
            ) : null}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={
              false
            }
            contentContainerStyle={
              styles.filters
            }
          >
            <FilterButton
              title="All"
              active={
                filter === 'all'
              }
              onPress={() =>
                setFilter('all')
              }
            />

            <FilterButton
              title="Expenses"
              active={
                filter === 'expenses'
              }
              onPress={() =>
                setFilter(
                  'expenses'
                )
              }
            />

            <FilterButton
              title="Income"
              active={
                filter === 'income'
              }
              onPress={() =>
                setFilter('income')
              }
            />

            <FilterButton
              title="Unusual"
              active={
                filter === 'unusual'
              }
              onPress={() =>
                setFilter(
                  'unusual'
                )
              }
            />
          </ScrollView>

          <View style={styles.summaryCard}>
            <View>
              <Text
                style={styles.summaryLabel}
              >
                Results
              </Text>

              <Text
                style={styles.summaryValue}
              >
                {
                  filteredTransactions.length
                }
              </Text>
            </View>

            <View
              style={styles.summaryRight}
            >
              <Text
                style={styles.summaryLabel}
              >
                Visible expenses
              </Text>

              <Text
                style={styles.expenseValue}
              >
                {formatMoney(
                  visibleExpenses,
                  account?.currency ??
                    'PLN'
                )}
              </Text>
            </View>
          </View>

          <View
            style={
              styles.transactionsCard
            }
          >
            {filteredTransactions.map(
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
                          styles.transactionDescription
                        }
                      >
                        {
                          transaction.category
                        }
                        {' · '}
                        {new Date(
                          transaction.booked_at
                        ).toLocaleDateString()}
                      </Text>
                    </View>

                    <View
                      style={
                        styles.amountColumn
                      }
                    >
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

                      {transaction.risk_level ===
                      'elevated' ? (
                        <Text
                          style={
                            styles.riskText
                          }
                        >
                          Unusual
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>

                  {index <
                  filteredTransactions.length -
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

            {filteredTransactions.length ===
            0 ? (
              <View
                style={styles.emptyState}
              >
                <Ionicons
                  name="search-outline"
                  size={30}
                  color="#667085"
                />

                <Text
                  style={styles.emptyTitle}
                >
                  No transactions found
                </Text>

                <Text
                  style={styles.emptyText}
                >
                  Change the search text or
                  selected filter.
                </Text>

                <Pressable
                  onPress={() => {
                    setSearch('');
                    setFilter('all');
                  }}
                >
                  <Text
                    style={
                      styles.resetText
                    }
                  >
                    Reset filters
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>

          <View style={styles.infoCard}>
            <Ionicons
              name="information-circle-outline"
              size={18}
              color="#7EA1FF"
            />

            <Text style={styles.infoText}>
              Transactions are loaded from
              FastAPI and MongoDB. Search and
              filters are currently performed
              locally. Server-side filtering
              and pagination can be added
              later.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function FilterButton({
  title,
  active,
  onPress,
}: {
  title: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={[
        styles.filterButton,
        active &&
          styles.filterButtonActive,
      ]}
      onPress={onPress}
    >
      <Text
        style={[
          styles.filterText,
          active &&
            styles.filterTextActive,
        ]}
      >
        {title}
      </Text>
    </Pressable>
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
    gap: 12,
  },

  centerText: {
    color: '#98A2B3',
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

  title: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
  },

  subtitle: {
    color: '#98A2B3',
    fontSize: 12,
    marginTop: 7,
    marginBottom: 24,
  },

  errorCard: {
    backgroundColor: '#1B1114',
    borderWidth: 1,
    borderColor: '#472227',
    borderRadius: 14,
    padding: 14,
    marginBottom: 18,
  },

  errorText: {
    color: '#F97066',
    fontSize: 11,
  },

  searchContainer: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#344054',
    borderRadius: 14,
    paddingHorizontal: 14,
  },

  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13,
  },

  filters: {
    gap: 9,
    paddingVertical: 16,
  },

  filterButton: {
    borderWidth: 1,
    borderColor: '#344054',
    backgroundColor: '#111827',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
  },

  filterButtonActive: {
    backgroundColor: '#1C376B',
    borderColor: '#5B8CFF',
  },

  filterText: {
    color: '#98A2B3',
    fontSize: 10,
    fontWeight: '600',
  },

  filterTextActive: {
    color: '#B2CCFF',
  },

  summaryCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 16,
    padding: 17,
    marginBottom: 18,
  },

  summaryRight: {
    alignItems: 'flex-end',
  },

  summaryLabel: {
    color: '#667085',
    fontSize: 9,
  },

  summaryValue: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
  },

  expenseValue: {
    color: '#F97066',
    fontSize: 15,
    fontWeight: '700',
    marginTop: 5,
  },

  transactionsCard: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 16,
    paddingHorizontal: 15,
    marginBottom: 25,
  },

  transactionRow: {
    minHeight: 76,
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
    fontSize: 12,
    fontWeight: '700',
  },

  transactionDescription: {
    color: '#667085',
    fontSize: 9,
    marginTop: 4,
  },

  amountColumn: {
    alignItems: 'flex-end',
  },

  transactionAmount: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  positiveAmount: {
    color: '#4ADE80',
  },

  riskText: {
    color: '#F97066',
    fontSize: 8,
    fontWeight: '700',
    marginTop: 4,
  },

  divider: {
    height: 1,
    backgroundColor: '#1F2937',
  },

  emptyState: {
    alignItems: 'center',
    paddingVertical: 35,
  },

  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 10,
  },

  emptyText: {
    color: '#667085',
    fontSize: 10,
    marginTop: 6,
  },

  resetText: {
    color: '#7EA1FF',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 12,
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