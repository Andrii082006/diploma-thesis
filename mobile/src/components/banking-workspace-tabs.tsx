import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import type { ComponentProps } from 'react';
type IconName = ComponentProps<typeof Ionicons>['name'];
function TabIcon({name,focused,primary=false}:{name:IconName;focused:boolean;primary?:boolean}) {
  return <View style={[s.icon,primary&&s.primary,focused&&s.selected]}><Ionicons name={name} size={primary?25:22} color={focused ? "#93C5FD" : "#9AAAC0"}/></View>;
}
export function BankingWorkspaceTabs() {
  const insets = useSafeAreaInsets();
  return <Tabs initialRouteName="home" screenOptions={{
    headerShown:false, tabBarActiveTintColor:'#93C5FD', tabBarInactiveTintColor:'#9AAAC0',
    tabBarStyle:{
      backgroundColor:'#111827',
      borderTopColor:'#293B52',
      height:70 + insets.bottom,
      paddingTop:6,
      paddingBottom:6 + insets.bottom,
    },
    tabBarLabelStyle:{fontSize:12,lineHeight:16,fontWeight:'600'}, tabBarLabelPosition:'below-icon', tabBarHideOnKeyboard:true,
  }}>
    <Tabs.Screen name="home" options={{ title: "Home", tabBarIcon: ({focused}) => <TabIcon name="home-outline" focused={focused} /> }} />
    <Tabs.Screen name="accounts" options={{ title: "Accounts", tabBarIcon: ({focused}) => <TabIcon name="wallet-outline" focused={focused} /> }} />
    <Tabs.Screen name="financial-assistant" options={{ title: "Assistant", tabBarIcon: ({focused}) => <TabIcon name="sparkles-outline" focused={focused} primary /> }} />
    <Tabs.Screen name="analytics" options={{ title: "Analytics", tabBarIcon: ({focused}) => <TabIcon name="bar-chart-outline" focused={focused} /> }} />
    <Tabs.Screen name="profile" options={{ title: "Profile", tabBarIcon: ({focused}) => <TabIcon name="person-outline" focused={focused} /> }} />
    <Tabs.Screen name="assistant" options={{href:null}} />
    <Tabs.Screen name="budgets" options={{href:null}} />
    <Tabs.Screen name="forecast" options={{href:null}} />
    <Tabs.Screen name="recommendations" options={{href:null}} />
  </Tabs>;
}
const s=StyleSheet.create({icon:{width:44,height:32,borderRadius:11,alignItems:'center',justifyContent:'center'},primary:{backgroundColor:'#1E304C'},selected:{backgroundColor:'#294A8A'}});
