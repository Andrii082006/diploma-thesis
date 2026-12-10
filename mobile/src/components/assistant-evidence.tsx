import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ExplainabilitySnapshot } from '../services/intelligent-assistant';

export function EvidencePanel({ snapshot }: { snapshot?: ExplainabilitySnapshot | null }) {
  const [expanded, setExpanded] = useState(false);
  if (!snapshot) return null;
  const count = snapshot.sources.length;
  const completed = snapshot.sources.filter(s => s.status === 'completed').length;
  return (
    <View style={s.card}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded }}
        style={s.heading} onPress={() => setExpanded(v => !v)}>
        <View style={s.flex}>
          <Text style={s.title}>Sources & methodology</Text>
          <Text style={s.muted}>{completed} of {count} tools completed</Text>
        </View>
        <Text style={s.link}>{expanded ? 'Hide' : 'Details'}</Text>
      </Pressable>
      {expanded && <View style={s.details}>
        <Text style={s.muted}>Tool selection: {snapshot.planner_mode ?? 'Not recorded'}</Text>
        <Text style={s.muted}>Answer generation: {snapshot.response_mode ?? 'Not recorded'}</Text>
        {snapshot.planner_model && <Text style={s.muted}>Planner model: {snapshot.planner_model}</Text>}
        {snapshot.response_model && <Text style={s.muted}>Response model: {snapshot.response_model}</Text>}
        {snapshot.planner_latency_ms != null && <Text style={s.muted}>Planner latency: {snapshot.planner_latency_ms} ms</Text>}
        {snapshot.response_latency_ms != null && <Text style={s.muted}>Response generation latency: {snapshot.response_latency_ms} ms</Text>}
        <Text style={s.muted}>Answer status: {snapshot.response_status}</Text>
        {count === 0 && <Text style={s.muted}>No financial tool results for this answer.</Text>}
        {snapshot.sources.map((source, i) => <View key={`${source.tool}-${i}`} style={s.source}>
          <Text style={s.title}>{source.title}</Text>
          <Text style={source.status === 'completed' ? s.ok : s.warning}>{source.status.replace(/_/g, ' ')}</Text>
          <Text style={s.body}>{source.method}</Text>
          {Object.entries(source.reported_metadata).map(([key, value]) => <Text key={key} style={s.muted}>{key.replace(/_/g, ' ')}: {key === 'validation_mae_minor' ? `${value} minor units` : value}</Text>)}
          <Text style={s.warning}>{source.limitation}</Text>
        </View>)}
        <Text style={s.muted}>Recorded tool provenance, not sentence-level verification. Generated text can contain errors. Synthetic data only.</Text>
      </View>}
    </View>
  );
}
const s = StyleSheet.create({
  card: { marginTop: 10, borderWidth: 1, borderColor: '#34445A', backgroundColor: '#111827', borderRadius: 12, padding: 12, gap: 8 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40 },
  flex: { flex: 1, gap: 3 }, title: { color: '#F1F5F9', fontSize: 14, fontWeight: '700' },
  link: { color: '#93C5FD', fontSize: 13, fontWeight: '600' },
  muted: { color: '#A8B5C9', fontSize: 12, lineHeight: 18 },
  body: { color: '#E2E8F0', fontSize: 13, lineHeight: 19 },
  ok: { color: '#4ADE80', fontSize: 12 }, warning: { color: '#FBBF24', fontSize: 12, lineHeight: 18 },
  details: { gap: 5 }, source: { borderTopWidth: 1, borderTopColor: '#34445A', paddingTop: 10, marginTop: 6, gap: 5 },
});
