import { View, Text, TouchableOpacity, ScrollView, Platform, SafeAreaView } from 'react-native';
import { PERMISSIONS } from 'react-native-permissions';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import tw from 'twrnc';
import jssdk from "@htyf-mp/js-sdk";
import { useMemo } from 'react';
import { useNavigation } from '@react-navigation/native';

const SDKPage = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const headerStyle = useMemo(() => {
    const menuButton = jssdk.getMenuButtonBoundingClientRect();
    return {
      paddingTop: menuButton.top,
      paddingRight: menuButton.right + menuButton.width,
      height: menuButton.height || 80,
    }
  }, [insets]);

  const FeatureCard = ({
    title,
    description,
    onPress,
  }: {
    title: string;
    description: string;
    onPress: () => void;
  }) => {
    return (
      <View style={tw`rounded-xl bg-white mb-[12px] shadow-sm`}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onPress}
          style={tw`px-[16px] py-[12px] flex-row items-start justify-between`}
        >
          <View style={tw`flex-1`}>
            <Text style={tw`text-[16px] font-semibold text-slate-900`}>{title}</Text>
            <Text style={tw`mt-[4px] text-[12px] text-slate-500`}>{description}</Text>
          </View>
          <Text style={tw`ml-[8px] text-slate-400 text-[18px]`}>›</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const SectionTitle = ({ children }: { children: string }) => (
    <Text style={tw`mt-[20px] mb-[8px] text-[12px] font-semibold text-slate-500`}>
      {children}
    </Text>
  );

  /** 仅展示信息的卡片（只读属性） */
  const InfoCard = ({
    title,
    description,
    onPress,
  }: {
    title: string;
    description: string;
    onPress: () => void;
  }) => (
    <View style={tw`rounded-xl bg-white mb-[12px] shadow-sm`}>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onPress}
        style={tw`px-[16px] py-[12px] flex-row items-start justify-between`}
      >
        <View style={tw`flex-1`}>
          <Text style={tw`text-[16px] font-semibold text-slate-900`}>{title}</Text>
          <Text style={tw`mt-[4px] text-[12px] text-slate-500`}>{description}</Text>
        </View>
        <Text style={tw`ml-[8px] text-slate-400 text-[18px]`}>›</Text>
      </TouchableOpacity>
    </View>
  );

  const AdBannerComponent = jssdk.AdBanner;

  return (
    <View style={[tw`flex-1 bg-slate-50`]}>
      <View
        style={[
          tw`px-[24px] pb-[16px] bg-white`,
          {
            paddingTop: headerStyle.paddingTop || insets.top + 12,
            shadowColor: '#000',
            shadowOpacity: 0.05,
            shadowRadius: 12,
            elevation: 2,
          },
        ]}
      >
        <Text style={tw`text-xl font-bold text-slate-900`}>SDK 能力演示</Text>
        <Text style={tw`mt-[6px] text-xs text-slate-500`}>
          点击下面的卡片，快速体验各项能力
        </Text>
      </View>
      <SafeAreaView style={tw`flex-grow h-[0]`}>
        <ScrollView style={tw`pt-[20px]`}>
          <View style={tw`px-[24px] pb-[24px]`}>
            <SectionTitle>基础属性</SectionTitle>

            <InfoCard
              title="当前应用 ID (appid)"
              description="只读，点击查看当前小程序的 appid"
              onPress={() => {
                console.log('jssdk.appid', jssdk.appid);
                console.warn('jssdk.appid', jssdk.appid);
                console.error('jssdk.appid', jssdk.appid);
                console.info('jssdk.appid', jssdk.appid);
                console.debug('jssdk.appid', jssdk.appid);
                console.table('jssdk.appid', jssdk.appid);
                jssdk.showModal({
                  title: '当前应用 ID',
                  description: jssdk.appid || '(空)',
                  cancelText: null,
                  confirmText: '确定',
                });
              }}
            />

            <InfoCard
              title="VIP 状态 (vip)"
              description="只读，点击查看当前用户是否为 VIP"
              onPress={() => {
                jssdk.showModal({
                  title: 'VIP 状态',
                  description: jssdk.vip ? '是 VIP 用户' : '非 VIP 用户',
                  cancelText: null,
                  confirmText: '确定',
                });
              }}
            />

            <InfoCard
              title="Safe Area Insets"
              description={`top: ${insets.top} right: ${insets.right} bottom: ${insets.bottom} left: ${insets.left}`}
              onPress={() => {
                jssdk.showModal({
                  title: 'Safe Area Insets',
                  description: JSON.stringify(
                    { top: insets.top, right: insets.right, bottom: insets.bottom, left: insets.left },
                    null,
                    2
                  ),
                  cancelText: null,
                  confirmText: '确定',
                });
              }}
            />

            <SectionTitle>AI 能力</SectionTitle>

            <FeatureCard
              title="AI Demo"
              description="askAI / startAI / cancelAI / closeAISession / getAIStatus"
              onPress={() => {
                navigation.navigate('ai' as never);
              }}
            />

            <SectionTitle>应用与启动</SectionTitle>

            <FeatureCard
              title="打开应用"
              description="测试打开其他应用的功能"
              onPress={async () => {
                  const config = await jssdk.getAppConfig(`https://hongtangyun-1252095557.cos.ap-chengdu.myqcloud.com/assets/testMiniApps/appstore/plugin/ai/latest-2.1.5/app.json`);
                  const result = await jssdk.openApp(config as any);
                  jssdk.showToast({
                    type: result ? 'success' : 'error',
                    title: '打开应用',
                    description: result ? '打开成功' : '打开失败',
                  });
                }}
            />

            <FeatureCard
              title="获取启动参数"
              description="获取小程序启动时的参数信息"
              onPress={() => {
                  const data = jssdk.getLaunchOptionsSync();
                  jssdk.showModal({
                    title: '启动参数',
                    description: JSON.stringify(data, null, 2),
                    cancelText: null,
                    confirmText: '确定',
                  });
                }}
            />

            <FeatureCard
              title="关闭应用"
              description="关闭当前小程序"
              onPress={async () => {
                  const result = await jssdk.closeApp();
                  jssdk.showToast({
                    type: result ? 'success' : 'error',
                    title: '关闭应用',
                    description: result ? '关闭成功' : '关闭失败',
                  });
                }}
            />

            <FeatureCard
              title="重启应用"
              description="重启当前小程序"
              onPress={async () => {
                  const result = await jssdk.restartApp();
                  jssdk.showToast({
                    type: result ? 'success' : 'error',
                    title: '重启应用',
                    description: result ? '重启成功' : '重启失败',
                  });
                }}
            />

            <SectionTitle>浏览与扫码</SectionTitle>

            <FeatureCard
              title="打开浏览器"
              description="在系统浏览器中打开网页"
              onPress={() => {
                  jssdk.openBrowser('https://www.bing.com');
                }}
            />

            <FeatureCard
              title="扫描二维码"
              description="打开二维码扫描功能"
              onPress={() => {
                  jssdk.openQR(); 
                }}
            />

            <SectionTitle>媒体能力</SectionTitle>

            <FeatureCard
              title="打开视频播放器"
              description="播放视频文件"
              onPress={() => {
                  jssdk.openVideoPlayer({
                    url: 'https://dagouzhi.oss-cn-qingdao.aliyuncs.com/assets/video/test_video.m3u8'
                  });
                }}
            />

            <FeatureCard
              title="打开音频播放器"
              description="播放音频文件"
              onPress={() => {
                  jssdk.openAudioPlayer({
                    type: 'open',
                    items: [
                      {
                        url: 'https://dagouzhi.oss-cn-qingdao.aliyuncs.com/assets/M500002iWhyJ0CBcJX.mp3',
                      }
                    ]
                  }); 
                }}
            />

            <FeatureCard
              title="打开图片查看器"
              description="查看图片文件"
              onPress={() => {
                  jssdk.openImages({
                    images: [
                      {
                        uri: 'https://www.runoob.com/try/demo_source/smiley-2.gif',
                      }
                    ],
                    imageIndex: 0
                  }); 
                }}
            />

            <SectionTitle>相册与文档</SectionTitle>

            <FeatureCard
              title="从相册选择图片/视频"
              description="launchImageLibrary：选择相册中的图片或视频"
              onPress={async () => {
                  const result = await jssdk.launchImageLibrary({ mediaType: 'mixed' });
                  jssdk.showModal({
                    title: '相册选择结果',
                    description: JSON.stringify(result, null, 2),
                    cancelText: null,
                    confirmText: '确定',
                  });
                }}
            />

            <FeatureCard
              title="获取相册照片"
              description="getPhotos：获取相册照片列表"
              onPress={async () => {
                  try {
                    const result = await jssdk.getPhotos({ first: 10 });
                    jssdk.showModal({
                      title: '相册照片',
                      description: JSON.stringify(result, null, 2),
                      cancelText: null,
                      confirmText: '确定',
                    });
                  } catch (e) {
                    jssdk.showToast({ type: 'error', title: '获取失败', description: String(e) });
                  }
                }}
            />

            <FeatureCard
              title="选择文档"
              description="pickDocument：从系统选择文档文件"
              onPress={async () => {
                  const items = await jssdk.pickDocument({ allowMultiSelection: false });
                  jssdk.showModal({
                    title: '选择文档',
                    description: items.length ? JSON.stringify(items, null, 2) : '未选择或取消',
                    cancelText: null,
                    confirmText: '确定',
                  });
                }}
            />

            <SectionTitle>权限与设备</SectionTitle>

            <FeatureCard
              title="请求权限"
              description="请求系统权限"
              onPress={() => {
                  jssdk.openPermissions({
                    title: '相机权限',
                    content: '需要相机权限来拍照',
                    PERMISSIONS: [Platform.OS === 'ios' ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA]
                  }); 
                }}
            />

            <FeatureCard
              title="网页爬虫"
              description="执行网页爬虫操作"
              onPress={async () => {
                  const data = await jssdk.puppeteer({
                    debug: true,
                    url: 'https://mp.dagouzhi.com',
                    jscode: `function(callback){callback(null, document.querySelector('h1').innerText)}`,
                  }); 
                  jssdk.showToast({
                    type: 'success',
                    title: '爬虫结果',
                    description: JSON.stringify(data),
                  })
                }}
            />

            <FeatureCard
              title="获取菜单按钮位置"
              description="获取胶囊按钮的布局信息"
              onPress={() => {
                  const data = jssdk.getMenuButtonBoundingClientRect(); 
                  jssdk.showToast({
                    type: 'success',
                    title: '菜单按钮位置',
                    description: JSON.stringify(data),
                  })
                }}
            />

            <SectionTitle>屏幕方向</SectionTitle>

            <FeatureCard
              title="锁定竖屏 / 解除锁定"
              description="lockToPortrait、unlockAllOrientations"
              onPress={async () => {
                  const locked = jssdk.isLocked();
                  if (locked) {
                    await jssdk.unlockAllOrientations();
                    jssdk.showToast({ type: 'success', title: '已解除方向锁定' });
                  } else {
                    await jssdk.lockToPortrait();
                    jssdk.showToast({ type: 'success', title: '已锁定竖屏' });
                  }
                }}
            />

            <FeatureCard
              title="获取当前方向"
              description="getOrientation：当前 UI 方向"
              onPress={async () => {
                  const orientation = await jssdk.getOrientation();
                  jssdk.showModal({
                    title: '当前方向',
                    description: orientation || '(未知)',
                    cancelText: null,
                    confirmText: '确定',
                  });
                }}
            />

            <SectionTitle>反馈与提示</SectionTitle>

            <FeatureCard
              title="显示 Toast"
              description="显示提示消息（loading / success / error / info / warning）"
              onPress={async () => {
                  const close = await jssdk.showToast({
                    type: 'loading',
                    title: '加载中',
                    description: '请稍候...',
                    duration: 0,
                  }); 
                  setTimeout(() => {
                    close();
                  }, 3000);
                }}
            />

            <FeatureCard
              title="显示 Modal"
              description="显示模态框，支持确认/取消与回调"
              onPress={() => {
                jssdk.showModal({
                  title: '确认操作',
                  description: '这是一个带确认和取消按钮的模态框。点击确认或取消会触发对应回调。',
                  confirmText: '确认',
                  cancelText: '取消',
                  onConfirm: () => {
                    jssdk.showToast({ type: 'success', title: '已确认' });
                  },
                  onCancel: () => {
                    jssdk.showToast({ type: 'info', title: '已取消' });
                  },
                });
              }}
            />

            <SectionTitle>相机与相册</SectionTitle>

            <FeatureCard
              title="打开相机"
              description="使用相机拍照"
              onPress={async () => {
                  const close = await jssdk.openCamera({}); 
                }}
            />

            <FeatureCard
              title="保存图片到相册"
              description="将网络图片保存到相册"
              onPress={async () => {
                  jssdk.saveImageToAlbum('https://pic.3gbizhi.com/uploads/20250507/c6180b8ada747800dbd7b05835f28ee1.webp');
                }}
            />

            <SectionTitle>文件下载</SectionTitle>

            <FeatureCard
              title="下载并保存文件"
              description="下载网络文件到本地"
              onPress={async () => {
                  const result = await jssdk.downloadAndSaveFile({
                    fromUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
                    onProgress: (data) => {
                      console.log('Download progress:', data);
                    },
                    filename: 'test-file.pdf'
                  });
                  jssdk.showToast({
                    type: 'success',
                    title: '下载文件',
                    description: `下载成功: ${result.filePath}`,
                  });
                }}
            />

            <FeatureCard
              title="保存视频到相册"
              description="将网络视频保存到相册"
              onPress={async () => {
                  const result = await jssdk.saveVideoToAlbum('https://www.w3schools.com/html/mov_bbb.mp4');
                  jssdk.showToast({
                    type: result ? 'success' : 'error',
                    title: '保存视频',
                    description: result ? '保存成功' : '保存失败',
                  });
                }}
            />

            <SectionTitle>配置与存储</SectionTitle>

            <FeatureCard
              title="获取应用配置"
              description="获取小程序的配置信息"
              onPress={async () => {
                  const result = await jssdk.getAppConfig('https://hongtangyun-1252095557.cos.accelerate.myqcloud.com/assets/testMiniApps/appstore/plugin/sdk/latest/app.json');
                  jssdk.showModal({
                    title: '应用配置',
                    description: JSON.stringify(result, null, 2),
                    cancelText: null,
                    confirmText: '确定',
                  });
                }}
            />

            <FeatureCard
              title="本地存储"
              description="获取本地存储实例"
              onPress={async () => {
                  const storage = jssdk.getStorage();
                  await storage.setItem('test_key', 'test_value');
                  const value = await storage.getItem('test_key');
                  jssdk.showToast({
                    type: 'success',
                    title: '本地存储',
                    description: `存储成功: ${value}`,
                  });
                }}
            />

            <SectionTitle>剪贴板</SectionTitle>

            <FeatureCard
              title="写入剪贴板"
              description="setClipboardString：写入文本到剪贴板"
              onPress={async () => {
                  await jssdk.setClipboardString('SDK Demo 写入的文本');
                  jssdk.showToast({ type: 'success', title: '已写入剪贴板' });
                }}
            />

            <FeatureCard
              title="读取剪贴板"
              description="getClipboardString：读取剪贴板内容"
              onPress={async () => {
                  const text = await jssdk.getClipboardString();
                  jssdk.showModal({
                    title: '剪贴板内容',
                    description: text || '(空)',
                    cancelText: null,
                    confirmText: '确定',
                  });
                }}
            />

            <SectionTitle>网络</SectionTitle>

            <FeatureCard
              title="获取网络状态"
              description="getNetworkState：当前网络类型与连接状态"
              onPress={async () => {
                  const state = await jssdk.getNetworkState();
                  jssdk.showModal({
                    title: '网络状态',
                    description: JSON.stringify(state, null, 2),
                    cancelText: null,
                    confirmText: '确定',
                  });
                }}
            />

            <SectionTitle>文件系统</SectionTitle>

            <FeatureCard
              title="文档目录 / 缓存目录"
              description="getDocumentDir、getCachesDir"
              onPress={() => {
                  const docDir = jssdk.getDocumentDir();
                  const cacheDir = jssdk.getCachesDir();
                  jssdk.showModal({
                    title: '目录路径',
                    description: `文档: ${docDir}\n\n缓存: ${cacheDir}`,
                    cancelText: null,
                    confirmText: '确定',
                  });
                }}
            />

            <FeatureCard
              title="文件读写与存在检查"
              description="fsWriteFile、fsReadFile、fsExists"
              onPress={async () => {
                  const dir = jssdk.getDocumentDir();
                  const testPath = `${dir}/sdk_demo_test.txt`;
                  await jssdk.fsWriteFile(testPath, 'hello from sdk demo', 'utf8');
                  const exists = await jssdk.fsExists(testPath);
                  const content = exists ? await jssdk.fsReadFile(testPath, 'utf8') : '';
                  await jssdk.fsUnlink(testPath);
                  jssdk.showModal({
                    title: '文件读写',
                    description: `写入后存在: ${exists}\n内容: ${content}`,
                    cancelText: null,
                    confirmText: '确定',
                  });
                }}
            />

            <SectionTitle>触觉与本地化</SectionTitle>

            <FeatureCard
              title="触觉反馈"
              description="triggerHaptic：轻、中、重等触觉类型"
              onPress={() => {
                  jssdk.triggerHaptic('impactMedium');
                  jssdk.showToast({ type: 'success', title: '已触发触觉反馈' });
                }}
            />

            <FeatureCard
              title="语言与地区"
              description="getLocales、getCountry、getTimeZone、getCurrencies"
              onPress={() => {
                  const locales = jssdk.getLocales();
                  const country = jssdk.getCountry();
                  const tz = jssdk.getTimeZone();
                  const currencies = jssdk.getCurrencies();
                  jssdk.showModal({
                    title: '本地化',
                    description: JSON.stringify({ locales: locales?.slice(0, 3), country, timeZone: tz, currencies: currencies?.slice(0, 5) }, null, 2),
                    cancelText: null,
                    confirmText: '确定',
                  });
                }}
            />

            <SectionTitle>音量与编码</SectionTitle>

            <FeatureCard
              title="获取/设置音量"
              description="getVolume、setVolume"
              onPress={async () => {
                  const vol = await jssdk.getVolume();
                  jssdk.showModal({
                    title: '当前音量',
                    description: `音量: ${vol}`,
                    cancelText: null,
                    confirmText: '确定',
                  });
                }}
            />

            <FeatureCard
              title="Base64 编码 / 解码"
              description="encodeBase64、decodeBase64"
              onPress={() => {
                  const encoded = jssdk.encodeBase64('hello');
                  const decoded = jssdk.decodeBase64(encoded);
                  jssdk.showModal({
                    title: 'Base64',
                    description: `原文: hello\n编码: ${encoded}\n解码: ${decoded}`,
                    cancelText: null,
                    confirmText: '确定',
                  });
                }}
            />

            <FeatureCard
              title="随机字节"
              description="getRandomBytes：生成指定长度随机字节"
              onPress={() => {
                  const bytes = jssdk.getRandomBytes(8);
                  const hex = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
                  jssdk.showModal({
                    title: '随机字节 (8 bytes)',
                    description: hex,
                    cancelText: null,
                    confirmText: '确定',
                  });
                }}
            />

            <SectionTitle>压缩与解压</SectionTitle>

            <FeatureCard
              title="解压 ZIP"
              description="unzip：解压到指定目录"
              onPress={async () => {
                  const dir = jssdk.getCachesDir();
                  jssdk.showToast({ type: 'info', title: '请使用已下载的 zip 路径调用 unzip(sourcePath, destPath)' });
                }}
            />

            <SectionTitle>蓝牙 BLE</SectionTitle>

            <FeatureCard
              title="BLE 状态与已连接设备"
              description="bleCheckState、bleGetConnectedPeripherals"
              onPress={async () => {
                  const state = await jssdk.bleCheckState();
                  const connected = await jssdk.bleGetConnectedPeripherals();
                  jssdk.showModal({
                    title: 'BLE',
                    description: JSON.stringify({ state, connectedCount: connected?.length ?? 0 }, null, 2),
                    cancelText: null,
                    confirmText: '确定',
                  });
                }}
            />

            <SectionTitle>广告与组件</SectionTitle>

            <FeatureCard
              title="展示激励广告（Rewarded）"
              description="调用 jssdk.showRewardedAd，带成功 / 失败回调"
              onPress={async () => {
                await jssdk.showRewardedAd(
                  (reward) => {
                    jssdk.showToast({
                      type: 'success',
                      title: '激励成功',
                      description: JSON.stringify(reward),
                    });
                  },
                  (err) => {
                    jssdk.showToast({
                      type: 'error',
                      title: '激励广告失败',
                      description: String(err),
                    });
                  },
                );
              }}
            />

            <FeatureCard
              title="展示插屏广告（Interstitial）"
              description="调用 jssdk.showInterstitialAd，监听打开 / 关闭"
              onPress={async () => {
                await jssdk.showInterstitialAd({
                  onOpen: () => {
                    jssdk.showToast({
                      type: 'info',
                      title: '插屏广告已打开',
                    });
                  },
                  onClose: () => {
                    jssdk.showToast({
                      type: 'success',
                      title: '插屏广告已关闭',
                    });
                  },
                });
              }}
            />

            <View style={tw`rounded-xl bg-white mb-[12px] shadow-sm overflow-hidden`}>
              <View style={tw`px-[16px] py-[12px] border-b border-slate-100`}>
                <Text style={tw`text-[16px] font-semibold text-slate-900`}>广告横幅 (AdBanner)</Text>
                <Text style={tw`mt-[4px] text-[12px] text-slate-500`}>
                  由 jssdk.AdBanner 提供的横幅组件，若宿主注入则下方会显示广告位
                </Text>
              </View>
              <View style={tw`min-h-[60px] items-center justify-center bg-slate-50`}>
                <AdBannerComponent force={true} />
              </View>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

export default SDKPage;
