/**
 * Model category enum. Values must match react-native-sherpa-onnx download API.
 * Defined locally to avoid Metro resolution issues with the package subpath "react-native-sherpa-onnx/download".
 */
export enum ModelCategory {
  Tts = 'tts',
  Stt = 'stt',
  Vad = 'vad',
  Diarization = 'diarization',
  Enhancement = 'enhancement',
  Separation = 'separation',
}
