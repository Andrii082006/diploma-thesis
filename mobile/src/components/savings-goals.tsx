import { Text, View, StyleSheet, Pressable } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import type { SavingsGoalsResponse } from '../services/savings-goals';

const money = (minor: number | null) => typeof minor === 'number' && Number.isFinite(minor)
  ? `${(minor / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PLN` : 'Not available';
const statusLabels: Record<string, string> = {
  achieved: 'Declared target reached', deadline_reached: 'Deadline reached with outstanding amount',
  insufficient_history: 'Insufficient history', within_recent_pace: 'Within recent recorded pace',
  above_recent_pace: 'Above recent recorded pace', no_open_goals: 'No outstanding goals',
};
export function SavingsGoalsLink({ accountId, disabled }: { accountId: string; disabled: boolean }) {
  const router = useRouter();
  return <Pressable disabled={disabled} accessibilityRole="button" style={[s.link, disabled && { opacity: 0.5 }]}
    onPress={() => router.push({ pathname: '/savings-goals', params: { accountId } } as Href)}>
    <Text style={s.heading}>Savings goals</Text><Text style={s.blue}>Manage goals</Text>
  </Pressable>;
}
export function SavingsGoalsSummary({ data }: { data: unknown }) {
  const report = data as Partial<SavingsGoalsResponse> | null;
  if (!report || !Array.isArray(report.goals)) return <Text style={s.caption}>Savings goal details unavailable.</Text>;
  return <View style={s.summary}>
    <Text style={s.heading}>Savings goals analysis</Text>
    <Text style={s.caption}>As of {report.as_of} UTC</Text>
    {report.goals.length === 0 && <Text style={s.text}>No configured goals.</Text>}
    {report.goals.map((goal, i) => <View key={`${goal.name}-${i}`} style={s.goal}>
      <Text style={s.heading}>{goal.name}</Text>
      <Text style={s.text}>{money(goal.saved_minor)} / {money(goal.target_minor)}</Text>
      <View style={s.track}><View style={[s.fill, { width: `${Math.min(100, Math.max(0, goal.progress_percentage))}%` as `${number}%` }]} /></View>
      <Text style={s.caption}>Declared progress: {goal.progress_percentage.toFixed(2)}%</Text>
      <Text style={s.text}>Remaining: {money(goal.remaining_minor)}</Text>
      <Text style={s.text}>Deadline: {goal.deadline} | {goal.days_remaining} days left (UTC)</Text>
      <Text style={s.text}>Required per 30 days: {money(goal.required_30_day_minor)}</Text>
      <Text style={s.blue}>{statusLabels[goal.status] ?? goal.status}</Text>
    </View>)}
    {!!report.goals.length && <View style={s.goal}>
      <Text style={s.heading}>Combined goal comparison</Text>
      <Text style={s.text}>Required per 30 days: {money(report.combined_required_30_day_minor ?? null)}</Text>
      <Text style={s.text}>Recent cashflow per 30 days: {money(report.estimated_30_day_cashflow_minor ?? null)}</Text>
      <Text style={s.blue}>{statusLabels[report.combined_status ?? ''] ?? report.combined_status}</Text>
      <Text style={s.caption}>Recorded history: {report.history_start} to {report.history_end_exclusive} (exclusive, UTC)</Text>
    </View>}
    <Text style={s.caption}>{report.disclaimer}</Text>
  </View>;
}
const s = StyleSheet.create({
  link: { marginHorizontal: 14, marginVertical: 5, padding: 11, backgroundColor: '#111827', borderColor: '#344054', borderWidth: 1, borderRadius: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summary: { backgroundColor: '#16213A', padding: 12, borderRadius: 12, gap: 8 },
  goal: { backgroundColor: '#111827', borderRadius: 9, padding: 10, gap: 6 },
  heading: { color: '#E2E8F0', fontWeight: '700', fontSize: 15 },
  text: { color: '#E2E8F0', fontSize: 13 },
  blue: { color: '#93C5FD', fontWeight: '600', fontSize: 13 },
  caption: { color: '#B0BED1', fontSize: 12 },
  track: { height: 8, backgroundColor: '#344054', borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: '#4ADE80', borderRadius: 4 },
});
