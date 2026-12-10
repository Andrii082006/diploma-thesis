import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { getAssistantPreferences, saveAssistantPreferences, type AssistantPreferences, type PersonalizationSnapshot } from '../services/assistant-preferences';

const FOCUS = [
  ['balanced', 'Balanced'], ['savings', 'Savings'], ['budgets', 'Budgets'],
  ['cashflow', 'Cashflow'], ['risk', 'Risk awareness'],
] as const;
const DETAIL = [['concise', 'Concise'], ['detailed', 'Detailed']] as const;
const defaults: AssistantPreferences = { response_style: 'concise', financial_focus: 'balanced', reserve_minor: null };
const formatMoney = (minor: number) => `${(minor / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PLN`;

function parseReserve(value: string): number | null {
  const input = value.trim().replace(',', '.');
  if (!input) return null;
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(input)) throw new Error('Enter a valid PLN amount with up to two decimals.');
  const [whole, fraction = ''] = input.split('.');
  const minor = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (minor === 0) return null;
  if (minor > 1_000_000_000) throw new Error('Maximum reserve is 10,000,000 PLN.');
  return minor;
}

export function AssistantPreferencesPanel({ accountId, disabled, initiallyExpanded = false }: { accountId: string; disabled: boolean; initiallyExpanded?: boolean }) {
  const [expanded, setExpanded] = useState(initiallyExpanded);
  const [preferences, setPreferences] = useState<AssistantPreferences>(defaults);
  const [reserve, setReserve] = useState('');
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const mounted = useRef(true);
  const savingRef = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    if (!expanded) return;
    let active = true;
    setLoading(true); setReady(false); setError(''); setMessage('');
    getAssistantPreferences(accountId).then(value => {
      if (!active) return;
      setPreferences(value);
      setReserve(value.reserve_minor === null ? '' : (value.reserve_minor / 100).toFixed(2));
      setReady(true);
    }).catch(reason => {
      if (active) setError(reason instanceof Error ? reason.message : 'Unable to load preferences.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [accountId, expanded, reload]);

  const blocked = disabled || saving || loading || !ready;
  async function save() {
    if (blocked || savingRef.current) return;
    savingRef.current = true;
    setSaving(true); setError(''); setMessage('');
    try {
      const saved = await saveAssistantPreferences(accountId, { ...preferences, reserve_minor: parseReserve(reserve) });
      if (!mounted.current) return;
      setPreferences(saved);
      setReserve(saved.reserve_minor === null ? '' : (saved.reserve_minor / 100).toFixed(2));
      setMessage('Preferences saved. New answers will use these settings.');
    } catch (reason) {
      if (mounted.current) setError(reason instanceof Error ? reason.message : 'Unable to save preferences.');
    } finally {
      savingRef.current = false;
      if (mounted.current) setSaving(false);
    }
  }
  return <View style={s.panel}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded }} disabled={disabled || saving}
      onPress={() => setExpanded(value => !value)} style={s.header}>
      <Text style={s.heading}>Assistant preferences</Text>
      <Text style={s.link}>{expanded ? 'Hide' : 'Edit'}</Text>
    </Pressable>
    {expanded && <View style={s.body}>
      {loading && <ActivityIndicator color="#7EA1FF" />}
      {!!error && <Text style={s.error}>{error}</Text>}
      {!ready && !loading && <Pressable disabled={disabled} onPress={() => setReload(value => value + 1)} style={s.chip}>
        <Text style={s.link}>Retry loading</Text>
      </Pressable>}
      {ready && <>
        <Text style={s.caption}>Response style</Text>
        <View style={s.wrap}>{DETAIL.map(([value, label]) => <Pressable key={value} disabled={blocked}
          accessibilityRole="button" accessibilityState={{ selected: preferences.response_style === value }}
          style={[s.chip, preferences.response_style === value && s.selected]}
          onPress={() => { setPreferences(p => ({ ...p, response_style: value })); setMessage(''); }}>
          <Text style={s.text}>{label}</Text>
        </Pressable>)}</View>
        <Text style={s.caption}>Financial focus</Text>
        <View style={s.wrap}>{FOCUS.map(([value, label]) => <Pressable key={value} disabled={blocked}
          accessibilityRole="button" accessibilityState={{ selected: preferences.financial_focus === value }}
          style={[s.chip, preferences.financial_focus === value && s.selected]}
          onPress={() => { setPreferences(p => ({ ...p, financial_focus: value })); setMessage(''); }}>
          <Text style={s.text}>{label}</Text>
        </Pressable>)}</View>
        <Text style={s.caption}>Preferred cash reserve (PLN)</Text>
        <TextInput value={reserve} onChangeText={value => { setReserve(value); setMessage(''); }}
          editable={!blocked} keyboardType="decimal-pad" accessibilityLabel="Preferred cash reserve in PLN"
          placeholder="No target" placeholderTextColor="#94A3B8" maxLength={12} style={s.input}/>
        <Text style={s.caption}>Leave empty or enter 0 to disable the target. Settings change presentation, not account values.</Text>
        <Pressable accessibilityRole="button" disabled={blocked} onPress={() => void save()} style={[s.save, blocked && { opacity: 0.5 }]}>
          <Text style={s.text}>{saving ? 'Saving...' : 'Save preferences'}</Text>
        </Pressable>
        {!!message && <Text style={s.success}>{message}</Text>}
      </>}
    </View>}
  </View>;
}

export function PersonalizationSummary({ snapshot }: { snapshot: PersonalizationSnapshot }) {
  return <View style={s.summary}>
    <Text style={s.heading}>Saved assistant preferences</Text>
    <Text style={s.caption}>Settings snapshot at the time of this answer. Style and focus guide AI-generated wording only.</Text>
    <Text style={s.text}>Style: {snapshot.preferences.response_style} | Focus: {snapshot.preferences.financial_focus}</Text>
    {snapshot.preferences.reserve_minor !== null && <Text style={s.text}>Preferred reserve: {formatMoney(snapshot.preferences.reserve_minor)}</Text>}
    {snapshot.reserve_checks.map(check => <View key={check.kind} style={s.check}>
      <Text style={s.caption}>{({ current_balance: 'Current recorded balance', projected_closing_balance: 'Estimated closing balance', lowest_projected_balance: 'Lowest estimated daily closing balance' })[check.kind]}{check.date ? ` (${check.date})` : ''}</Text>
      <Text style={s.text}>{formatMoney(check.balance_minor)}</Text>
      <Text style={check.status === 'below_target' ? s.error : s.success}>
        {check.status === 'below_target' ? 'Below target by ' : 'At or above target; surplus '}{formatMoney(Math.abs(check.difference_minor))}
      </Text>
    </View>)}
    {snapshot.preferences.reserve_minor !== null && snapshot.reserve_checks.length === 0 && <Text style={s.caption}>No balance or forecast result available for a reserve comparison.</Text>}
  </View>;
}

const s = StyleSheet.create({
  panel: { marginHorizontal: 14, marginVertical: 5, padding: 10, borderRadius: 12, backgroundColor: '#111827', borderWidth: 1, borderColor: '#344054' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 3 },
  body: { gap: 7, marginTop: 9 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 9, backgroundColor: '#1E293B', borderWidth: 1, borderColor: '#344054' },
  selected: { borderColor: '#7EA1FF', backgroundColor: '#203354' },
  heading: { color: '#E2E8F0', fontWeight: '700', fontSize: 14 },
  text: { color: '#E2E8F0', fontSize: 13 },
  link: { color: '#7EA1FF', fontWeight: '700', fontSize: 13 },
  caption: { color: '#B0BED1', fontSize: 12 },
  input: { padding: 9, borderRadius: 8, borderWidth: 1, borderColor: '#475569', color: '#E2E8F0', backgroundColor: '#0B0F17' },
  save: { padding: 10, backgroundColor: '#294A8A', borderRadius: 9, alignItems: 'center' },
  success: { color: '#4ADE80', fontSize: 12 },
  error: { color: '#FCA5A5', fontSize: 12 },
  summary: { backgroundColor: '#16213A', padding: 10, borderRadius: 10, gap: 5, marginVertical: 5 },
  check: { borderTopWidth: 1, borderTopColor: '#344054', paddingTop: 6, gap: 3 },
});
