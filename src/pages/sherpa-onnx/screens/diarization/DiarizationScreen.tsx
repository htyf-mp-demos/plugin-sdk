import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/ionicons';

export default function DiarizationScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Ionicons name="people" size={72} style={styles.icon} />
        <Text style={styles.title}>说话人分离</Text>
        <Text style={styles.subtitle}>即将推出</Text>
        <Text style={styles.description}>
          该功能将识别录音中谁在何时说话。
        </Text>
        <View style={styles.featureList}>
          <Text style={styles.featureItem}>• 识别多位说话人</Text>
          <Text style={styles.featureItem}>• 时间线可视化</Text>
          <Text style={styles.featureItem}>• 说话人标注</Text>
          <Text style={styles.featureItem}>• 重叠检测</Text>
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
