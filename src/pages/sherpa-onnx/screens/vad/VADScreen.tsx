import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/ionicons';

export default function VADScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Ionicons name="stats-chart" size={72} style={styles.icon} />
        <Text style={styles.title}>语音活动检测</Text>
        <Text style={styles.subtitle}>即将推出</Text>
        <Text style={styles.description}>
          该功能将实时检测音频流中的语音活动。
        </Text>
        <View style={styles.featureList}>
          <Text style={styles.featureItem}>• 实时语音检测</Text>
          <Text style={styles.featureItem}>• 静音去除</Text>
          <Text style={styles.featureItem}>• 语音分段</Text>
          <Text style={styles.featureItem}>• 低延迟处理</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  icon: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FF9500',
    marginBottom: 24,
  },
  description: {
    fontSize: 16,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  featureList: {
    alignSelf: 'stretch',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
  },
  featureItem: {
    fontSize: 15,
    color: '#000000',
    marginBottom: 12,
    lineHeight: 22,
  },
});
