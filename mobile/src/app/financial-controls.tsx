import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { getFinancialAlerts, acknowledgeFinancialAlert, getCategoryCorrections, updateTransactionCategory, CATEGORIES, type Category, type AlertReport, type FinancialAlert, type CorrectionRow } from '../services/financial-controls';
import { FinancialAlertsSummary } from '../components/financial-controls';
const money=(n:number)=>`${(n/100).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2})} PLN`;
export default function FinancialControlsScreen(){
  const {accountId}=useLocalSearchParams<{accountId?:string}>();
  if(typeof accountId!=='string'||! /^[a-fA-F0-9]{24}$/.test(accountId)) return <SafeAreaView style={s.root}><Text style={s.error}>Open Financial Controls from an account in Financial Assistant.</Text></SafeAreaView>;
  return <Controls key={accountId} accountId={accountId}/>;
}
function Controls({accountId}:{accountId:string}){
  const router=useRouter();
  const [mode,setMode]=useState<'alerts'|'categories'>('alerts');
  const [report,setReport]=useState<AlertReport|null>(null);
  const [rows,setRows]=useState<CorrectionRow[]>([]);
  const [selection,setSelection]=useState<{row:CorrectionRow;category:Category}|null>(null);
  const [loading,setLoading]=useState(true), [busy,setBusy]=useState(false);
  const [error,setError]=useState(''), [notice,setNotice]=useState('');
  const [reload,setReload]=useState(0);
  const lock=useRef(false), alive=useRef(true);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
  useEffect(()=>{
    let current=true; setLoading(true);setError('');setSelection(null);
    if(mode==='alerts')setReport(null);else setRows([]);
    const request=mode==='alerts'?getFinancialAlerts(accountId).then(r=>{if(current)setReport(r);}):getCategoryCorrections(accountId).then(r=>{if(current)setRows(r.transactions);});
    request.catch(e=>{if(current)setError(e instanceof Error?e.message:'Unable to load data.');}).finally(()=>{if(current)setLoading(false);});
    return()=>{current=false;};
  },[mode,accountId,reload]);
  async function run(task:()=>Promise<void>){
    if(lock.current||loading)return;lock.current=true;setBusy(true);setError('');setNotice('');
    try{await task();}catch(e){if(alive.current)setError(e instanceof Error?e.message:'Unable to save. Refresh and retry.');}
    finally{lock.current=false;if(alive.current)setBusy(false);}
  }
  function ack(a:FinancialAlert){void run(async()=>{
    const updated=await acknowledgeFinancialAlert(accountId,a);
    if(alive.current)setReport(p=>p?{...p,alerts:p.alerts.map(x=>x.id===updated.id?updated:x)}:p);
  });}
  function save(){const selected=selection;if(!selected)return;void run(async()=>{
    const row=await updateTransactionCategory(accountId,selected.row,selected.category);
    if(alive.current){setRows(p=>p.map(x=>x.id===row.id?row:x));setSelection(null);setNotice('Category saved. Refresh financial analyses to see updated category totals.');}
  });}
  return <SafeAreaView style={s.root}><ScrollView contentContainerStyle={s.body}>
    <Pressable disabled={busy} onPress={()=>router.replace({pathname:'/(tabs)/financial-assistant',params:{accountId}} as Href)}><Text style={s.blue}>Back to Financial Assistant</Text></Pressable>
    <Text style={s.title}>Financial controls</Text>
    <View style={s.row}>{(['alerts','categories'] as const).map(m=><Pressable key={m} disabled={busy} onPress={()=>{setNotice('');setMode(m);}} style={[s.button,mode===m&&s.active]}><Text style={s.text}>{m==='alerts'?'Alerts':'Correct categories'}</Text></Pressable>)}</View>
    <Pressable disabled={busy||loading} onPress={()=>{setNotice('');setReload(x=>x+1);}} style={s.button}><Text style={s.blue}>Refresh</Text></Pressable>
    {!!error&&<Text style={s.error}>{error}</Text>}{!!notice&&<Text style={s.blue}>{notice}</Text>}
    {loading?<ActivityIndicator color="#93C5FD"/>:mode==='alerts'?report&&<>
      <FinancialAlertsSummary data={report}/>
      {report.alerts.map(a=><View style={s.card} key={a.id}><Text style={s.text}>{a.title}</Text><Pressable disabled={busy} style={s.button} onPress={()=>ack(a)}><Text style={s.blue}>{a.acknowledged?'Mark as unread':'Acknowledge'}</Text></Pressable></View>)}
    </>:<>
      <Text style={s.caption}>Latest 30 completed transactions. Corrections affect category totals, not balances, original ML scores or anomaly flags. Original model metadata remains historical.</Text>
      {rows.length===0&&!error&&<Text style={s.caption}>No completed transactions.</Text>}
      {rows.map(row=><View key={row.id} style={s.card}>
        <Text style={s.heading}>{row.merchant}</Text><Text style={s.text}>{money(row.amount_minor)} · {row.booked_at.slice(0,10)} UTC</Text>
        <Text style={s.text}>Category: {row.category}</Text>
        {row.correction_revision>0&&<Text style={s.caption}>Manually corrected · Original: {row.original_category} · Revision {row.correction_revision}</Text>}
        <Text style={s.caption}>Stored risk flag: {row.risk_level}</Text>
        <Pressable disabled={busy||row.correction_revision>=50} style={s.button} onPress={()=>setSelection({row,category:CATEGORIES.find(c=>c===row.category)??'Uncategorized'})}><Text style={s.blue}>Correct category</Text></Pressable>
        {selection?.row.id===row.id&&<View style={s.card}>
          <Text style={s.heading}>Choose new category</Text><View style={s.row}>{CATEGORIES.filter(c=>c==='Transfer'||c==='Uncategorized'||(row.amount_minor>0?c==='Income':row.amount_minor<0&&c!=='Income')).map(c=><Pressable key={c} disabled={busy} style={[s.button,selection.category===c&&s.active]} onPress={()=>setSelection({row,category:c})}><Text style={s.text}>{c}</Text></Pressable>)}</View>
          <Text style={s.caption}>Confirm: {row.category} → {selection.category}</Text>
          <View style={s.row}><Pressable disabled={busy||selection.category===row.category} style={s.button} onPress={save}><Text style={s.blue}>Save correction</Text></Pressable><Pressable disabled={busy} style={s.button} onPress={()=>setSelection(null)}><Text style={s.text}>Cancel</Text></Pressable></View>
        </View>}
      </View>)}
    </>}
    {busy&&<ActivityIndicator color="#93C5FD"/>}
  </ScrollView></SafeAreaView>;
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:'#0B0F17'},body:{padding:16,gap:12,paddingBottom:40},title:{color:'#E2E8F0',fontSize:25,fontWeight:'800'},heading:{color:'#E2E8F0',fontWeight:'700',fontSize:16},text:{color:'#E2E8F0'},blue:{color:'#93C5FD',fontWeight:'700'},caption:{color:'#B0BED1',fontSize:12},error:{color:'#FCA5A5'},row:{flexDirection:'row',flexWrap:'wrap',gap:8},button:{backgroundColor:'#16213A',borderWidth:1,borderColor:'#344054',borderRadius:9,padding:10},active:{borderColor:'#93C5FD',backgroundColor:'#294A8A'},card:{backgroundColor:'#111827',padding:12,borderRadius:12,gap:8}});
