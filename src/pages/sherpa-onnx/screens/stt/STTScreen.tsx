import { useState, useEffect, useRef } from 'react';
import {
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Alert,
  Share,
  Platform,
  Pressable,
  ToastAndroid,
  Modal,
  FlatList,
} from 'react-native';
import { styles } from './STTScreen.styles';
import Clipboard from '@react-native-clipboard/clipboard';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, type RouteProp } from '@react-navigation/native';
import * as DocumentPicker from '@react-native-documents/picker';
import {
  autoModelPath,
  fileModelPath,
  getAssetPackPath,
  listAssetModels,
  resolveModelPath,
  listModelsAtPath,
} from 'react-native-sherpa-onnx';
import { DocumentDirectoryPath } from '@dr.pogodin/react-native-fs';
import { ModelCategory } from '../../types/modelCategory';
import type { RootStackParamList } from '../../types/navigation';
import { getSizeHint, getQualityHint } from '../../utils/recommendedModels';
import {
  createSTT,
  createStreamingSTT,
  detectSttModel,
  getOnlineTypeOrNull,
  type STTModelType,
  type SttRecognitionResult,
} from 'react-native-sherpa-onnx/stt';
import { getSttCache, setSttCache, clearSttCache } from '../../engineCache';
import {
  getAssetModelPath,
  getFileModelPath,
  getModelDisplayName,
} from '../../modelConfig';
import { getAudioFilesForModel, type AudioFileInfo } from '../../audioConfig';
import Ionicons from 'react-native-vector-icons/ionicons';
import type {
  SttEngine,
  StreamingSttEngine,
  SttStream,
} from 'react-native-sherpa-onnx/stt';
import {
  AudioRecorder,
  AudioManager,
  useAudioInput,
} from 'react-native-audio-api';

const PAD_PACK_NAME = 'sherpa_models';

export default function STTScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'STT'>>();
  const routeModelId = route.params?.modelId;
  const routeModelLocalPath = route.params?.modelLocalPath;

  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [padModelIds, setPadModelIds] = useState<string[]>([]);
  const [padModelsPath, setPadModelsPath] = useState<string | null>(null);
  const [loadingModels, setLoadingModels] = useState(false);
  const [initResult, setInitResult] = useState<string | null>(null);
  const [currentModelFolder, setCurrentModelFolder] = useState<string | null>(
    null
  );
  const [selectedModelForInit, setSelectedModelForInit] = useState<
    string | null
  >(null);
  const [detectedModels, setDetectedModels] = useState<
    Array<{ type: STTModelType; modelDir: string }>
  >([]);
  const [selectedModelType, setSelectedModelType] =
    useState<STTModelType | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorSource, setErrorSource] = useState<'init' | 'transcribe' | null>(
    null
  );
  const [audioSourceType, setAudioSourceType] = useState<
    'example' | 'own' | 'live' | null
  >(null);
  const [isLiveRecording, setIsLiveRecording] = useState(false);
  const [devicePickerVisible, setDevicePickerVisible] = useState(false);
  const { availableInputs, currentInput, onSelectInput } = useAudioInput();
  const [selectedAudio, setSelectedAudio] = useState<AudioFileInfo | null>(
    null
  );
  const [customAudioPath, setCustomAudioPath] = useState<string | null>(null);
  const [customAudioName, setCustomAudioName] = useState<string | null>(null);
  const [transcriptionResult, setTranscriptionResult] =
    useState<SttRecognitionResult | null>(null);
  const [tokensExpanded, setTokensExpanded] = useState(false);
  const [timestampsExpanded, setTimestampsExpanded] = useState(false);
  const [durationsExpanded, setDurationsExpanded] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [soundPlayer, setSoundPlayer] = useState<any>(null);

  const sttEngineRef = useRef<SttEngine | null>(null);
  const streamingEngineRef = useRef<StreamingSttEngine | null>(null);
  const liveStreamRef = useRef<SttStream | null>(null);
  const audioRecorderRef = useRef<AudioRecorder | null>(null);
  const liveProcessPromiseRef = useRef<Promise<void>>(Promise.resolve());
  const STT_NUM_THREADS = 2;

  const isLiveSupported =
    getOnlineTypeOrNull(selectedModelType ?? undefined) !== null;

  // Load available models on mount
  useEffect(() => {
    loadAvailableModels();
  }, []);

  // If navigated from ModelsScreen, preselect the requested model
  useEffect(() => {
    if (!routeModelId) return;
    setSelectedModelForInit(routeModelId);
    setAvailableModels((prev) => (prev.includes(routeModelId) ? prev : [routeModelId, ...prev]));
  }, [routeModelId]);

  // Restore persisted instance state when entering the screen (no cleanup on unmount)
  useEffect(() => {
    const cached = getSttCache();
    if (cached.engine != null && cached.modelFolder != null) {
      sttEngineRef.current = cached.engine;
      setCurrentModelFolder(cached.modelFolder);
      setSelectedModelForInit(cached.modelFolder);
      setDetectedModels(cached.detectedModels);
      setSelectedModelType(cached.selectedModelType);
      setInitResult(
        `Initialized: ${getModelDisplayName(
          cached.modelFolder
        )}\nDetected models: ${cached.detectedModels
          .map((m) => m.type)
          .join(', ')}`
      );
    }
  }, []);

  const loadAvailableModels = async () => {
    setLoadingModels(true);
    setError(null);
    setErrorSource(null);
    try {
      const assetModels = await listAssetModels();
      const sttFolders = assetModels
        .filter((model) => model.hint === 'stt')
        .map((model) => model.folder);
      console.log('STTScreen: Found asset models:', assetModels);
      // PAD (Play Asset Delivery) or filesystem models: prefer real PAD path, fallback to DocumentDirectoryPath/models
      let padFolders: string[] = [];
      let resolvedPadPath: string | null = null;
      try {
        const padPathFromNative = await getAssetPackPath(PAD_PACK_NAME);
        const fallbackPath = `${DocumentDirectoryPath}/models`;
        const padPath = padPathFromNative ?? fallbackPath;
        const padResults = await listModelsAtPath(padPath);
        padFolders = (padResults || [])
          .filter((m) => m.hint === 'stt')
          .map((m) => m.folder);
        if (padFolders.length > 0) {
          resolvedPadPath = padPath;
          console.log(
            'STTScreen: Found PAD/filesystem STT models:',
            padFolders,
            'at',
            padPath
          );
        }
      } catch (e) {
        console.warn('STTScreen: PAD/listModelsAtPath failed', e);
        padFolders = [];
      }
      setPadModelsPath(resolvedPadPath);

      // Merge: PAD folders, then bundled asset folders (no duplicates)
      const combined = [
        ...padFolders,
        ...sttFolders.filter((f) => !padFolders.includes(f)),
      ];

      setPadModelIds(padFolders);
      if (sttFolders.length > 0) {
        console.log('STTScreen: Found asset models:', sttFolders);
      }
      setAvailableModels(combined);

      if (combined.length === 0) {
        setErrorSource('init');
        setError(
          '未找到 STT 模型，请使用打包资源或 PAD 模型，详见 STT_MODEL_SETUP.md'
        );
      }
    } catch (err) {
      console.error('STTScreen: Failed to load models:', err);
      setErrorSource('init');
      setError('加载可用模型失败');
      setAvailableModels([]);
    } finally {
      setLoadingModels(false);
    }
  };

  const handleInitialize = async (modelFolder: string) => {
    setLoading(true);
    setError(null);
    setErrorSource(null);
    setInitResult(null);
    setDetectedModels([]);
    setSelectedModelType(null);

    try {
      // Release previous engine if switching to another model
      const previous = sttEngineRef.current;
      if (previous) {
        await previous.destroy();
        sttEngineRef.current = null;
        clearSttCache();
      }

      const useRoutedLocalPath =
        routeModelId != null &&
        routeModelLocalPath != null &&
        modelFolder === routeModelId;
      const useFilePath = padModelIds.includes(modelFolder);
      const modelPath = useRoutedLocalPath
        ? fileModelPath(routeModelLocalPath)
        : useFilePath
          ? padModelIds.includes(modelFolder) && padModelsPath
            ? getFileModelPath(modelFolder, ModelCategory.Stt, padModelsPath)
            : getFileModelPath(modelFolder, ModelCategory.Stt)
          : getAssetModelPath(modelFolder);

      const engine = await createSTT({
        modelPath,
        numThreads: STT_NUM_THREADS,
      });

      const detectResult = await detectSttModel(modelPath);
      if (!detectResult.success || !detectResult.detectedModels?.length) {
        await engine.destroy();
        setErrorSource('init');
        setError('未在目录中检测到模型');
        setInitResult('初始化失败：未找到兼容模型');
        return;
      }

      const normalizedDetected = detectResult.detectedModels.map((model) => ({
        ...model,
        type: model.type as STTModelType,
      }));
      const loadedType =
        (detectResult.modelType as STTModelType) ?? normalizedDetected[0]?.type;

      sttEngineRef.current = engine;
      setDetectedModels(normalizedDetected);
      setCurrentModelFolder(modelFolder);
      setSelectedModelForInit(modelFolder);
      if (loadedType) {
        setSelectedModelType(loadedType);
      } else if (normalizedDetected.length === 1 && normalizedDetected[0]) {
        setSelectedModelType(normalizedDetected[0].type);
      }

      const detectedTypes = normalizedDetected.map((m) => m.type).join(', ');
      setInitResult(
        `已初始化：${getModelDisplayName(
          modelFolder
        )}\n检测到的模型：${detectedTypes}`
      );

      setSttCache(
        engine,
        modelFolder,
        normalizedDetected,
        loadedType ?? normalizedDetected[0]?.type ?? null
      );

      setAudioSourceType(null);
      setSelectedAudio(null);
      setCustomAudioPath(null);
      setCustomAudioName(null);
      setTranscriptionResult(null);
    } catch (err) {
      // Log full error details for debugging
      console.error('Initialization error:', err);

      let errorMessage = '未知错误';
      if (err instanceof Error) {
        errorMessage = err.message;
        // Include error code if available (React Native error objects)
        if ('code' in err) {
          errorMessage = `[${err.code}] ${errorMessage}`;
        }
        // Include stack trace in console
        if (err.stack) {
          console.error('Stack trace:', err.stack);
        }
      } else if (typeof err === 'object' && err !== null) {
        // Handle React Native error objects
        const errorObj = err as any;
        errorMessage =
          errorObj.message ||
          errorObj.userInfo?.NSLocalizedDescription ||
          JSON.stringify(err);
        if (errorObj.code) {
          errorMessage = `[${errorObj.code}] ${errorMessage}`;
        }
      }

      setErrorSource('init');
      setError(errorMessage);
      setInitResult(
        `初始化失败：${errorMessage}\n\n错误已上报，我们将在下次应用更新中尽快修复。`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleTranscribe = async () => {
    if (!currentModelFolder) {
      setErrorSource('transcribe');
      setError('请先选择模型');
      return;
    }

    // If a custom audio file was chosen, prefer it
    if (!selectedAudio && !customAudioPath) {
      setErrorSource('transcribe');
      setError('请选择音频文件（示例或本地 WAV）');
      return;
    }

    setTranscribing(true);
    setError(null);
    setErrorSource(null);
    setTranscriptionResult(null);

    try {
      let pathToTranscribe: string;

      if (customAudioPath) {
        pathToTranscribe = customAudioPath;
      } else {
        // Resolve audio file path (using auto detection - tries asset first, then file system)
        const audioPathConfig = autoModelPath(selectedAudio!.id);
        pathToTranscribe = await resolveModelPath(audioPathConfig);
      }

      const engine = sttEngineRef.current;
      if (!engine) {
        setErrorSource('transcribe');
        setError('STT 引擎未初始化');
        return;
      }
      const result = await engine.transcribeFile(pathToTranscribe);
      setTranscriptionResult(result);
    } catch (err) {
      const msg =
        (err instanceof Error ? err.message : (err as any)?.message) ?? '';
      if (msg.includes('cache_last_time')) {
        const friendly =
          '该模型似乎是 NeMo 流式 transducer（如 "streaming fast conformer"）。文件转写当前需要非流式 NeMo transducer 模型，请使用为离线/非流式导出的模型，或选择其他 STT 模型。';
        Alert.alert('不支持转写', friendly);
        setErrorSource('transcribe');
        setError(friendly);
        return;
      }

      let errorMessage = '未知错误';
      if (err instanceof Error) {
        errorMessage = err.message;
        if ('code' in err) {
          errorMessage = `[${err.code}] ${errorMessage}`;
        }
      } else if (typeof err === 'object' && err !== null) {
        const errorObj = err as any;
        errorMessage =
          errorObj.message ||
          errorObj.userInfo?.NSLocalizedDescription ||
          JSON.stringify(err);
        if (errorObj.code) {
          errorMessage = `[${errorObj.code}] ${errorMessage}`;
        }
      }

      setErrorSource('transcribe');
      setError(errorMessage);
    } finally {
      setTranscribing(false);
    }
  };

  const handleFree = async () => {
    const engine = sttEngineRef.current;
    if (!engine) return;
    try {
      await engine.destroy();
    } catch (err) {
      console.error('STTScreen: Failed to destroy STT:', err);
    }
    sttEngineRef.current = null;
    clearSttCache();
    setCurrentModelFolder(null);
    setSelectedModelForInit(null);
    setDetectedModels([]);
    setSelectedModelType(null);
    setInitResult(null);
    setAudioSourceType(null);
    setSelectedAudio(null);
    setCustomAudioPath(null);
    setCustomAudioName(null);
    setTranscriptionResult(null);
    setError(null);
    setErrorSource(null);
  };

  const handlePickLocalFile = async () => {
    setError(null);
    setErrorSource(null);
    setTranscriptionResult(null);

    try {
      const res = await DocumentPicker.pick({
        type: [DocumentPicker.types.audio],
      });

      // res may be an array or single object depending on version/config
      const file = Array.isArray(res) ? res[0] : res;
      const uri = file.uri || file.name;
      const name = file.name || uri?.split('/')?.pop() || 'local.wav';

      if (!uri) {
        setErrorSource('transcribe');
        setError('无法从选择器获取文件 URI');
        return;
      }

      setCustomAudioPath(uri);
      setCustomAudioName(name);
      // clear example selection when choosing a local file
      setSelectedAudio(null);
    } catch (err: any) {
      const isCancel =
        (DocumentPicker &&
          typeof (DocumentPicker as any).isCancel === 'function' &&
          (DocumentPicker as any).isCancel(err)) ||
        err?.code === 'DOCUMENT_PICKER_CANCELED' ||
        err?.name === 'DocumentPickerCanceled' ||
        (typeof err?.message === 'string' &&
          err.message.toLowerCase().includes('cancel'));
      if (isCancel) {
        // user cancelled, ignore
        return;
      }
      console.error('File pick error:', err);
      setErrorSource('transcribe');
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handlePlayAudio = () => {
    if (!customAudioPath) return;

    try {
      // Try to use react-native-sound if available

      const Sound = require('react-native-sound');
      Sound.setCategory('Playback');

      // Stop previous player if any
      if (soundPlayer) {
        soundPlayer.stop();
        soundPlayer.release();
      }

      const player = new Sound(customAudioPath, '', (soundErr: any) => {
        if (soundErr) {
          console.error('Failed to load sound', soundErr);
          Alert.alert('错误', '加载音频文件失败');
          return;
        }
        // Play the audio
        player.play((success: boolean) => {
          if (!success) {
            Alert.alert('错误', '播放失败');
          }
          player.release();
        });
      });

      setSoundPlayer(player);
    } catch {
      Alert.alert(
        '音频播放不可用',
        '请安装 react-native-sound 以播放音频文件：\n\ncd example\nnpm install react-native-sound'
      );
    }
  };

  const handleLivePressIn = async () => {
    if (!currentModelFolder || !selectedModelType || !isLiveSupported) return;
    // Tap again while recording = stop (fallback when onPressOut doesn't fire on iOS)
    if (isLiveRecording) {
      handleLivePressOut();
      return;
    }
    setError(null);
    setErrorSource(null);
    setTranscriptionResult(null);

    try {
      let status = await AudioManager.checkRecordingPermissions();
      if (status !== 'Granted') {
        status = await AudioManager.requestRecordingPermissions();
      }
      if (status !== 'Granted') {
        setErrorSource('transcribe');
        setError('实时转写需要麦克风权限');
        return;
      }
      AudioManager.setAudioSessionOptions({
        iosCategory: 'playAndRecord',
        iosMode: 'measurement',
        iosOptions: [],
      });
      const activated = await AudioManager.setAudioSessionActivity(true);
      if (!activated) {
        setErrorSource('transcribe');
        setError('无法激活音频会话');
        return;
      }

      const useRoutedLocalPath =
        routeModelId != null &&
        routeModelLocalPath != null &&
        currentModelFolder === routeModelId;
      const useFilePath = padModelIds.includes(currentModelFolder);
      const modelPathConfig = useRoutedLocalPath
        ? fileModelPath(routeModelLocalPath)
        : useFilePath
          ? padModelsPath
            ? getFileModelPath(
                currentModelFolder,
                ModelCategory.Stt,
                padModelsPath
              )
            : getFileModelPath(currentModelFolder, ModelCategory.Stt)
          : getAssetModelPath(currentModelFolder);

      const onlineType = getOnlineTypeOrNull(selectedModelType);
      if (!onlineType) return;

      const engine = await createStreamingSTT({
        modelPath: modelPathConfig,
        modelType: onlineType,
        numThreads: STT_NUM_THREADS,
      });
      streamingEngineRef.current = engine;
      const stream = await engine.createStream();
      liveStreamRef.current = stream;

      let recorder = audioRecorderRef.current;
      if (!recorder) {
        recorder = new AudioRecorder();
        audioRecorderRef.current = recorder;
      }
      const sampleRate = 16000;
      recorder.onAudioReady(
        {
          sampleRate,
          bufferLength: Math.round(0.1 * sampleRate),
          channelCount: 1,
        },
        async ({ buffer }) => {
          const channelData = buffer.getChannelData(0);
          const samples = Array.from(channelData);

          const streamCurrent = liveStreamRef.current;
          if (!streamCurrent) return;
          const prev = liveProcessPromiseRef.current;
          liveProcessPromiseRef.current = (async () => {
            await prev;
            if (!liveStreamRef.current) return;
            try {
              const { result } = await streamCurrent.processAudioChunk(
                samples,
                buffer.sampleRate
              );
              setTranscriptionResult({
                text: result.text,
                tokens: result.tokens,
                timestamps: result.timestamps,
                lang: '',
                emotion: '',
                event: '',
                durations: [],
              });
            } catch {
              // ignore chunk errors (e.g. after release)
            }
          })();
        }
      );
      const startResult = recorder.start();
      if (startResult.status === 'error') {
        setErrorSource('transcribe');
        setError(startResult.message ?? '开始录音失败');
        await stream.release();
        await engine.destroy();
        streamingEngineRef.current = null;
        liveStreamRef.current = null;
        return;
      }
      setIsLiveRecording(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorSource('transcribe');
      setError(msg);
    }
  };

  const handleLivePressOut = async () => {
    if (!isLiveRecording) return;
    // Update UI immediately so the button turns back from red (don't wait for async cleanup)
    setIsLiveRecording(false);

    const recorder = audioRecorderRef.current;
    const stream = liveStreamRef.current;
    const engine = streamingEngineRef.current;

    recorder?.clearOnAudioReady();
    const stopResult = recorder?.stop();
    // Wait for in-flight processAudioChunk calls (with timeout so we don't hang if recorder never settles)
    try {
      await Promise.race([
        liveProcessPromiseRef.current,
        new Promise<void>((r) => setTimeout(r, 3000)),
      ]);
    } catch {
      // ignore
    }
    if (stopResult?.status === 'error') {
      setErrorSource('transcribe');
      setError(stopResult.message ?? '停止录音失败');
    }
    await AudioManager.setAudioSessionActivity(false);

    if (stream && engine) {
      try {
        await stream.inputFinished();
        while (await stream.isReady()) {
          await stream.decode();
          const result = await stream.getResult();
          setTranscriptionResult({
            text: result.text,
            tokens: result.tokens,
            timestamps: result.timestamps,
            lang: '',
            emotion: '',
            event: '',
            durations: [],
          });
        }
      } catch {
        // ignore
      } finally {
        try {
          await stream.release();
        } catch {}
        try {
          await engine.destroy();
        } catch {}
        streamingEngineRef.current = null;
        liveStreamRef.current = null;
      }
    }
  };

  const showLiveNotSupportedMessage = () => {
    const message =
      '该模型不支持实时转写，请使用流式模型（如 transducer、paraformer、zipformer2_ctc）。';
    if (Platform.OS === 'android') {
      ToastAndroid.show(message, ToastAndroid.LONG);
    } else {
      Alert.alert('不支持实时', message);
    }
  };

  // Get available audio files for current model
  const availableAudioFiles = currentModelFolder
    ? getAudioFilesForModel(currentModelFolder)
    : [];

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.body}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          style={styles.scrollView}
          keyboardShouldPersistTaps="handled"
        >
          {currentModelFolder != null && (
            <TouchableOpacity
              style={styles.freeButton}
              onPress={handleFree}
              disabled={loading}
            >
              <Text style={styles.freeButtonText}>释放模型</Text>
            </TouchableOpacity>
          )}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>1. 初始化模型</Text>
            <Text style={styles.hint}>
              选择模型后点击「使用模型」。
            </Text>

            {(currentModelFolder || selectedModelForInit) && (
              <View style={styles.currentModelContainer}>
                <Text style={styles.currentModelText}>
                  {currentModelFolder
                    ? `已初始化：${getModelDisplayName(currentModelFolder)}`
                    : `已选：${
                        selectedModelForInit
                          ? getModelDisplayName(selectedModelForInit)
                          : ''
                      }`}
                </Text>
              </View>
            )}

            {loadingModels ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.loadingText}>
                  正在发现可用模型…
                </Text>
              </View>
            ) : availableModels.length === 0 ? (
              <View style={styles.warningContainer}>
                <Text style={styles.warningText}>
                  未在 assets/models/ 中找到模型，请先添加 STT 模型。详见 STT_MODEL_SETUP.md。
                </Text>
              </View>
            ) : (
              <View style={styles.modelButtons}>
                {availableModels.map((modelFolder) => {
                  const isSelected = selectedModelForInit === modelFolder;
                  const isInitialized = currentModelFolder === modelFolder;
                  return (
                    <TouchableOpacity
                      key={modelFolder}
                      style={[
                        styles.modelButton,
                        isSelected && styles.modelButtonActive,
                        isInitialized && styles.modelButtonInitialized,
                        loading && styles.buttonDisabled,
                      ]}
                      onPress={() => setSelectedModelForInit(modelFolder)}
                      disabled={loading}
                    >
                      <Text
                        style={[
                          styles.modelButtonText,
                          isSelected && styles.modelButtonTextActive,
                        ]}
                      >
                        {getModelDisplayName(modelFolder)}
                      </Text>
                      {(() => {
                        const sizeHintInfo = getSizeHint(modelFolder);
                        const qualityHintInfo = getQualityHint(modelFolder);

                        return (
                          <View style={styles.modelHintRow}>
                            <View style={styles.modelHintGroup}>
                              <Ionicons
                                name={sizeHintInfo.iconName as any}
                                size={12}
                                color={sizeHintInfo.iconColor}
                              />
                              <Text style={styles.modelHintText}>
                                {sizeHintInfo.tier}
                              </Text>
                            </View>

                            <View style={styles.modelHintGroup}>
                              <Ionicons
                                name={qualityHintInfo.iconName as any}
                                size={12}
                                color={qualityHintInfo.iconColor}
                              />
                              <Text style={styles.modelHintText}>
                                {qualityHintInfo.text.split(',')[0]}
                              </Text>
                            </View>
                          </View>
                        );
                      })()}
                      <Text style={styles.modelFolderText}>{modelFolder}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <>
              <TouchableOpacity
                style={[
                  styles.button,
                  styles.applyButton,
                  loading && styles.buttonDisabled,
                ]}
                onPress={() =>
                  handleInitialize(
                    selectedModelForInit ?? currentModelFolder ?? ''
                  )
                }
                disabled={
                  loading || (!selectedModelForInit && !currentModelFolder)
                }
              >
                {loading ? (
                  <View style={styles.applyButtonContent}>
                    <ActivityIndicator
                      size="small"
                      color="#FFFFFF"
                      style={styles.applyButtonSpinner}
                    />
                    <Text style={styles.buttonText}>初始化中…</Text>
                  </View>
                ) : (
                  <Text style={styles.buttonText}>使用模型</Text>
                )}
              </TouchableOpacity>
            </>

            {initResult && !(error && errorSource === 'init') && (
              <View style={styles.resultContainer}>
                <Text style={styles.resultLabel}>结果：</Text>
                <Text style={styles.resultText}>{initResult}</Text>
              </View>
            )}

            {error && errorSource === 'init' && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorLabel}>Error:</Text>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}
          </View>

          {detectedModels.length > 1 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>2. 选择模型类型</Text>
              <Text style={styles.hint}>
                检测到多种模型类型，请选择用于转写的类型。
              </Text>

              <View style={styles.detectedModelsContainer}>
                {detectedModels.map((model, index) => (
                  <TouchableOpacity
                    key={`${model.type}-${index}`}
                    style={[
                      styles.detectedModelButton,
                      selectedModelType === model.type &&
                        styles.detectedModelButtonActive,
                    ]}
                    onPress={() => setSelectedModelType(model.type)}
                  >
                    <Text
                      style={[
                        styles.detectedModelButtonText,
                        selectedModelType === model.type &&
                          styles.detectedModelButtonTextActive,
                      ]}
                    >
                      {model.type.toUpperCase()}
                    </Text>
                    <Text style={styles.detectedModelPath}>
                      {getModelDisplayName(
                        model.modelDir.replace(/^.*[/\\]/, '') || model.modelDir
                      )}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {!selectedModelType && (
                <View style={styles.warningContainer}>
                  <Text style={styles.warningText}>
                    请在上方选择模型类型
                  </Text>
                </View>
              )}
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {detectedModels.length > 1
                ? '3. 转写音频'
                : '2. 转写音频'}
            </Text>
            <Text style={styles.hint}>
              选择音频来源并使用所选模型进行转写。
            </Text>

            {!selectedModelType && (
              <View style={styles.warningContainer}>
                <Text style={styles.warningText}>
                  {!currentModelFolder
                    ? '请先初始化模型目录'
                    : '请先选择模型类型'}
                </Text>
              </View>
            )}

            {selectedModelType && !audioSourceType && (
              <>
                <Text style={styles.subsectionTitle}>选择音频来源：</Text>
                <View style={styles.sourceChoiceRow}>
                  <TouchableOpacity
                    style={[styles.sourceChoiceButton, styles.flex1]}
                    onPress={() => setAudioSourceType('example')}
                  >
                    <View style={styles.rowCenter}>
                      <Ionicons
                        name="folder-outline"
                        size={18}
                        style={styles.iconInline}
                      />
                        <Text style={styles.sourceChoiceButtonText}>
                        示例音频
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.sourceChoiceButton, styles.flex1]}
                    onPress={() => setAudioSourceType('own')}
                  >
                    <View style={styles.rowCenter}>
                      <Ionicons
                        name="musical-notes"
                        size={18}
                        style={styles.iconInline}
                      />
                        <Text style={styles.sourceChoiceButtonText}>
                        选择本地音频
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.sourceChoiceButton,
                      styles.flex1,
                      !isLiveSupported && styles.sourceChoiceButtonDisabled,
                    ]}
                    onPress={() => {
                      if (isLiveSupported) {
                        setAudioSourceType('live');
                      } else {
                        showLiveNotSupportedMessage();
                      }
                    }}
                  >
                    <View style={styles.rowCenter}>
                      <Ionicons
                        name="mic"
                        size={18}
                        style={styles.iconInline}
                      />
                        <Text style={styles.sourceChoiceButtonText}>
                        实时转写
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {selectedModelType &&
              audioSourceType === 'example' &&
              availableAudioFiles.length > 0 && (
                <>
                  <Text style={styles.subsectionTitle}>选择音频文件：</Text>
                  <View style={styles.audioFilesContainer}>
                    {availableAudioFiles.map((audioFile) => (
                      <TouchableOpacity
                        key={audioFile.id}
                        style={[
                          styles.audioFileButton,
                          selectedAudio?.id === audioFile.id &&
                            styles.audioFileButtonActive,
                        ]}
                        onPress={() => setSelectedAudio(audioFile)}
                      >
                        <Text
                          style={[
                            styles.audioFileButtonText,
                            selectedAudio?.id === audioFile.id &&
                              styles.audioFileButtonTextActive,
                          ]}
                        >
                          {audioFile.name}
                        </Text>
                        <Text style={styles.audioFileDescription}>
                          {audioFile.description}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {selectedAudio && (
                    <TouchableOpacity
                      style={[
                        styles.button,
                        (transcribing || loading) && styles.buttonDisabled,
                      ]}
                      onPress={handleTranscribe}
                      disabled={transcribing || loading}
                    >
                      {transcribing ? (
                        <ActivityIndicator color="#fff" />
                      ) : (
                        <Text style={styles.buttonText}>转写音频</Text>
                      )}
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={[styles.secondaryButton, styles.mt15]}
                    onPress={() => {
                      setAudioSourceType(null);
                      setSelectedAudio(null);
                      setTranscriptionResult(null);
                    }}
                  >
                    <Text style={styles.secondaryButtonText}>
                      ← 更换音频来源
                    </Text>
                  </TouchableOpacity>
                </>
              )}

            {selectedModelType && audioSourceType === 'own' && (
              <>
                <Text style={styles.subsectionTitle}>选择本地 WAV 文件：</Text>
                <TouchableOpacity
                  style={[styles.button, loading && styles.buttonDisabled]}
                  onPress={handlePickLocalFile}
                  disabled={loading}
                >
                  <View style={styles.rowCenter}>
                    <Ionicons
                      name="folder-open-outline"
                      size={16}
                      style={styles.iconInline}
                    />
                    <Text style={styles.buttonText}>选择本地 WAV</Text>
                  </View>
                </TouchableOpacity>

                {customAudioName && (
                  <View style={styles.selectedFileContainer}>
                    <Text style={styles.selectedFileLabel}>已选文件：</Text>
                    <Text style={styles.selectedFileName}>
                      {customAudioName}
                    </Text>

                    <TouchableOpacity
                      style={[styles.playButton]}
                      onPress={handlePlayAudio}
                    >
                      <View style={styles.rowAlignCenter}>
                        <Ionicons
                          name="play"
                          size={16}
                          style={styles.iconInline}
                        />
                        <Text style={styles.playButtonText}>播放音频</Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                )}

                {customAudioPath && (
                  <TouchableOpacity
                    style={[
                      styles.button,
                      (transcribing || loading) && styles.buttonDisabled,
                      styles.mt12,
                    ]}
                    onPress={handleTranscribe}
                    disabled={transcribing || loading}
                  >
                    {transcribing ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={styles.buttonText}>Transcribe Audio</Text>
                    )}
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[styles.secondaryButton, styles.mt15]}
                  onPress={() => {
                    setAudioSourceType(null);
                    setCustomAudioPath(null);
                    setCustomAudioName(null);
                    setTranscriptionResult(null);
                    if (soundPlayer) {
                      soundPlayer.stop();
                      soundPlayer.release();
                      setSoundPlayer(null);
                    }
                  }}
                >
                  <Text style={styles.secondaryButtonText}>
                    ← Change Audio Source
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {selectedModelType && audioSourceType === 'live' && (
              <>
                <Text style={styles.subsectionTitle}>实时转写</Text>
                <View style={styles.audioDeviceRow}>
                  <Text style={styles.audioDeviceLabel}>输入设备：</Text>
                  <TouchableOpacity
                    style={styles.audioDevicePicker}
                    onPress={() => setDevicePickerVisible(true)}
                    disabled={isLiveRecording}
                  >
                    <Text
                      style={styles.audioDevicePickerText}
                      numberOfLines={1}
                    >
                      {currentInput?.name ?? '默认'}
                    </Text>
                    <Ionicons
                      name="chevron-down"
                      size={18}
                      style={styles.audioDeviceChevron}
                    />
                  </TouchableOpacity>
                </View>
                <Modal
                  visible={devicePickerVisible}
                  transparent
                  animationType="fade"
                  onRequestClose={() => setDevicePickerVisible(false)}
                >
                  <Pressable
                    style={styles.deviceModalOverlay}
                    onPress={() => setDevicePickerVisible(false)}
                  >
                    <TouchableOpacity
                      style={styles.deviceModalContent}
                      activeOpacity={1}
                      onPress={() => {}}
                    >
                      <Text style={styles.deviceModalTitle}>
                        选择输入设备
                      </Text>
                      <FlatList
                        data={availableInputs}
                        keyExtractor={(item) => item.id}
                        renderItem={({ item }) => (
                          <TouchableOpacity
                            style={[
                              styles.deviceModalItem,
                              currentInput?.id === item.id &&
                                styles.deviceModalItemActive,
                            ]}
                            onPress={async () => {
                              await onSelectInput(item);
                              setDevicePickerVisible(false);
                            }}
                          >
                            <Text style={styles.deviceModalItemText}>
                              {item.name}
                            </Text>
                            {item.category ? (
                              <Text style={styles.deviceModalItemCategory}>
                                {item.category}
                              </Text>
                            ) : null}
                          </TouchableOpacity>
                        )}
                      />
                      <TouchableOpacity
                        style={styles.deviceModalCancel}
                        onPress={() => setDevicePickerVisible(false)}
                      >
                        <Text style={styles.deviceModalCancelText}>取消</Text>
                      </TouchableOpacity>
                    </TouchableOpacity>
                  </Pressable>
                </Modal>
                <View style={styles.rowCenter}>
                  <Pressable
                    style={[
                      styles.liveMicButton,
                      isLiveRecording && styles.liveMicButtonActive,
                    ]}
                    onPressIn={handleLivePressIn}
                    onPressOut={handleLivePressOut}
                  >
                    <Ionicons name="mic" size={48} style={styles.liveMicIcon} />
                  </Pressable>
                </View>
                <Text style={styles.liveHint}>
                  按住按钮说话，松开后查看转写结果。
                </Text>
                <TouchableOpacity
                  style={[styles.secondaryButton, styles.mt15]}
                  onPress={() => {
                    if (isLiveRecording) return;
                    setAudioSourceType(null);
                    setTranscriptionResult(null);
                  }}
                  disabled={isLiveRecording}
                >
                  <Text style={styles.secondaryButtonText}>
                    ← Change Audio Source
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {selectedModelType &&
              (audioSourceType === 'example' ||
                audioSourceType === 'own' ||
                audioSourceType === 'live') &&
              (audioSourceType === 'live' || transcriptionResult) && (
                <View
                  style={[
                    styles.resultSection,
                    audioSourceType === 'live' && styles.liveResultContainer,
                  ]}
                >
                  {transcriptionResult ? (
                    <>
                      <View style={styles.resultLabelRow}>
                        <Text style={styles.resultLabel}>转写结果：</Text>
                        <View style={styles.resultLabelActions}>
                          <TouchableOpacity
                            style={styles.copyIconButton}
                            onPress={() => {
                              const t = transcriptionResult.text ?? '';
                              if (t) Clipboard.setString(t);
                            }}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          >
                            <Ionicons
                              name="copy-outline"
                              size={20}
                              color="#2e7d32"
                            />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.copyIconButton}
                            onPress={() => {
                              const t = transcriptionResult.text ?? '';
                              if (t) {
                                Share.share({
                                  message: t,
                                  title: '转写结果',
                                });
                              }
                            }}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          >
                            <Ionicons
                              name="share-outline"
                              size={20}
                              color="#2e7d32"
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                      <Text style={styles.resultText} selectable>
                        {transcriptionResult.text ?? ''}
                      </Text>
                      {(transcriptionResult.lang ||
                        transcriptionResult.emotion ||
                        transcriptionResult.event) && (
                        <View style={styles.metaRow}>
                          {transcriptionResult.lang ? (
                            <Text style={styles.metaText}>
                              语言: {transcriptionResult.lang}
                            </Text>
                          ) : null}
                          {transcriptionResult.emotion ? (
                            <Text style={styles.metaText}>
                              情绪: {transcriptionResult.emotion}
                            </Text>
                          ) : null}
                          {transcriptionResult.event ? (
                            <Text style={styles.metaText}>
                              事件: {transcriptionResult.event}
                            </Text>
                          ) : null}
                        </View>
                      )}
                      <TouchableOpacity
                        style={styles.expandHeader}
                        onPress={() => setTokensExpanded((e) => !e)}
                      >
                        <Ionicons
                          name={
                            tokensExpanded ? 'chevron-down' : 'chevron-forward'
                          }
                          size={18}
                          color="#2e7d32"
                        />
                        <Text style={styles.expandHeaderText}>
                          词元 ({(transcriptionResult.tokens ?? []).length})
                        </Text>
                      </TouchableOpacity>
                      {tokensExpanded && (
                        <View style={styles.expandContent}>
                          <View style={styles.expandActionRow}>
                            <TouchableOpacity
                              style={styles.expandActionBtn}
                              onPress={() => {
                                const arr = transcriptionResult.tokens ?? [];
                                Clipboard.setString(
                                  Array.isArray(arr)
                                    ? JSON.stringify(arr)
                                    : String(arr)
                                );
                              }}
                            >
                              <Ionicons
                                name="copy-outline"
                                size={18}
                                color="#2e7d32"
                                style={styles.expandActionIcon}
                              />
                              <Text style={styles.expandActionLabel}>复制</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.expandActionBtn}
                              onPress={() => {
                                const arr = transcriptionResult.tokens ?? [];
                                const str = Array.isArray(arr)
                                  ? JSON.stringify(arr)
                                  : String(arr);
                                Share.share({
                                  message: str,
                                  title: '词元',
                                });
                              }}
                            >
                              <Ionicons
                                name="share-outline"
                                size={18}
                                color="#2e7d32"
                                style={styles.expandActionIcon}
                              />
                              <Text style={styles.expandActionLabel}>
                                分享
                              </Text>
                            </TouchableOpacity>
                          </View>
                          <Text style={styles.expandListItem}>
                            {(transcriptionResult.tokens ?? []).join(', ')}
                          </Text>
                        </View>
                      )}
                      <TouchableOpacity
                        style={styles.expandHeader}
                        onPress={() => setTimestampsExpanded((e) => !e)}
                      >
                        <Ionicons
                          name={
                            timestampsExpanded
                              ? 'chevron-down'
                              : 'chevron-forward'
                          }
                          size={18}
                          color="#2e7d32"
                        />
                        <Text style={styles.expandHeaderText}>
                          时间戳 (
                          {(transcriptionResult.timestamps ?? []).length})
                        </Text>
                      </TouchableOpacity>
                      {timestampsExpanded && (
                        <View style={styles.expandContent}>
                          <View style={styles.expandActionRow}>
                            <TouchableOpacity
                              style={styles.expandActionBtn}
                              onPress={() => {
                                const arr =
                                  transcriptionResult.timestamps ?? [];
                                Clipboard.setString(
                                  Array.isArray(arr)
                                    ? JSON.stringify(arr)
                                    : String(arr)
                                );
                              }}
                            >
                              <Ionicons
                                name="copy-outline"
                                size={18}
                                color="#2e7d32"
                                style={styles.expandActionIcon}
                              />
                              <Text style={styles.expandActionLabel}>复制</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.expandActionBtn}
                              onPress={() => {
                                const arr =
                                  transcriptionResult.timestamps ?? [];
                                const str = Array.isArray(arr)
                                  ? JSON.stringify(arr)
                                  : String(arr);
                                Share.share({
                                  message: str,
                                  title: '时间戳',
                                });
                              }}
                            >
                              <Ionicons
                                name="share-outline"
                                size={18}
                                color="#2e7d32"
                                style={styles.expandActionIcon}
                              />
                              <Text style={styles.expandActionLabel}>
                                分享
                              </Text>
                            </TouchableOpacity>
                          </View>
                          {(transcriptionResult.timestamps ?? []).length >
                            0 && (
                            <ScrollView
                              style={styles.expandListWrap}
                              nestedScrollEnabled
                              showsVerticalScrollIndicator
                            >
                              {(transcriptionResult.timestamps ?? []).map(
                                (item, i) => (
                                  <Text
                                    key={`ts-${i}`}
                                    style={styles.expandListItem}
                                  >
                                    [{String(item)}]
                                  </Text>
                                )
                              )}
                            </ScrollView>
                          )}
                        </View>
                      )}
                      <TouchableOpacity
                        style={styles.expandHeader}
                        onPress={() => setDurationsExpanded((e) => !e)}
                      >
                        <Ionicons
                          name={
                            durationsExpanded
                              ? 'chevron-down'
                              : 'chevron-forward'
                          }
                          size={18}
                          color="#2e7d32"
                        />
                        <Text style={styles.expandHeaderText}>
                          Durations (
                          {(transcriptionResult.durations ?? []).length})
                        </Text>
                      </TouchableOpacity>
                      {durationsExpanded && (
                        <View style={styles.expandContent}>
                          <View style={styles.expandActionRow}>
                            <TouchableOpacity
                              style={styles.expandActionBtn}
                              onPress={() => {
                                const arr = transcriptionResult.durations ?? [];
                                Clipboard.setString(
                                  Array.isArray(arr)
                                    ? JSON.stringify(arr)
                                    : String(arr)
                                );
                              }}
                            >
                              <Ionicons
                                name="copy-outline"
                                size={18}
                                color="#2e7d32"
                                style={styles.expandActionIcon}
                              />
                              <Text style={styles.expandActionLabel}>复制</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.expandActionBtn}
                              onPress={() => {
                                const arr = transcriptionResult.durations ?? [];
                                const str = Array.isArray(arr)
                                  ? JSON.stringify(arr)
                                  : String(arr);
                                Share.share({
                                  message: str,
                                  title: 'Durations',
                                });
                              }}
                            >
                              <Ionicons
                                name="share-outline"
                                size={18}
                                color="#2e7d32"
                                style={styles.expandActionIcon}
                              />
                              <Text style={styles.expandActionLabel}>
                                分享
                              </Text>
                            </TouchableOpacity>
                          </View>
                          {(transcriptionResult.durations ?? []).length > 0 && (
                            <ScrollView
                              style={styles.expandListWrap}
                              nestedScrollEnabled
                              showsVerticalScrollIndicator
                            >
                              {(transcriptionResult.durations ?? []).map(
                                (item, i) => (
                                  <Text
                                    key={`d-${i}`}
                                    style={styles.expandListItem}
                                  >
                                    [{String(item)}]
                                  </Text>
                                )
                              )}
                            </ScrollView>
                          )}
                        </View>
                      )}
                      <View style={styles.resultButtonRow}>
                        <TouchableOpacity
                          style={styles.resultActionButton}
                          onPress={() => {
                            const json = JSON.stringify(
                              transcriptionResult,
                              null,
                              2
                            );
                            Clipboard.setString(json);
                          }}
                        >
                          <Ionicons
                            name="copy-outline"
                            size={18}
                            color="#2e7d32"
                            style={styles.resultActionIcon}
                          />
                          <Text style={styles.resultActionText}>
                            全部复制为 JSON
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.resultActionButton}
                          onPress={() => {
                            const json = JSON.stringify(
                              transcriptionResult,
                              null,
                              2
                            );
                            Share.share({
                              message: json,
                              title: '导出为 JSON',
                            });
                          }}
                        >
                          <Ionicons
                            name="document-text-outline"
                            size={18}
                            color="#2e7d32"
                            style={styles.resultActionIcon}
                          />
                          <Text style={styles.resultActionText}>
                            导出为 JSON
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </>
                  ) : (
                    <Text style={styles.liveResultPlaceholder}>
                      说话时转写结果将显示在此处。
                    </Text>
                  )}
                </View>
              )}

            {selectedModelType &&
              audioSourceType === 'example' &&
              availableAudioFiles.length === 0 && (
                <View style={styles.warningContainer}>
                  <Text style={styles.warningText}>
                    当前模型无可用音频文件
                  </Text>
                </View>
              )}

            {error && errorSource === 'transcribe' && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorLabel}>错误：</Text>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
