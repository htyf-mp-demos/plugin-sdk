import { ModelCategory } from '../types/modelCategory';

/**
 * Curated list of recommended models for each category.
 * These are suitable for beginners - good balance of quality, size, and speed.
 */
export const RECOMMENDED_MODEL_IDS: Record<string, string[]> = {
  [ModelCategory.Tts]: [
    'vits-piper-en_GB-jenny-medium', // Female voice, English GB
    'vits-piper-en_US-lessac-low', // Male voice, English US, smaller
  ],
  [ModelCategory.Stt]: [
    'sherpa-onnx-en-zipformer-small', // Fast, reasonably accurate
    'sherpa-onnx-en-conformer-tiny-2024-08-19', // Ultra-small, fast
  ],
  [ModelCategory.Vad]: [
    'silero-vad', // Lightweight VAD
  ],
  [ModelCategory.Diarization]: [
    'sherpa-onnx-speaker-diarization-en', // Default diarization
  ],
  [ModelCategory.Enhancement]: [
    'sherpa-onnx-speech-enhancement-1d-cn', // Default enhancement
  ],
  [ModelCategory.Separation]: [
    'sherpa-onnx-source-separation-model', // Default separation
  ],
};

/**
 * Model size tier information with icon names for display.
 */
export interface SizeHintInfo {
  tier: string;
  description: string;
  iconName: string;
  iconColor: string;
}

export const MODEL_SIZE_HINTS: Record<string, SizeHintInfo> = {
  low: {
    tier: '低',
    description: '体积小、速度快、质量较低',
    iconName: 'speedometer',
    iconColor: '#2E7D32',
  },
  tiny: {
    tier: '微型',
    description: '非常小（约 10–50MB），速度快，适合基础使用',
    iconName: 'flash',
    iconColor: '#388E3C',
  },
  small: {
    tier: '小',
    description: '紧凑（约 50–150MB），速度与质量均衡',
    iconColor: '#F9A825',
    iconName: 'checkmark-circle',
  },
  medium: {
    tier: '中',
    description: '中等（约 150–300MB），质量与速度平衡',
    iconName: 'options',
    iconColor: '#FB8C00',
  },
  high: {
    tier: '高',
    description: '高质量，体积较大、速度较慢',
    iconName: 'diamond',
    iconColor: '#D32F2F',
  },
  large: {
    tier: '大',
    description: '大体积（>300MB），速度较慢，质量与准确度最佳',
    iconName: 'star',
    iconColor: '#C62828',
  },
  unknown: {
    tier: '未知',
    description: '体积未知，下载前请查看详情',
    iconName: 'help-circle',
    iconColor: '#999999',
  },
};

/**
 * Get size tier hint for a model ID or bytes.
 * Returns icon name, color, and description for display.
 */
export function getSizeHint(id: string, bytes?: number): SizeHintInfo {
  const idLower = id.toLowerCase();
  const unknownFallback: SizeHintInfo = MODEL_SIZE_HINTS.unknown ?? {
    tier: '未知',
    description: '体积未知',
    iconName: 'help-circle',
    iconColor: '#999999',
  };

  // Try to infer from ID
  if (idLower.includes('low')) return MODEL_SIZE_HINTS.low ?? unknownFallback;
  if (idLower.includes('tiny')) return MODEL_SIZE_HINTS.tiny ?? unknownFallback;
  if (idLower.includes('small') || idLower.includes('small-2024'))
    return MODEL_SIZE_HINTS.small ?? unknownFallback;
  if (idLower.includes('medium'))
    return MODEL_SIZE_HINTS.medium ?? unknownFallback;
  if (idLower.includes('high')) return MODEL_SIZE_HINTS.high ?? unknownFallback;
  if (idLower.includes('large'))
    return MODEL_SIZE_HINTS.large ?? unknownFallback;

  // Try to infer from bytes
  if (bytes != null) {
    const mb = bytes / (1024 * 1024);
    if (mb < 50) return MODEL_SIZE_HINTS.tiny ?? unknownFallback;
    if (mb < 150) return MODEL_SIZE_HINTS.small ?? unknownFallback;
    if (mb < 300) return MODEL_SIZE_HINTS.medium ?? unknownFallback;
    return MODEL_SIZE_HINTS.large ?? unknownFallback;
  }

  return unknownFallback;
}

/**
 * Quality hint information with icon names for display.
 */
export interface QualityHintInfo {
  text: string;
  iconName: string;
  iconColor: string;
}

/**
 * Get quality hint based on model tier.
 */
export function getQualityHint(id: string): QualityHintInfo {
  const idLower = id.toLowerCase();

  if (idLower.includes('low')) {
    return {
      text: '速度快、体积小、质量较低',
      iconName: 'speedometer',
      iconColor: '#2E7D32',
    };
  }

  if (
    idLower.includes('tiny') ||
    idLower.includes('small-2024') ||
    idLower.includes('conformer-tiny')
  ) {
    return {
      text: '速度快，适合实时',
      iconName: 'flash',
      iconColor: '#F57C00',
    };
  }

  if (idLower.includes('small')) {
    return {
      text: '速度与质量均衡',
      iconName: 'swap-horizontal',
      iconColor: '#43A047',
    };
  }

  if (idLower.includes('medium')) {
    return {
      text: '质量较好，速度适中',
      iconName: 'options',
      iconColor: '#1E88E5',
    };
  }

  if (idLower.includes('high')) {
    return {
      text: '质量最佳，速度较慢',
      iconName: 'diamond',
      iconColor: '#D32F2F',
    };
  }

  if (idLower.includes('large')) {
    return {
      text: '质量最佳，速度较慢',
      iconName: 'star',
      iconColor: '#C62828',
    };
  }

  return {
    text: '查看详情',
    iconName: 'help-circle',
    iconColor: '#999999',
  };
}

/**
 * Format bytes to human-readable size
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const value = (bytes / Math.pow(k, i)).toFixed(1);
  return `${value} ${sizes[i]}`;
}
