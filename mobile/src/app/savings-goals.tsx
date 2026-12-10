import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { getSavingsGoals, saveSavingsGoals, type SavingsGoal, type SavingsGoalsResponse } from '../services/savings-goals';
import { SavingsGoalsSummary } from '../components/savings-goals';

type Draft = { key: number; name: string; target: string; saved: string; deadline: string };
function minor(input: string): number {
  const raw = input.trim().replace(',', '.');
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(raw)) throw new Error('Enter PLN amounts with up to two decimals.');
  const [whole, fraction = ''] = raw.split('.');
  const value = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (value > 1_000_000_000) throw new Error('Maximum amount is 10,000,000 PLN.');
  return value;
}
function toGoal(draft: Draft): SavingsGoal {
  const name = draft.name.trim();
  const target = minor(draft.target);
  const deadline = draft.deadline.trim();
  if (!name || !target) throw new Error('Each goal needs a name and a positive target.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) throw new Error('Enter a deadline in YYYY-MM-DD format.');
  const parsed = new Date(`${deadline}T00:00:00Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== deadline || deadline.startsWith('0000')) throw new Error('Enter a valid calendar date.');
  return { name, target_minor: target, saved_minor: minor(draft.saved), deadline };
}
export default function SavingsGoalsScreen() {
  const { accountId } = useLocalSearchParams<{ accountId?: string }>();
  if (typeof accountId !== 'string' || !/^[a-fA-F0-9]{24}$/.test(accountId)) return <SafeAreaView style={s.root}><Text style={s.error}>Open Savings Goals from an account in Financial Assistant.</Text></SafeAreaView>;
  return <GoalsEditor key={accountId} accountId={accountId} />;
}
function GoalsEditor({ accountId }: { accountId: string }) {
  const router = useRouter();
  const [report, setReport] = useState<SavingsGoalsResponse | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reload, setReload] = useState(0);
  const nextKey = useRef(0);
  const alive = useRef(true);
  const savingRef = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  function apply(value: SavingsGoalsResponse) {
    if (value.account_id !== accountId) throw new Error('Unexpected account response.');
    setReport(value);
    setDrafts(value.goals.map(g => ({ key: ++nextKey.current, name: g.name, target: (g.target_minor / 100).toFixed(2), saved: (g.saved_minor / 100).toFixed(2), deadline: g.deadline })));
    setDirty(false);
  }
  useEffect(() => {
    let active = true;
    setLoading(true); setError(''); setNotice('');
    getSavingsGoals(accountId).then(value => { if (active) apply(value); })
      .catch(reason => { if (active) { setReport(null); setError(reason instanceof Error ? reason.message : 'Unable to load savings goals.'); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [accountId, reload]);
  function change(key: number, field: 'name' | 'target' | 'saved' | 'deadline', value: string) {
    setDrafts(previous => previous.map(d => d.key === key ? { ...d, [field]: value } : d));
    setDirty(true); setNotice('');
  }
  async function save() {
    if (!report || !dirty || savingRef.current || loading) return;
    savingRef.current = true; setSaving(true); setError(''); setNotice('');
    try {
      const goals = drafts.map(toGoal);
      if (new Set(goals.map(g => g.name.toLowerCase())).size !== goals.length) throw new Error('Goal names must be unique.');
      const value = await saveSavingsGoals(accountId, report.revision, goals);
      if (alive.current) { apply(value); setNotice('Savings goals saved.'); }
    } catch (reason) {
      if (alive.current) setError(reason instanceof Error ? reason.message : 'Unable to save savings goals.');
    } finally { savingRef.current = false; if (alive.current) setSaving(false); }
  }
  const blocked = loading || saving;
  return <SafeAreaView style={s.root}><ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
    <Pressable disabled={saving} onPress={() => router.replace({ pathname: '/(tabs)/financial-assistant', params: { accountId } } as Href)}><Text style={s.link}>Back to Financial Assistant</Text></Pressable>
    <Text style={s.title}>Savings goals</Text>
    <Text style={s.caption}>Manually track savings targets. No money is transferred or reserved. Changes are applied only after saving.</Text>
    {loading && <ActivityIndicator color="#7EA1FF" />}
    {!!error && <Text style={s.error}>{error}</Text>}
    {!!notice && <Text style={s.success}>{notice}</Text>}
    <Pressable disabled={blocked} onPress={() => setReload(x => x + 1)} style={s.secondary}><Text style={s.link}>{dirty ? 'Discard edits and reload' : 'Refresh saved goals'}</Text></Pressable>
    {!!report && !loading && <>
      {drafts.map((d, i) => <View key={d.key} style={s.card}>
        <View style={s.row}><Text style={s.heading}>Goal {i + 1}</Text><Pressable disabled={blocked} onPress={() => { setDrafts(p => p.filter(x => x.key !== d.key)); setDirty(true); setNotice(''); }}><Text style={s.error}>Remove</Text></Pressable></View>
        {([['name', 'Goal name', 'Emergency fund'], ['target', 'Target (PLN)', '10000'], ['saved', 'Manually saved (PLN)', '0'], ['deadline', 'Deadline (YYYY-MM-DD)', '2027-06-30']] as const).map(([field, label, placeholder]) => <View key={field} style={{ gap: 4 }}>
          <Text style={s.caption}>{label}</Text><TextInput accessibilityLabel={label} editable={!blocked} value={d[field]} onChangeText={value => change(d.key, field, value)} placeholder={placeholder} placeholderTextColor="#94A3B8" style={s.input} maxLength={field === 'name' ? 60 : field === 'deadline' ? 10 : 12} keyboardType={field === 'target' || field === 'saved' ? 'decimal-pad' : 'default'} />
        </View>)}
      </View>)}
      <Pressable disabled={blocked || drafts.length >= 10} style={[s.secondary, drafts.length >= 10 && { opacity: 0.5 }]} onPress={() => { setDrafts(p => [...p, { key: ++nextKey.current, name: '', target: '', saved: '0', deadline: '' }]); setDirty(true); setNotice(''); }}><Text style={s.link}>+ Add goal ({drafts.length}/10)</Text></Pressable>
      <Pressable disabled={blocked || !dirty} style={[s.save, (blocked || !dirty) && { opacity: 0.5 }]} onPress={() => void save()}><Text style={s.heading}>{saving ? 'Saving...' : 'Save goals'}</Text></Pressable>
      {dirty && <Text style={s.caption}>Unsaved changes. Analysis below shows the last saved goals.</Text>}
      <SavingsGoalsSummary data={report} />
    </>}
  </ScrollView></SafeAreaView>;
}
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B0F17' }, body: { padding: 16, gap: 12 },
  title: { color: '#E2E8F0', fontSize: 26, fontWeight: '800' }, heading: { color: '#E2E8F0', fontSize: 15, fontWeight: '700' },
  caption: { color: '#B0BED1', fontSize: 13 }, link: { color: '#93C5FD', fontWeight: '700' },
  error: { color: '#FCA5A5', fontSize: 13 }, success: { color: '#4ADE80', fontSize: 13 },
  card: { backgroundColor: '#111827', borderRadius: 12, padding: 12, gap: 9 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  input: { color: '#E2E8F0', padding: 10, borderWidth: 1, borderColor: '#475569', borderRadius: 8, backgroundColor: '#0B0F17' },
  secondary: { padding: 12, borderRadius: 10, backgroundColor: '#1E293B' }, save: { padding: 13, borderRadius: 10, backgroundColor: '#294A8A', alignItems: 'center' },
});
