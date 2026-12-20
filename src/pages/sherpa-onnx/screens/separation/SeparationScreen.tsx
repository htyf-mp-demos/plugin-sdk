import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/ionicons';

export default function SeparationScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Ionicons name="musical-notes" size={72} style={styles.icon} />
        <Text style={styles.title}>音源分离</Text>
        <Text style={styles.subtitle}>即将推出</Text>
        <Text style={styles.description}>
          该功能将人声与背景音乐及其他音源分离。
        </Text>
        <View style={styles.featureList}>
          <Text style={styles.featureItem}>• 人声/音乐分离</Text>
          <Text style={styles.featureItem}>• 多轨隔离</Text>
          <Text style={styles.featureItem}>• 背景去除</Text>
          <Text style={styles.featureItem}>• 导出分离音轨</Text>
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
