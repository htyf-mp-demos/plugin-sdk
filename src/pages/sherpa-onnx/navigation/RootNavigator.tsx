import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';

import HomeScreen from '../screens/home/HomeScreen';
import ModelsScreen from '../screens/models/ModelsScreen';
import STTScreen from '../screens/stt/STTScreen';
import TTSScreen from '../screens/tts/TTSScreen';
import VADScreen from '../screens/vad/VADScreen';
import DiarizationScreen from '../screens/diarization/DiarizationScreen';
import EnhancementScreen from '../screens/enhancement/EnhancementScreen';
import SeparationScreen from '../screens/separation/SeparationScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';
const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerStyle: {
          backgroundColor: '#FFFFFF',
        },
        headerTintColor: '#007AFF',
        headerTitleStyle: {
          fontWeight: '600',
        },
        headerShadowVisible: true,
      }}
    >
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="Models"
        component={ModelsScreen}
        options={{
          title: '模型管理',
        }}
      />
      <Stack.Screen
        name="STT"
        component={STTScreen}
        options={{
          title: '语音转文字',
        }}
      />
      <Stack.Screen
        name="TTS"
        component={TTSScreen}
        options={{
          title: '文字转语音',
        }}
      />
      <Stack.Screen
        name="VAD"
        component={VADScreen}
        options={{
          title: '语音活动检测',
        }}
      />
      <Stack.Screen
        name="Diarization"
        component={DiarizationScreen}
        options={{
          title: '说话人分离',
        }}
      />
      <Stack.Screen
        name="Enhancement"
        component={EnhancementScreen}
        options={{
          title: '语音增强',
        }}
      />
      <Stack.Screen
        name="Separation"
        component={SeparationScreen}
        options={{
          title: '音源分离',
        }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          title: '设置',
        }}
      />
    </Stack.Navigator>
  );
}
