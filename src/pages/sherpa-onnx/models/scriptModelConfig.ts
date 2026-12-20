/**
 * 与 scripts/model-download-config.json 一致的模型配置，用于模型管理页展示「脚本推荐」列表。
 * 与 SDK 在线目录互补：SDK 目录为空时可提示用户使用脚本预下载。
 */
export interface ScriptModelEntry {
  category: string;
  tag: string;
  id: string;
}

export const SCRIPT_MODEL_CONFIG: ScriptModelEntry[] = [
  { category: 'tts', tag: 'tts-models', id: 'vits-piper-en_US-lessac-low' },
  { category: 'stt', tag: 'asr-models', id: 'sherpa-onnx-whisper-tiny' },
  { category: 'vad', tag: 'asr-models', id: 'silero_vad_v5' },
  { category: 'diarization', tag: 'speaker-segmentation-models', id: 'sherpa-onnx-reverb-diarization-v1' },
  { category: 'enhancement', tag: 'speech-enhancement-models', id: 'gtcrn_simple' },
  { category: 'separation', tag: 'source-separation-models', id: 'sherpa-onnx-spleeter-2stems-fp16' },
];

export function getScriptModelsByCategory(category: string): ScriptModelEntry[] {
  return SCRIPT_MODEL_CONFIG.filter((m) => m.category === category);
}
