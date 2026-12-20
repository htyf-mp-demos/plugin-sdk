import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  type AccelerationSupport,
  getQnnSupport,
  getNnapiSupport,
  getXnnpackSupport,
  getCoreMlSupport,
  getAvailableProviders,
} from 'react-native-sherpa-onnx';

const appPkg = (() => {
  try {
    // example/package.json
    // relative path from this file: ../../../package.json
    // use require to avoid TS JSON import settings
    return require('../../../package.json');
  } catch {
    return null;
  }
})();

const appVersion = appPkg?.version ?? '未知';

const sdkVersion = (() => {
  try {
    // try to read workspace root package.json and infer a sherpa/sherpa-onnx related dep
    // relative path from this file to repo root: ../../../../package.json
    const rootPkg = require('../../../../package.json');
    const fields = ['dependencies', 'devDependencies', 'peerDependencies'];
    for (const f of fields) {
      const deps = rootPkg[f] || {};
      for (const k of Object.keys(deps)) {
        const key = k.toLowerCase();
        if (
          key.includes('sherpa') ||
          key.includes('sherpa-onnx') ||
          key.includes('sherpaonnx')
        ) {
          return deps[k];
        }
      }
    }
    return rootPkg.version ?? '未知';
  } catch {
    return '未知';
  }
})();

// Unified format for all backends (QNN, NNAPI, XNNPACK, Core ML)
type SupportState = AccelerationSupport | null;

export default function SettingsScreen() {
  const [qnnChecking, setQnnChecking] = useState(false);
  const [qnnSupport, setQnnSupport] = useState<SupportState>(null);
  const [qnnError, setQnnError] = useState<string | null>(null);

  const [nnapiChecking, setNnapiChecking] = useState(false);
  const [nnapiSupport, setNnapiSupport] = useState<SupportState>(null);
  const [nnapiError, setNnapiError] = useState<string | null>(null);

  const [xnnpackChecking, setXnnpackChecking] = useState(false);
  const [xnnpackSupport, setXnnpackSupport] = useState<SupportState>(null);
  const [xnnpackError, setXnnpackError] = useState<string | null>(null);

  const [coremlChecking, setCoremlChecking] = useState(false);
  const [coremlSupport, setCoremlSupport] = useState<SupportState>(null);
  const [coremlError, setCoremlError] = useState<string | null>(null);

  const [providersLoading, setProvidersLoading] = useState(false);
  const [providers, setProviders] = useState<string[] | null>(null);
  const [providersError, setProvidersError] = useState<string | null>(null);

  const handleCheckQnn = useCallback(async () => {
    setQnnChecking(true);
    setQnnSupport(null);
    setQnnError(null);
    try {
      const result = await getQnnSupport();
      setQnnSupport(result);
    } catch (e: any) {
      setQnnError(e?.message ?? '未知错误');
      setQnnSupport(null);
    } finally {
      setQnnChecking(false);
    }
  }, []);

  const handleCheckNnapi = useCallback(async () => {
    setNnapiChecking(true);
    setNnapiSupport(null);
    setNnapiError(null);
    try {
      const result = await getNnapiSupport();
      setNnapiSupport(result);
    } catch (e: any) {
      setNnapiError(e?.message ?? '未知错误');
      setNnapiSupport(null);
    } finally {
      setNnapiChecking(false);
    }
  }, []);

  const handleCheckXnnpack = useCallback(async () => {
    setXnnpackChecking(true);
    setXnnpackSupport(null);
    setXnnpackError(null);
    try {
      const result = await getXnnpackSupport();
      setXnnpackSupport(result);
    } catch (e: any) {
      setXnnpackError(e?.message ?? '未知错误');
      setXnnpackSupport(null);
    } finally {
      setXnnpackChecking(false);
    }
  }, []);

  const handleCheckCoreMl = useCallback(async () => {
    setCoremlChecking(true);
    setCoremlSupport(null);
    setCoremlError(null);
    try {
      const result = await getCoreMlSupport();
      setCoremlSupport(result);
    } catch (e: any) {
      setCoremlError(e?.message ?? '未知错误');
      setCoremlSupport(null);
    } finally {
      setCoremlChecking(false);
    }
  }, []);

  const handleCheckProviders = useCallback(async () => {
    setProvidersLoading(true);
    setProviders(null);
    setProvidersError(null);
    try {
      const list = await getAvailableProviders();
      setProviders(list);
    } catch (e: any) {
      setProvidersError(e?.message ?? '未知错误');
    } finally {
      setProvidersLoading(false);
    }
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
      >
        <View style={styles.section}>
          <Text style={styles.title}>应用</Text>
          <Text style={styles.bodyText}>版本：{appVersion}</Text>
          <Text style={styles.bodyText}>SDK 版本：{sdkVersion}</Text>
        </View>
        <View style={styles.section}>
          <Text style={styles.title}>QNN（高通 NPU）</Text>
          <Text style={styles.bodyText}>
            检查本构建是否包含 QNN 提供程序以及是否可在本设备上使用（HTP 后端初始化）。
          </Text>
          <TouchableOpacity
            style={[styles.button, qnnChecking && styles.buttonDisabled]}
            onPress={handleCheckQnn}
            disabled={qnnChecking}
          >
            {qnnChecking ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>检查 QNN 支持</Text>
            )}
          </TouchableOpacity>
          {qnnSupport !== null && !qnnChecking && (
            <View style={styles.qnnResultBox}>
              <Text style={[styles.bodyText, styles.qnnResult]}>
                providerCompiled: {qnnSupport.providerCompiled ? '是' : '否'}
              </Text>
              <Text style={[styles.bodyText, styles.qnnResult]}>
                hasAccelerator: {qnnSupport.hasAccelerator ? '是' : '否'}
              </Text>
              <Text style={[styles.bodyText, styles.qnnResult]}>
                canInit: {qnnSupport.canInit ? '是' : '否'}
              </Text>
              <Text style={[styles.bodyText, styles.qnnSummary]}>
                {qnnSupport.canInit
                  ? 'STT 可使用 provider: "qnn"。'
                  : qnnSupport.providerCompiled
                  ? '本机构建包含 QNN 但当前设备不可用（如缺少运行时库或不支持的 SoC）。'
                  : '本构建不包含 QNN 执行提供程序。'}
              </Text>
            </View>
          )}
          {qnnError !== null && !qnnChecking && (
            <Text style={[styles.bodyText, styles.errorText]}>{qnnError}</Text>
          )}
        </View>
        <View style={styles.section}>
          <Text style={styles.title}>NNAPI（Android）</Text>
          <Text style={styles.bodyText}>
            检查构建是否包含 NNAPI 提供程序、设备是否有加速器，以及（使用模型时）会话是否可使用 NNAPI。
          </Text>
          <TouchableOpacity
            style={[styles.button, nnapiChecking && styles.buttonDisabled]}
            onPress={handleCheckNnapi}
            disabled={nnapiChecking}
          >
            {nnapiChecking ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>检查 NNAPI 支持</Text>
            )}
          </TouchableOpacity>
          {nnapiSupport !== null && !nnapiChecking && (
            <View style={styles.qnnResultBox}>
              <Text style={[styles.bodyText, styles.qnnResult]}>
                providerCompiled: {nnapiSupport.providerCompiled ? '是' : '否'}
              </Text>
              <Text style={[styles.bodyText, styles.qnnResult]}>
                hasAccelerator: {nnapiSupport.hasAccelerator ? '是' : '否'}
              </Text>
              <Text style={[styles.bodyText, styles.qnnResult]}>
                canInit: {nnapiSupport.canInit ? '是' : '否'}
              </Text>
              <Text style={[styles.bodyText, styles.qnnSummary]}>
                {nnapiSupport.canInit
                  ? 'STT 可使用 provider: "nnapi"。'
                  : nnapiSupport.providerCompiled && nnapiSupport.hasAccelerator
                  ? 'canInit 表示是否可使用内嵌测试模型或提供的模型初始化 NNAPI 会话。'
                  : !nnapiSupport.providerCompiled
                  ? '本构建不包含 NNAPI 执行提供程序。'
                  : '本设备无 NNAPI 加速器（或非 Android）。'}
              </Text>
            </View>
          )}
          {nnapiError !== null && !nnapiChecking && (
            <Text style={[styles.bodyText, styles.errorText]}>
              {nnapiError}
            </Text>
          )}
        </View>
        <View style={styles.section}>
          <Text style={styles.title}>XNNPACK</Text>
          <Text style={styles.bodyText}>
            检查构建是否包含 XNNPACK 提供程序，以及（使用模型时）会话是否可使用 XNNPACK（CPU 优化）。
          </Text>
          <TouchableOpacity
            style={[styles.button, xnnpackChecking && styles.buttonDisabled]}
            onPress={handleCheckXnnpack}
            disabled={xnnpackChecking}
          >
            {xnnpackChecking ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>检查 XNNPACK 支持</Text>
            )}
          </TouchableOpacity>
          {xnnpackSupport !== null && !xnnpackChecking && (
            <View style={styles.qnnResultBox}>
              <Text style={[styles.bodyText, styles.qnnResult]}>
                providerCompiled:{' '}
                {xnnpackSupport.providerCompiled ? '是' : '否'}
              </Text>
              <Text style={[styles.bodyText, styles.qnnResult]}>
                hasAccelerator: {xnnpackSupport.hasAccelerator ? '是' : '否'}
              </Text>
              <Text style={[styles.bodyText, styles.qnnResult]}>
                canInit: {xnnpackSupport.canInit ? '是' : '否'}
              </Text>
              <Text style={[styles.bodyText, styles.qnnSummary]}>
                {xnnpackSupport.canInit
                  ? 'STT 可使用 provider: "xnnpack"。'
                  : xnnpackSupport.providerCompiled
                  ? '若 XNNPACK 无法使用提供的模型（或未提供时使用内嵌测试模型）初始化会话，则 canInit 为 false。'
                  : '本构建不包含 XNNPACK 执行提供程序。'}
              </Text>
            </View>
          )}
          {xnnpackError !== null && !xnnpackChecking && (
            <Text style={[styles.bodyText, styles.errorText]}>
              {xnnpackError}
            </Text>
          )}
        </View>
        <View style={styles.section}>
          <Text style={styles.title}>Core ML（iOS）</Text>
          <Text style={styles.bodyText}>
            providerCompiled = true 表示支持 Core ML（iOS 11+），hasAccelerator = 苹果神经引擎。canInit 需要 ORT 会话（本模块为桩实现）。
          </Text>
          <TouchableOpacity
            style={[styles.button, coremlChecking && styles.buttonDisabled]}
            onPress={handleCheckCoreMl}
            disabled={coremlChecking}
          >
            {coremlChecking ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>检查 Core ML 支持</Text>
            )}
          </TouchableOpacity>
          {coremlSupport !== null && !coremlChecking && (
            <View style={styles.qnnResultBox}>
              <Text style={[styles.bodyText, styles.qnnResult]}>
                providerCompiled:{' '}
                {coremlSupport.providerCompiled ? '是' : '否'}
              </Text>
              <Text style={[styles.bodyText, styles.qnnResult]}>
                hasAccelerator: {coremlSupport.hasAccelerator ? '是' : '否'}
              </Text>
              <Text style={[styles.bodyText, styles.qnnResult]}>
                canInit: {coremlSupport.canInit ? '是' : '否'}
              </Text>
              <Text style={[styles.bodyText, styles.qnnSummary]}>
                {coremlSupport.hasAccelerator
                  ? '苹果神经引擎可用（Core ML 可使用 ANE）。'
                  : '本设备/模拟器无 ANE，Core ML 仍可在 CPU/GPU 上使用。'}
              </Text>
            </View>
          )}
          {coremlError !== null && !coremlChecking && (
            <Text style={[styles.bodyText, styles.errorText]}>
              {coremlError}
            </Text>
          )}
        </View>
        <View style={styles.section}>
          <Text style={styles.title}>执行提供程序</Text>
          <Text style={styles.bodyText}>
            查询可用的 ONNX Runtime 执行提供程序（CPU、NNAPI、QNN、XNNPACK 等）。
          </Text>
          <TouchableOpacity
            style={[styles.button, providersLoading && styles.buttonDisabled]}
            onPress={handleCheckProviders}
            disabled={providersLoading}
          >
            {providersLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>获取可用提供程序</Text>
            )}
          </TouchableOpacity>
          {providers !== null && !providersLoading && (
            <View style={styles.providerList}>
              {providers.map((p) => (
                <Text key={p} style={styles.providerItem}>
                  • {p}
                </Text>
              ))}
            </View>
          )}
          {providersError !== null && !providersLoading && (
            <Text style={[styles.bodyText, styles.errorText]}>
              {providersError}
            </Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
    paddingHorizontal: 16,
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    paddingTop: 12,
    paddingBottom: 32,
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111111',
    marginBottom: 8,
  },
  bodyText: {
    fontSize: 14,
    color: '#444444',
    marginBottom: 6,
  },
  qnnResultBox: {
    marginTop: 12,
  },
  qnnResult: {
    fontWeight: '600',
    marginBottom: 4,
  },
  qnnSummary: {
    marginTop: 8,
    fontStyle: 'italic',
    color: '#555555',
  },
  providerList: {
    marginTop: 12,
  },
  providerItem: {
    fontSize: 14,
    color: '#222222',
    fontWeight: '500',
    paddingVertical: 2,
  },
  errorText: {
    color: '#C62828',
    marginTop: 8,
  },
  button: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  linkButton: {
    marginTop: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  linkText: {
    color: '#007AFF',
    fontWeight: '600',
  },
});
