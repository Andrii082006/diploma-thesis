import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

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
  ForecastAccount,
  getForecastAccounts,
} from '../../services/forecast';

import {
  AccountBudgetResponse,
  BudgetCategory,
  BudgetItem,
  getAccountBudgets,
  saveAccountBudget,
} from '../../services/budgets';


const C = {
  background: '#0B0F17',
  card: '#111827',
  border: '#344054',
  blue: '#7EA1FF',
  primary: '#5B8CFF',
  text: '#FFFFFF',
  secondary: '#98A2B3',
  green: '#4ADE80',
  yellow: '#FEC84B',
  red: '#F97066',
};

type IconName = keyof typeof Ionicons.glyphMap;

const ICONS: Record<BudgetCategory, IconName> = {
  Food: 'basket-outline',
  Transport: 'bus-outline',
  Shopping: 'bag-handle-outline',
  Subscriptions: 'repeat-outline',
};

type Drafts = Partial<Record<BudgetCategory, string>>;


function money(value: number): string {
  return new Intl.NumberFormat('en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value / 100) + ' PLN';
}


function toMinor(value: string): number | null {
  const cleaned = value.trim().replace(',', '.');

  if (!/^\d{1,8}(\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }

  const [whole, fraction = ''] = cleaned.split('.');

  const minor =
    Number(whole) * 100 +
    Number(fraction.padEnd(2, '0'));

  if (minor <= 0 || minor > 1_000_000_000) {
    return null;
  }

  return minor;
}


function createDrafts(
  result: AccountBudgetResponse
): Drafts {
  const drafts: Drafts = {};

  for (const budget of result.budgets) {
    drafts[budget.category] =
      budget.limit_minor === null
        ? ''
        : (budget.limit_minor / 100).toFixed(2);
  }

  return drafts;
}


export default function BudgetsScreen() {
  const params = useLocalSearchParams<{
    accountId?: string;
  }>();

  const requestedAccountId = params.accountId;

  const [accounts, setAccounts] = useState<ForecastAccount[]>([]);

  const [accountId, setAccountId] = useState('');

  const [result, setResult] =
    useState<AccountBudgetResponse | null>(null);

  const [drafts, setDrafts] = useState<Drafts>({});

  const [accountsLoading, setAccountsLoading] =
    useState(true);

  const [loading, setLoading] = useState(false);

  const [saving, setSaving] =
    useState<BudgetCategory | null>(null);

  const [error, setError] = useState('');

  const [saveError, setSaveError] = useState('');

  const [notice, setNotice] = useState('');

  const [reload, setReload] = useState(0);


  useEffect(() => {
    let active = true;

    setAccountsLoading(true);
    setError('');

    getForecastAccounts()
      .then(items => {
        if (!active) return;

        setAccounts(items);

        setAccountId(previous => {
          if (items.some(item => item.id === previous)) {
            return previous;
          }

          if (items.some(item => item.id === requestedAccountId)) {
            return requestedAccountId ?? '';
          }

          return items[0]?.id ?? '';
        });
      })
      .catch(error => {
        if (active) {
          setError(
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
  }, [reload, requestedAccountId]);


  useEffect(() => {
    if (!accountId) {
      setResult(null);
      setLoading(false);
      return;
    }

    let active = true;

    setLoading(true);
    setResult(null);
    setError('');

    getAccountBudgets(accountId)
      .then(response => {
        if (!active) return;

        setResult(response);
        setDrafts(createDrafts(response));
      })
      .catch(error => {
        if (active) {
          setError(
            error instanceof Error
              ? error.message
              : 'Unable to load personal budgets.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accountId, reload]);


  async function save(
    category: BudgetCategory,
    remove = false
  ) {
    if (
      !accountId ||
      saving !== null ||
      loading ||
      accountsLoading
    ) {
      return;
    }

    setNotice('');
    setSaveError('');

    const minor = remove
      ? 0
      : toMinor(drafts[category] ?? '');

    if (minor === null) {
      setSaveError(
        'Enter a positive budget amount with up to two decimal places.'
      );
      return;
    }

    setSaving(category);

    try {
      const response = await saveAccountBudget(
        accountId,
        category,
        minor
      );

      setResult(response);

      const updated = response.budgets.find(
        item => item.category === category
      );

      setDrafts(previous => ({
        ...previous,
        [category]:
          updated?.limit_minor == null
            ? ''
            : (updated.limit_minor / 100).toFixed(2),
      }));

      setNotice(
        remove
          ? `${category} budget removed.`
          : `${category} budget saved.`
      );

    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Unable to save the budget.'
      );

    } finally {
      setSaving(null);
    }
  }


  const visibleResult =
    result?.account_id === accountId
      ? result
      : null;

  const disabled =
    saving !== null || loading || accountsLoading;


  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.flex}>
            <Text style={styles.eyebrow}>AI BANKING</Text>

            <Text style={styles.title}>
              Personal Budgets
            </Text>

            <Text style={styles.secondary}>
              Manage your category spending limits.
            </Text>
          </View>

          <Pressable
            accessibilityLabel="Refresh budgets"
            disabled={disabled}
            onPress={() => {
              setNotice('');
              setSaveError('');
              setReload(previous => previous + 1);
            }}
            style={styles.iconButton}
          >
            <Ionicons
              name="refresh-outline"
              size={24}
              color={C.blue}
            />
          </Pressable>
        </View>

        <View style={styles.banner}>
          <Ionicons
            name="information-circle-outline"
            size={24}
            color={C.blue}
          />

          <Text style={[styles.secondary, styles.flex]}>
            Budgets cover the previous 28 complete UTC
            days. They are personal planning limits,
            not payment restrictions.
          </Text>
        </View>

        <Text style={styles.section}>Select account</Text>

        {accounts.map(account => (
          <Pressable
            key={account.id}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityState={{
              selected: account.id === accountId,
              disabled,
            }}
            onPress={() => {
              setNotice('');
              setSaveError('');
              setAccountId(account.id);
            }}
            style={[
              styles.account,
              accountId === account.id && styles.selected,
            ]}
          >
            <Ionicons
              name="wallet-outline"
              color={C.blue}
              size={23}
            />

            <View style={styles.flex}>
              <Text style={styles.bold}>{account.name}</Text>

              <Text style={styles.secondary}>
                {money(account.balance_minor)}
              </Text>
            </View>

            <Ionicons
              name={
                accountId === account.id
                  ? 'checkmark-circle'
                  : 'ellipse-outline'
              }
              size={22}
              color={C.blue}
            />
          </Pressable>
        ))}

        {disabled && saving === null && (
          <ActivityIndicator
            style={{ marginVertical: 24 }}
            size="large"
            color={C.primary}
          />
        )}

        {!accountsLoading && accounts.length === 0 && !error && (
          <Text style={styles.secondary}>
            No PLN accounts are available.
          </Text>
        )}

        {!!error && (
          <View style={styles.errorCard}>
            <Text style={{ color: C.red }}>{error}</Text>
          </View>
        )}

        {visibleResult && !loading && !accountsLoading && (
          <>
            <Text style={styles.section}>
              Category budgets
            </Text>

            <Text style={styles.secondary}>
              {visibleResult.period_start}
              {' to '}
              {visibleResult.period_end}
              {' (UTC)'}
            </Text>

            {!!notice && (
              <View style={styles.card}>
                <Text style={{ color: C.green }}>
                  {notice}
                </Text>
              </View>
            )}

            {!!saveError && (
              <View style={styles.errorCard}>
                <Text style={{ color: C.red }}>
                  {saveError}
                </Text>
              </View>
            )}

            {visibleResult.budgets.map(budget => (
              <BudgetCard
                key={budget.category}
                budget={budget}
                draft={drafts[budget.category] ?? ''}
                disabled={disabled}
                saving={saving === budget.category}
                onChange={value =>
                  setDrafts(previous => ({
                    ...previous,
                    [budget.category]: value,
                  }))
                }
                onSave={() => save(budget.category)}
                onRemove={() => save(budget.category, true)}
              />
            ))}

            <View style={styles.banner}>
              <Ionicons
                name="bulb-outline"
                size={24}
                color={C.blue}
              />

              <Text style={[styles.secondary, styles.flex]}>
                Personal budget alerts are included in
                Financial Recommendations. Refresh the
                recommendations screen after changing a limit.
              </Text>
            </View>

            <Text style={styles.disclaimer}>
              {visibleResult.disclaimer}
            </Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}


function BudgetCard({
  budget,
  draft,
  disabled,
  saving,
  onChange,
  onSave,
  onRemove,
}: {
  budget: BudgetItem;
  draft: string;
  disabled: boolean;
  saving: boolean;
  onChange: (value: string) => void;
  onSave: () => void;
  onRemove: () => void;
}) {
  const percentage = budget.usage_percentage;

  const color =
    budget.status === 'over_limit' ||
    budget.status === 'limit_reached'
      ? C.red
      : budget.status === 'near_limit'
        ? C.yellow
        : budget.status === 'not_set'
          ? C.secondary
          : C.green;

  const statusText =
    budget.status === 'not_set'
      ? 'No limit configured'
      : budget.status === 'over_limit'
        ? 'Budget exceeded'
        : budget.status === 'limit_reached'
          ? 'Budget limit reached'
          : budget.status === 'near_limit'
            ? 'Approaching budget limit'
            : 'Within budget';

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Ionicons
          name={ICONS[budget.category]}
          color={C.blue}
          size={24}
        />

        <Text style={[styles.bold, styles.flex]}>
          {budget.category}
        </Text>

        <Text style={{ color, fontSize: 12 }}>
          {percentage === null
            ? 'Not set'
            : `${percentage.toFixed(1)}%`}
        </Text>
      </View>

      <Text style={styles.amount}>
        {money(budget.spent_minor)}
      </Text>

      <Text style={styles.secondary}>
        Recorded outflows
        {budget.limit_minor !== null
          ? ` / ${money(budget.limit_minor)}`
          : ''}
      </Text>

      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            {
              width: `${Math.min(100, Math.max(0, percentage ?? 0))}%`,
              backgroundColor: color,
            },
          ]}
        />
      </View>

      <Text style={{ color, fontSize: 12 }}>
        {statusText}
      </Text>

      {budget.remaining_minor !== null && (
        <Text style={styles.secondary}>
          {budget.remaining_minor < 0
            ? `${money(Math.abs(budget.remaining_minor))} over budget`
            : `${money(budget.remaining_minor)} remaining`}
        </Text>
      )}

      <Text style={styles.secondary}>Personal limit (PLN)</Text>

      <TextInput
        value={draft}
        editable={!disabled}
        onChangeText={onChange}
        keyboardType="decimal-pad"
        placeholder="1000.00"
        placeholderTextColor={C.secondary}
        style={styles.input}
        accessibilityLabel={`${budget.category} budget limit`}
      />

      <View style={styles.row}>
        <Pressable
          disabled={disabled}
          onPress={onSave}
          style={[
            styles.saveButton,
            disabled && styles.disabled,
          ]}
        >
          {saving ? (
            <ActivityIndicator color={C.text} />
          ) : (
            <Text style={styles.buttonText}>Save limit</Text>
          )}
        </Pressable>

        {budget.limit_minor !== null && (
          <Pressable
            disabled={disabled}
            onPress={onRemove}
            style={[
              styles.removeButton,
              disabled && styles.disabled,
            ]}
          >
            <Text style={{ color: C.red, fontWeight: '700' }}>
              Remove
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}


const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.background,
  },

  container: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    padding: 20,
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
    marginTop: 6,
  },

  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    color: C.blue,
    marginBottom: 8,
  },

  title: {
    fontSize: 29,
    fontWeight: '800',
    color: C.text,
    marginBottom: 7,
  },

  secondary: {
    color: C.secondary,
    fontSize: 12,
    lineHeight: 19,
  },

  bold: {
    color: C.text,
    fontSize: 14,
    fontWeight: '700',
  },

  amount: {
    color: C.text,
    fontSize: 25,
    fontWeight: '800',
  },

  section: {
    fontSize: 18,
    fontWeight: '800',
    color: C.text,
    marginTop: 25,
    marginBottom: 12,
  },

  iconButton: {
    padding: 12,
    borderRadius: 13,
    backgroundColor: '#172033',
  },

  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 16,
    backgroundColor: '#111B31',
    borderColor: '#294A8A',
    borderWidth: 1,
    borderRadius: 16,
    marginVertical: 8,
  },

  account: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: C.card,
    padding: 15,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    marginBottom: 9,
  },

  selected: {
    borderColor: C.primary,
    backgroundColor: '#142039',
  },

  card: {
    padding: 17,
    backgroundColor: C.card,
    borderColor: C.border,
    borderWidth: 1,
    borderRadius: 17,
    gap: 10,
    marginTop: 13,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  track: {
    height: 9,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: C.border,
    marginVertical: 5,
  },

  fill: {
    height: '100%',
    borderRadius: 6,
  },

  input: {
    minHeight: 47,
    paddingHorizontal: 13,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.background,
    color: C.text,
    fontSize: 16,
  },

  saveButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#294A8A',
    borderRadius: 11,
  },

  removeButton: {
    paddingHorizontal: 16,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: '#281417',
  },

  buttonText: {
    fontWeight: '800',
    color: C.text,
  },

  disabled: {
    opacity: 0.5,
  },

  errorCard: {
    backgroundColor: '#281417',
    padding: 16,
    borderRadius: 13,
    marginTop: 12,
  },

  disclaimer: {
    fontSize: 11,
    lineHeight: 18,
    color: C.secondary,
    marginTop: 20,
  },
});
