export type RootStackParamList = {
  Home: undefined;
  Models: undefined;
  STT: { modelId?: string; modelLocalPath?: string } | undefined;
  TTS: { modelId?: string; modelLocalPath?: string } | undefined;
  VAD: { modelId?: string; modelLocalPath?: string } | undefined;
  Diarization: { modelId?: string; modelLocalPath?: string } | undefined;
  Enhancement: { modelId?: string; modelLocalPath?: string } | undefined;
  Separation: { modelId?: string; modelLocalPath?: string } | undefined;
  Settings: undefined;
};

export type FeatureId =
  | 'stt'
  | 'tts'
  | 'models'
  | 'vad'
  | 'diarization'
  | 'enhancement'
  | 'separation';

export interface Feature {
  id: FeatureId;
  title: string;
  description: string;
  icon: string;
  screen: keyof RootStackParamList;
  implemented: boolean;
}
