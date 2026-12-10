import { useState, type ComponentProps } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { AssistantPreferencesPanel } from './assistant-preferences';

type IconName = ComponentProps<typeof Ionicons>['name'];
type Destination = '/savings-goals' | '/financial-controls' | '/(tabs)/forecast' | '/(tabs)/budgets' | '/(tabs)/recommendations';

export function AssistantWorkspaceTools({accountId, disabled}: {accountId: string; disabled: boolean}) {
  const router = useRouter();
  const [dialog, setDialog] = useState<'preferences' | 'analysis' | null>(null);
  const {width} = useWindowDimensions();
  const compact = width < 380;
  function open(pathname: Destination) {
    if (disabled) return;
    setDialog(null);
    router.push({pathname, params: {accountId}} as Href);
  }
  const actions: {label: string; icon: IconName; run: () => void}[] = [
    {label: 'Preferences', icon: 'settings-outline', run: () => setDialog('preferences')},
    {label: 'Goals', icon: 'flag-outline', run: () => open('/savings-goals')},
    {label: 'Alerts', icon: 'notifications-outline', run: () => open('/financial-controls')},
    {label: 'Tools', icon: 'grid-outline', run: () => setDialog('analysis')},
  ];
  const tools: {label:string; description:string; icon:IconName; path:Destination}[] = [
    {label:'Forecast', description:'Explore 7-day and 30-day balance estimates', icon:'trending-up-outline', path:'/(tabs)/forecast'},
    {label:'Budgets', description:'Review and configure category limits', icon:'wallet-outline', path:'/(tabs)/budgets'},
    {label:'Recommendations', description:'Review personalized financial insights', icon:'bulb-outline', path:'/(tabs)/recommendations'},
    {label:'Financial controls', description:'Review alerts and correct transaction categories', icon:'shield-checkmark-outline', path:'/financial-controls'},
  ];
  return <View style={s.wrap}>
    <View style={s.toolbar}>
      {actions.map(action => <Pressable key={action.label} accessibilityRole="button" accessibilityLabel={action.label}
        disabled={disabled} onPress={action.run} style={({pressed})=>[s.action,compact&&s.compact,disabled&&s.disabled,pressed&&s.pressed]}>
        <Ionicons name={action.icon} size={compact?18:20} color="#93C5FD" />
        <Text style={s.actionText} numberOfLines={1}>{action.label}</Text>
      </Pressable>)}
    </View>
    <Modal visible={dialog!==null} transparent animationType="fade" onRequestClose={()=>setDialog(null)}>
      <View style={s.overlay}>
        <View accessibilityViewIsModal style={s.dialog}>
          <View style={s.header}>
            <View style={{flex:1}}><Text style={s.eyebrow}>AI BANKING / WORKSPACE</Text><Text style={s.title}>{dialog==='preferences'?'Assistant preferences':'Financial tools'}</Text></View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close tools" onPress={()=>setDialog(null)} style={s.close}><Ionicons name="close" size={23} color="#E2E8F0"/></Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.body}>
            {dialog==='preferences' ? <>
              <Text style={s.caption}>Preferences apply to the selected account. Save changes before closing.</Text>
              <AssistantPreferencesPanel key={accountId} accountId={accountId} disabled={disabled} initiallyExpanded />
            </> : tools.map(tool=><Pressable key={tool.path} accessibilityRole="button" disabled={disabled} onPress={()=>open(tool.path)} style={s.tool}>
              <View style={s.icon}><Ionicons name={tool.icon} color="#93C5FD" size={22}/></View>
              <View style={{flex:1,gap:4}}><Text style={s.toolTitle}>{tool.label}</Text><Text style={s.caption}>{tool.description}</Text></View>
              <Ionicons name="chevron-forward" color="#94A3B8" size={18}/>
            </Pressable>)}
          </ScrollView>
        </View>
      </View>
    </Modal>
  </View>;
}
const s=StyleSheet.create({
  wrap:{marginHorizontal:14,marginVertical:6}, toolbar:{flexDirection:'row',gap:6},
  action:{flex:1,minWidth:0,minHeight:52,alignItems:'center',justifyContent:'center',gap:4,paddingHorizontal:3,paddingVertical:7,borderRadius:12,borderWidth:1,borderColor:'#293B52',backgroundColor:'#111B2B'},
  compact:{minHeight:48}, actionText:{fontSize:11,fontWeight:'600',color:'#D6E4F6'},disabled:{opacity:0.45},pressed:{opacity:0.72},
  overlay:{flex:1,backgroundColor:'rgba(3,8,18,0.82)',justifyContent:'center',alignItems:'center',padding:16},
  dialog:{width:'100%',maxWidth:570,maxHeight:'88%',backgroundColor:'#101827',borderRadius:20,borderWidth:1,borderColor:'#34465E',overflow:'hidden'},
  header:{flexDirection:'row',alignItems:'center',padding:18,gap:12,borderBottomWidth:1,borderBottomColor:'#293B52'},
  eyebrow:{color:'#93C5FD',fontSize:10,letterSpacing:1.6,fontWeight:'700'},title:{color:'#F1F5F9',fontSize:20,fontWeight:'700',marginTop:4},
  close:{padding:10,borderRadius:12,backgroundColor:'#1C2A3D'},body:{padding:12,gap:9},
  caption:{fontSize:13,lineHeight:19,color:'#B0BED1'},tool:{flexDirection:'row',alignItems:'center',gap:12,padding:12,borderRadius:12,backgroundColor:'#162236',borderWidth:1,borderColor:'#293B52'},
  icon:{width:42,height:42,borderRadius:12,backgroundColor:'#203354',alignItems:'center',justifyContent:'center'},toolTitle:{fontSize:15,fontWeight:'700',color:'#E2E8F0'},
});
