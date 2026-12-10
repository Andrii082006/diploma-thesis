import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import type { AlertReport } from '../services/financial-controls';
export function FinancialControlsLink({accountId,disabled}:{accountId:string;disabled:boolean}) {
  const router=useRouter();
  return <Pressable disabled={disabled} accessibilityRole="button" style={s.link} onPress={()=>router.push({pathname:'/financial-controls',params:{accountId}} as Href)}>
    <Text style={s.heading}>Financial alerts & category corrections</Text><Text style={s.blue}>Open controls</Text>
  </Pressable>;
}
export function FinancialAlertsSummary({data}:{data:unknown}) {
  const report=data as Partial<AlertReport>|null;
  if (!report || !Array.isArray(report.alerts)) return <Text style={s.caption}>Alert details unavailable.</Text>;
  return <View style={s.card}>
    <Text style={s.heading}>{report.alerts.length} active alerts · {report.alerts.filter(a=>!a.acknowledged).length} unacknowledged</Text>
    {report.alerts.length===0 && <Text style={s.caption}>No active alerts were found in the available checks.</Text>}
    {report.alerts.map(a=><View key={a.id} style={s.item}>
      <Text style={{color:a.severity==='high'?'#FCA5A5':'#FCD34D',fontWeight:'700'}}>{a.title}</Text><Text style={s.text}>{a.message}</Text>
      <Text style={s.caption}>{a.source} · {a.acknowledged?'Acknowledged':'Unacknowledged'}</Text>
    </View>)}
    {Object.entries(report.checks??{}).map(([k,v])=><Text key={k} style={s.caption}>{k.replace(/_/g,' ')}: {v.replace(/_/g,' ')}</Text>)}
    <Text style={s.caption}>{report.disclaimer}</Text>
  </View>;
}
const s=StyleSheet.create({link:{marginHorizontal:14,marginVertical:5,padding:12,borderRadius:12,backgroundColor:'#111827',gap:5},heading:{color:'#E2E8F0',fontWeight:'700',fontSize:15},blue:{color:'#93C5FD',fontWeight:'600'},card:{backgroundColor:'#16213A',padding:12,borderRadius:12,gap:8},item:{backgroundColor:'#111827',padding:10,borderRadius:10,gap:5},text:{color:'#E2E8F0'},caption:{color:'#B0BED1',fontSize:12}});
