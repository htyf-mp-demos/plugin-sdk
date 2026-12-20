import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/ionicons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../types/navigation';
import { ModelCategory } from '../../types/modelCategory';
import {
  listModelsByCategory,
  refreshModelsByCategory,
  listDownloadedModelsByCategory,
  getLocalModelPathByCategory,
  downloadModelByCategory,
  deleteModelByCategory,
  subscribeDownloadProgress,
  type ModelMetaBase,
  type DownloadProgress,
} from 'react-native-sherpa-onnx/download';
import { formatBytes } from '../../utils/recommendedModels';
import { getScriptModelsByCategory } from '../../models/scriptModelConfig';

const CATEGORY_LABELS: Record<ModelCategory, string> = {
  [ModelCategory.Stt]: '语音转文字',
  [ModelCategory.Tts]: '文字转语音',
  [ModelCategory.Vad]: '语音活动检测',
  [ModelCategory.Diarization]: '说话人分离',
  [ModelCategory.Enhancement]: '语音增强',
  [ModelCategory.Separation]: '音源分离',
};

const CATEGORY_SCREENS: Record<ModelCategory, keyof RootStackParamList> = {
  [ModelCategory.Stt]: 'STT',
  [ModelCategory.Tts]: 'TTS',
  [ModelCategory.Vad]: 'VAD',
  [ModelCategory.Diarization]: 'Diarization',
  [ModelCategory.Enhancement]: 'Enhancement',
  [ModelCategory.Separation]: 'Separation',
};

/** 将下载错误转为展示用文案；对 254 等常见码给出说明 */
function formatDownloadError(e: unknown): { message: string; hint?: string } {
  const raw = e instanceof Error ? e.message : String(e);
  if (raw.includes('254') || raw === '254') {
    return {
      message: '下载失败 (254)',
      hint:
        '常见原因：网络不稳定、存储权限不足或原生下载模块异常。建议在项目内用脚本预下载：node scripts/download-models.js',
    };
  }
  return { message: raw || '下载失败' };
}

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Models'>;
};

type ModelItem = ModelMetaBase & { isDownloaded?: boolean };

export default function ModelsScreen({ navigation }: Props) {
  const [category, setCategory] = useState<ModelCategory>(ModelCategory.Stt);
  const [catalog, setCatalog] = useState<ModelItem[]>([]);
  const [downloadedIds, setDownloadedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<DownloadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loadingCategoryRef = useRef<ModelCategory | null>(null);

  const loadCategory = useCallback(async (cat: ModelCategory, forceRefresh = false) => {
    setError(null);
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);
    loadingCategoryRef.current = cat;
    try {
      if (forceRefresh) {
        await refreshModelsByCategory(cat, { forceRefresh: true });
      }
      const [list, downloaded] = await Promise.all([
        listModelsByCategory(cat),
        listDownloadedModelsByCategory(cat),
      ]);
      if (loadingCategoryRef.current !== cat) return;
      const ids = new Set(downloaded.map((m) => m.id));
      setCatalog(list.map((m) => ({ ...m, isDownloaded: ids.has(m.id) })));
      setDownloadedIds(ids);
    } catch (e) {
      if (loadingCategoryRef.current !== cat) return;
      const msg = e instanceof Error ? e.message : '加载失败';
      setError(msg);
      setCatalog([]);
      setDownloadedIds(new Set());
    } finally {
      if (loadingCategoryRef.current === cat) {
        loadingCategoryRef.current = null;
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    setCatalog([]);
    setDownloadedIds(new Set());
    setError(null);
    loadCategory(category);
  }, [category, loadCategory]);

  useEffect(() => {
    const unsub = subscribeDownloadProgress((cat, modelId, progress) => {
      if (cat !== category) return;
      setDownloadProgress(progress);
      if (progress.phase === undefined || progress.phase === 'downloading') {
        setDownloadingId(modelId);
      }
      if (progress.percent >= 100) {
        setDownloadingId(null);
        setDownloadProgress(null);
        loadCategory(category);
      }
    });
    return () => unsub();
  }, [category, loadCategory]);

  const handleDownload = useCallback(
    async (id: string) => {
      setError(null);
      setDownloadingId(id);
      try {
        await downloadModelByCategory(category, id, {
          onProgress: (p) => setDownloadProgress(p),
        });
        await loadCategory(category);
      } catch (e) {
        const { message, hint } = formatDownloadError(e);
        setError(hint ? `${message}\n${hint}` : message);
        Alert.alert('下载失败', hint ? `${message}\n\n${hint}` : message);
      } finally {
        setDownloadingId(null);
        setDownloadProgress(null);
      }
    },
    [category, loadCategory]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      Alert.alert('删除模型', `确定删除「${id}」？`, [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            setError(null);
            try {
              await deleteModelByCategory(category, id);
              await loadCategory(category);
            } catch (e) {
              const msg = e instanceof Error ? e.message : '删除失败';
              setError(msg);
              Alert.alert('删除失败', msg);
            }
          },
        },
      ]);
    },
    [category, loadCategory]
  );

  const handleUse = useCallback(
    async (id: string) => {
      const modelLocalPath = await getLocalModelPathByCategory(category, id);
      const params = {
        modelId: id,
        modelLocalPath: modelLocalPath ?? undefined,
      };

      switch (category) {
        case ModelCategory.Stt:
          navigation.navigate('STT', params);
          return;
        case ModelCategory.Tts:
          navigation.navigate('TTS', params);
          return;
        case ModelCategory.Vad:
          navigation.navigate('VAD', params);
          return;
        case ModelCategory.Diarization:
          navigation.navigate('Diarization', params);
          return;
        case ModelCategory.Enhancement:
          navigation.navigate('Enhancement', params);
          return;
        case ModelCategory.Separation:
          navigation.navigate('Separation', params);
          return;
        default:
          // Fallback (should not happen if category enum is exhaustive)
          navigation.navigate(CATEGORY_SCREENS[category]);
      }
    },
    [category, navigation]
  );

  const scriptIds = getScriptModelsByCategory(category).map((m) => m.id);

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.tabs}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContent}
        >
          {(Object.keys(CATEGORY_LABELS) as ModelCategory[]).map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.tab, cat === category && styles.tabActive]}
              onPress={() => setCategory(cat)}
            >
              <Text style={[styles.tabText, cat === category && styles.tabTextActive]}>
                {CATEGORY_LABELS[cat]}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          <Text style={styles.hint}>
            可在项目内运行 scripts 预下载：node scripts/download-models.js
          </Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => loadCategory(category, true)}>
            <Text style={styles.retryButtonText}>重试</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>加载模型列表…</Text>
        </View>
      ) : (
        <>
          {refreshing && (
            <View style={styles.refreshBar}>
              <ActivityIndicator size="small" color="#007AFF" />
              <Text style={styles.refreshText}>正在刷新…</Text>
            </View>
          )}
          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadCategory(category, true)}
                colors={['#007AFF']}
              />
            }
          >
            {catalog.length === 0 && !loading && (
              <View style={styles.empty}>
                <Ionicons name="folder-open-outline" size={48} color="#C7C7CC" />
                <Text style={styles.emptyText}>暂无该类型在线模型</Text>
                <Text style={styles.scriptHint}>
                  脚本推荐 ID：{scriptIds.join(', ') || '无'}
                </Text>
              </View>
            )}
            {catalog.map((model) => {
              const isDownloaded = downloadedIds.has(model.id);
              const isDownloading = downloadingId === model.id;
              const isScriptRecommended = scriptIds.includes(model.id);
              return (
                <View key={model.id} style={styles.card}>
                  <View style={styles.cardMain}>
                    <View style={styles.cardTitleRow}>
                      <Text style={styles.cardTitle} numberOfLines={1}>
                        {model.displayName || model.id}
                      </Text>
                      {isScriptRecommended && (
                        <View style={styles.badge}>
                          <Text style={styles.badgeText}>脚本</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.cardId} numberOfLines={1}>
                      {model.id}
                    </Text>
                    <Text style={styles.cardMeta}>
                      {formatBytes(model.bytes)}
                      {isDownloaded ? ' · 已下载' : ''}
                    </Text>
                    {isDownloading && downloadProgress && (
                      <View style={styles.progressBar}>
                        <View
                          style={[styles.progressFill, { width: `${downloadProgress.percent}%` }]}
                        />
                        <Text style={styles.progressText}>
                          {downloadProgress.phase === 'extracting'
                            ? '解压中…'
                            : `${Math.round(downloadProgress.percent)}%`}
                        </Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.actions}>
                    {isDownloaded ? (
                      <>
                        <TouchableOpacity
                          style={[styles.btn, styles.btnUse]}
                          onPress={() => handleUse(model.id)}
                        >
                          <Ionicons name="play" size={16} color="#FFF" />
                          <Text style={styles.btnUseText}>使用</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.btn, styles.btnDelete]}
                          onPress={() => handleDelete(model.id)}
                        >
                          <Ionicons name="trash-outline" size={16} color="#C62828" />
                          <Text style={styles.btnDeleteText}>删除</Text>
                        </TouchableOpacity>
                      </>
                    ) : (
                      <TouchableOpacity
                        style={[styles.btn, styles.btnDownload]}
                        onPress={() => handleDownload(model.id)}
                        disabled={isDownloading}
                      >
                        {isDownloading ? (
                          <ActivityIndicator size="small" color="#FFF" />
                        ) : (
                          <>
                            <Ionicons name="download-outline" size={16} color="#FFF" />
                            <Text style={styles.btnDownloadText}>下载</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })}
          </ScrollView>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  tabs: {
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  tabsContent: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    flexDirection: 'row',
  },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  tabActive: {
    backgroundColor: '#007AFF',
  },
  tabText: {
    fontSize: 14,
    color: '#333',
  },
  tabTextActive: {
    color: '#FFF',
    fontWeight: '600',
  },
  errorBox: {
    margin: 16,
    padding: 16,
    backgroundColor: '#FFEBEE',
    borderRadius: 12,
  },
  errorText: {
    fontSize: 14,
    color: '#C62828',
    marginBottom: 8,
  },
  hint: {
    fontSize: 12,
    color: '#666',
    marginBottom: 12,
  },
  retryButton: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#007AFF',
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFF',
    fontWeight: '600',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: '#8E8E93',
  },
  refreshBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    gap: 8,
  },
  refreshText: {
    fontSize: 12,
    color: '#8E8E93',
  },
  list: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 8,
  },
  emptyText: {
    fontSize: 15,
    color: '#8E8E93',
  },
  scriptHint: {
    fontSize: 12,
    color: '#C7C7CC',
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardMain: {
    flex: 1,
    minWidth: 0,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    flex: 1,
  },
  badge: {
    backgroundColor: '#34C759',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10,
    color: '#FFF',
    fontWeight: '600',
  },
  cardId: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 2,
  },
  cardMeta: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 4,
  },
  progressBar: {
    height: 20,
    backgroundColor: '#E5E5EA',
    borderRadius: 4,
    marginTop: 8,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  progressFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: '#007AFF',
  },
  progressText: {
    fontSize: 11,
    color: '#333',
    textAlign: 'center',
    zIndex: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 12,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  btnDownload: {
    backgroundColor: '#007AFF',
  },
  btnDownloadText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '600',
  },
  btnUse: {
    backgroundColor: '#34C759',
  },
  btnUseText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '600',
  },
  btnDelete: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#C62828',
  },
  btnDeleteText: {
    color: '#C62828',
    fontSize: 13,
  },
});
