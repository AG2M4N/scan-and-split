import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  JetBrainsMono_500Medium,
  JetBrainsMono_600SemiBold,
  JetBrainsMono_700Bold,
} from '@expo-google-fonts/jetbrains-mono';

import { RootStackParamList } from './src/types';
import { T } from './src/tokens';

import { HomeScreen }       from './src/screens/HomeScreen';
import { UploadScreen }     from './src/screens/UploadScreen';
import { ProcessingScreen } from './src/screens/ProcessingScreen';
import { ReviewScreen }     from './src/screens/ReviewScreen';
import { ContactsScreen }   from './src/screens/ContactsScreen';
import { AssignScreen }     from './src/screens/AssignScreen';
import { SummaryScreen }    from './src/screens/SummaryScreen';
import { SettingsScreen }    from './src/screens/SettingsScreen';
import { SplitDetailScreen } from './src/screens/SplitDetailScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    JetBrainsMono_500Medium,
    JetBrainsMono_600SemiBold,
    JetBrainsMono_700Bold,
  });

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: T.bg }}>
        <ActivityIndicator color={T.accent} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
          <Stack.Screen name="Home"       component={HomeScreen} />
          <Stack.Screen name="Upload"     component={UploadScreen} />
          <Stack.Screen name="Processing" component={ProcessingScreen} />
          <Stack.Screen name="Review"     component={ReviewScreen} />
          <Stack.Screen name="Contacts"   component={ContactsScreen} />
          <Stack.Screen name="Assign"     component={AssignScreen} />
          <Stack.Screen name="Summary"    component={SummaryScreen} />
          <Stack.Screen name="Settings"    component={SettingsScreen} />
          <Stack.Screen name="SplitDetail" component={SplitDetailScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
