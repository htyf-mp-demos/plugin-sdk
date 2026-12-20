import React, { useRef } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Animated,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import jssdk from "@htyf-mp/js-sdk";
import { useMemo } from 'react';

interface PageHeaderProps {
  title?: string;
  showBackButton?: boolean;
  onBackPress?: () => void;
  backgroundColor?: string;
  textColor?: string;
  backIconColor?: string;
  showBorder?: boolean;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  showBackButton = true,
  onBackPress,
  backgroundColor = '#fff',
  textColor = '#1e293b',
  backIconColor = '#1e293b',
  showBorder = true,
}) => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const headerStyle = useMemo(() => {
    const menuButton = jssdk.getMenuButtonBoundingClientRect();
    return {
      paddingTop: menuButton.top || insets.top + 12,
      paddingRight: menuButton.right + menuButton.width,
      height: menuButton.height || 80,
    };
  }, [insets]);

  const handleBackPress = () => {
    if (onBackPress) {
      onBackPress();
    } else {
      navigation.goBack();
    }
  };

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.88,
      useNativeDriver: true,
      tension: 400,
      friction: 8,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 400,
      friction: 8,
    }).start();
  };

  // 判断是否为深色背景
  const isDarkBackground = backgroundColor === '#020617' || 
    backgroundColor.toLowerCase().includes('#020') ||
    backgroundColor.toLowerCase().includes('#000');

  // 根据背景色调整边框和阴影颜色
  const borderColor = isDarkBackground ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)';
  const shadowColor = isDarkBackground ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.08)';

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: headerStyle.paddingTop,
          paddingRight: headerStyle.paddingRight,
          minHeight: headerStyle.height,
          backgroundColor,
          borderBottomWidth: showBorder ? StyleSheet.hairlineWidth : 0,
          borderBottomColor: borderColor,
        },
        Platform.select({
          ios: {
            shadowColor: shadowColor,
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: isDarkBackground ? 0.3 : 0.08,
            shadowRadius: isDarkBackground ? 8 : 4,
          },
          android: {
            elevation: isDarkBackground ? 4 : 2,
          },
        }),
      ]}
    >
      {showBackButton && (
        <TouchableOpacity
          style={styles.backButtonWrapper}
          onPress={handleBackPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={1}
          accessibilityLabel="返回"
          accessibilityRole="button"
          accessibilityHint="返回到上一页"
        >
          <Animated.View
            style={[
              styles.backButton,
              {
                transform: [{ scale: scaleAnim }],
                backgroundColor: isDarkBackground 
                  ? 'rgba(255, 255, 255, 0.1)' 
                  : 'rgba(0, 0, 0, 0.04)',
              },
            ]}
          >
            <Text style={[styles.backIcon, { color: backIconColor }]}>
              ←
            </Text>
          </Animated.View>
        </TouchableOpacity>
      )}
      {title && (
        <View style={styles.titleContainer}>
          <Text 
            style={[styles.title, { color: textColor }]} 
            numberOfLines={1}
            accessibilityRole="header"
          >
            {title}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingBottom: 12,
    paddingTop: 8,
  },
  backButtonWrapper: {
    marginRight: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
    overflow: 'hidden',
  },
  backIcon: {
    fontSize: 20,
    fontWeight: '600',
    marginLeft: -2, // 微调位置使其看起来更居中
  },
  titleContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingRight: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: -0.3,
    lineHeight: 24,
  },
});
