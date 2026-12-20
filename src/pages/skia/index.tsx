import React, { useRef, useMemo, useCallback } from "react";
import {
  View,
  StyleSheet,
  Dimensions,
  Text,
  TouchableOpacity,
  ScrollView,
  Platform,
  Animated,
} from "react-native";
import {
  BottomSheetModal,
  BottomSheetModalProvider,
  BottomSheetView,
  BottomSheetBackdrop,
} from "@gorhom/bottom-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Canvas, CanvasControlProvider } from "./src";
import { useCanvasControl } from "./src/hooks/useCanvasControl";
import { PageHeader } from "../../components/PageHeader";

const { width, height } = Dimensions.get("window");
const CANVAS_SIZE = Math.min(width - 40, (height - 350));

const COLORS = {
  background: '#020617',
  primary: '#3b82f6',
  error: '#ef4444',
  text: {
    primary: '#e5e7eb',
    secondary: '#9ca3af',
  },
  canvas: {
    background: '#ffffff',
  },
  brushColors: [
    '#000000', // 黑色
    '#3b82f6', // 蓝色
    '#ef4444', // 红色
    '#10b981', // 绿色
    '#f59e0b', // 橙色
    '#8b5cf6', // 紫色
    '#ec4899', // 粉色
    '#06b6d4', // 青色
  ],
} as const;

const STROKE_WIDTHS = [3, 5, 8, 12, 16] as const;

// 工具栏组件（在 Bottom Sheet 中）
const ToolbarContent = ({ onClose }: { onClose: () => void }) => {
  const {
    toolColor,
    setToolColor,
    strokeWeight,
    setStrokeWeight,
    toolType,
    setToolType,
    undo,
    clear,
  } = useCanvasControl();

  // 动画值
  const toolButtonScale = useRef(new Animated.Value(1)).current;
  const undoButtonScale = useRef(new Animated.Value(1)).current;
  const clearButtonScale = useRef(new Animated.Value(1)).current;

  return (
    <ScrollView 
      style={styles.toolbar}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.toolbarContent}
    >
      {/* 工具选择 */}
      <View style={styles.toolbarSection}>
        <Text style={styles.toolbarLabel}>工具</Text>
        <View style={styles.toolGroup}>
          <TouchableOpacity
            style={[
              styles.toolButton,
              toolType === "pen" && styles.toolButtonActive,
            ]}
            onPress={() => {
              Animated.sequence([
                Animated.timing(toolButtonScale, {
                  toValue: 0.95,
                  duration: 100,
                  useNativeDriver: true,
                }),
                Animated.timing(toolButtonScale, {
                  toValue: 1,
                  duration: 100,
                  useNativeDriver: true,
                }),
              ]).start();
              setToolType("pen");
              onClose();
            }}
            activeOpacity={0.8}
          >
            <Animated.View style={{ transform: [{ scale: toolButtonScale }] }}>
              <Text style={[
                styles.toolButtonText,
                toolType === "pen" && styles.toolButtonTextActive,
              ]}>
                ✏️ 画笔
              </Text>
            </Animated.View>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.toolButton,
              toolType === "text" && styles.toolButtonActive,
            ]}
            onPress={() => {
              Animated.sequence([
                Animated.timing(toolButtonScale, {
                  toValue: 0.95,
                  duration: 100,
                  useNativeDriver: true,
                }),
                Animated.timing(toolButtonScale, {
                  toValue: 1,
                  duration: 100,
                  useNativeDriver: true,
                }),
              ]).start();
              setToolType("text");
              onClose();
            }}
            activeOpacity={0.8}
          >
            <Animated.View style={{ transform: [{ scale: toolButtonScale }] }}>
              <Text style={[
                styles.toolButtonText,
                toolType === "text" && styles.toolButtonTextActive,
              ]}>
                📝 文本
              </Text>
            </Animated.View>
          </TouchableOpacity>
        </View>
      </View>

      {/* 画笔大小选择 */}
      {toolType === "pen" && (
        <View style={styles.toolbarSection}>
          <Text style={styles.toolbarLabel}>画笔大小</Text>
          <View style={styles.strokeWidthContainer}>
            {STROKE_WIDTHS.map((size) => (
              <TouchableOpacity
                key={size}
                style={[
                  styles.strokeWidthButton,
                  strokeWeight === size && styles.strokeWidthButtonActive,
                ]}
                onPress={() => {
                  setStrokeWeight(size);
                  onClose();
                }}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.strokeWidthIndicator,
                    { width: size, height: size },
                    { backgroundColor: toolColor as string },
                  ]}
                />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* 颜色选择 */}
      <View style={styles.toolbarSection}>
        <Text style={styles.toolbarLabel}>颜色</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.colorContainer}
        >
          {COLORS.brushColors.map((color) => (
            <TouchableOpacity
              key={color}
              style={[
                styles.colorButton,
                { backgroundColor: color },
                toolColor === color && styles.colorButtonActive,
              ]}
              onPress={() => {
                setToolColor(color);
                onClose();
              }}
              activeOpacity={0.8}
            >
              {toolColor === color && (
                <View style={styles.colorCheckmark}>
                  <Text style={styles.checkmarkText}>✓</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* 操作按钮 */}
      <View style={styles.toolbarSection}>
        <View style={styles.actionButtons}>
          <Animated.View style={{ flex: 1, transform: [{ scale: undoButtonScale }] }}>
            <TouchableOpacity
              style={[styles.actionButton, styles.undoButton]}
              onPress={() => {
                Animated.sequence([
                  Animated.timing(undoButtonScale, {
                    toValue: 0.95,
                    duration: 100,
                    useNativeDriver: true,
                  }),
                  Animated.timing(undoButtonScale, {
                    toValue: 1,
                    duration: 100,
                    useNativeDriver: true,
                  }),
                ]).start();
                undo();
                onClose();
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.actionButtonText}>↶ 撤销</Text>
            </TouchableOpacity>
          </Animated.View>
          <Animated.View style={{ flex: 1, transform: [{ scale: clearButtonScale }] }}>
            <TouchableOpacity
              style={[styles.actionButton, styles.clearButton]}
              onPress={() => {
                Animated.sequence([
                  Animated.timing(clearButtonScale, {
                    toValue: 0.95,
                    duration: 100,
                    useNativeDriver: true,
                  }),
                  Animated.timing(clearButtonScale, {
                    toValue: 1,
                    duration: 100,
                    useNativeDriver: true,
                  }),
                ]).start();
                clear();
                onClose();
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.actionButtonText}>✕ 清除</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </View>
    </ScrollView>
  );
};

export function CanvasApp() {
  const canvasRef = useRef(null);
  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const insets = useSafeAreaInsets();

  // Bottom Sheet 配置
  const snapPoints = useMemo(() => ['50%', '75%'], []);

  const handlePresentModalPress = useCallback(() => {
    bottomSheetModalRef.current?.present();
  }, []);

  const handleSheetChanges = useCallback((index: number) => {
    // 可以在这里处理 sheet 状态变化
  }, []);

  const renderBackdrop = useCallback(
    (props: any) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        opacity={0.5}
        pressBehavior="close"
      />
    ),
    []
  );

  return (
    <CanvasControlProvider
      canvasRef={canvasRef}
      initialStrokeWeight={5}
      initialToolColor="red"
    >
      <BottomSheetModalProvider>
        <View style={styles.container}>
          <PageHeader
            title="Skia 画板"
            backgroundColor={COLORS.background}
            textColor={COLORS.text.primary}
            backIconColor={COLORS.text.primary}
          />
          <View style={styles.content}>
            {/* 工具栏按钮 */}
            <TouchableOpacity
              style={styles.toolbarButton}
              onPress={handlePresentModalPress}
              activeOpacity={0.8}
            >
              <View style={styles.toolbarButtonContent}>
                <Text style={styles.toolbarButtonIcon}>⚙️</Text>
                <Text style={styles.toolbarButtonText}>工具栏</Text>
              </View>
            </TouchableOpacity>

            {/* 画布 */}
            <View style={styles.canvasContainer}>
              <Canvas ref={canvasRef} style={styles.canvas} />
            </View>
            {/* Bottom Sheet 工具栏 */}
            <BottomSheetModal
              ref={bottomSheetModalRef}
              index={0}
              snapPoints={snapPoints}
              onChange={handleSheetChanges}
              enablePanDownToClose={true}
              enableDismissOnClose={true}
              backdropComponent={renderBackdrop}
              backgroundStyle={styles.bottomSheetBackground}
              handleIndicatorStyle={styles.bottomSheetHandle}
              keyboardBehavior="interactive"
              keyboardBlurBehavior="restore"
            >
              <BottomSheetView style={styles.bottomSheetContent}>
                <View style={styles.toolbar}>
                  <ToolbarContent 
                    onClose={() => bottomSheetModalRef.current?.dismiss()} 
                  />
                </View>
              </BottomSheetView>
            </BottomSheetModal>
          </View>
        </View>
      </BottomSheetModalProvider>
    </CanvasControlProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    paddingBottom: 20,
  },
  toolbarButton: {
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 16,
    backgroundColor: 'rgba(31, 41, 55, 0.95)',
    borderWidth: 1,
    borderColor: `${COLORS.primary}40`,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  toolbarButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  toolbarButtonIcon: {
    fontSize: 20,
  },
  toolbarButtonText: {
    color: COLORS.text.primary,
    fontSize: 16,
    fontWeight: '700',
  },
  bottomSheetBackground: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  bottomSheetHandle: {
    backgroundColor: COLORS.text.secondary,
    width: 40,
    height: 4,
  },
  bottomSheetContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 20,
  },
  toolbar: {
    flex: 1,
  },
  toolbarContent: {
    paddingBottom: 20,
  },
  toolbarSection: {
    marginBottom: 20,
  },
  toolbarLabel: {
    color: COLORS.text.primary,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 14,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  toolGroup: {
    flexDirection: 'row',
    gap: 12,
  },
  toolButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    minHeight: 48,
  },
  toolButtonActive: {
    borderColor: COLORS.primary,
    backgroundColor: `${COLORS.primary}30`,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  toolButtonText: {
    color: COLORS.text.secondary,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  toolButtonTextActive: {
    color: COLORS.text.primary,
    fontWeight: '700',
  },
  strokeWidthContainer: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  strokeWidthButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2.5,
    borderColor: 'transparent',
    position: 'relative',
  },
  strokeWidthButtonActive: {
    borderColor: COLORS.primary,
    backgroundColor: `${COLORS.primary}28`,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.4,
        shadowRadius: 6,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  strokeWidthIndicator: {
    borderRadius: 50,
  },
  colorContainer: {
    flexDirection: 'row',
    gap: 12,
    paddingRight: 20,
  },
  colorButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 3.5,
    borderColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  colorButtonActive: {
    borderColor: COLORS.primary,
    transform: [{ scale: 1.15 }],
    ...Platform.select({
      ios: {
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.5,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  colorCheckmark: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.3,
        shadowRadius: 2,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  checkmarkText: {
    color: '#000',
    fontSize: 14,
    fontWeight: 'bold',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.25,
        shadowRadius: 6,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  undoButton: {
    backgroundColor: COLORS.primary,
  },
  clearButton: {
    backgroundColor: COLORS.error,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  canvasContainer: {
    flex: 1,
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 8,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: COLORS.canvas.background,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 16,
      },
      android: {
        elevation: 12,
      },
    }),
  },
  canvas: {
    flex: 1,
    width: '100%',
    height: CANVAS_SIZE,
  },
});

export default CanvasApp;
