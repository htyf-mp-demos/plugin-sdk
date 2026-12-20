import React, { useRef, FC, useState, useEffect } from 'react';
import {
  AudioContext,
  AudioBuffer,
  AudioManager,
} from 'react-native-audio-api';

import { oscillatorTestWithDetune, oscillatorTestWithGain, oscillatorTestWithStereoPanner } from './OscillatorTest';
import { streamerTest } from './StreamingTest';
import { workletTest } from './WorkletsTest';
import { recorderTest, recorderPlaybackTest } from './RecorderTest';
import { audioBufferFormatsTest, audioBufferChannelsTest, audioBufferBase64Test } from './AudioBufferTest';

import { View, Text, Button, SafeAreaView, ScrollView } from 'react-native';
import { PageHeader } from '../../components/PageHeader';

const SAMPLE_RATE = 44100;

const Test: FC = () => {
  const [testingInfo, setTestingInfo] = useState<string>('');
  const [isTesting, setIsTesting] = useState<boolean>(false);
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        await AudioManager.requestRecordingPermissions();
      } catch (err) {
        console.log(err);
        console.error('Recording permission denied', err);
        return;
      }
      AudioManager.setAudioSessionOptions({
        iosCategory: 'playAndRecord',
        iosMode: 'spokenAudio',
        iosOptions: ['defaultToSpeaker', 'allowBluetoothA2DP'],
      });
    }
    init();
    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
    }
  }, []);

  const setupAudioContext = async () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext({ sampleRate: SAMPLE_RATE });
    }
  }

  const oscillatorTest = () => {
    setIsTesting(true);
    setupAudioContext();
    setTestingInfo('Oscillator Test with Detune');

    oscillatorTestWithDetune(audioContextRef);

    setTimeout(() => {
      setTestingInfo('Oscillator Test with Gain');
      oscillatorTestWithGain(audioContextRef);
    }, 2500);

    setTimeout(() => {
      setTestingInfo('Oscillator Test with Stereo Panner');
      oscillatorTestWithStereoPanner(audioContextRef);
    }, 7500);

    setTimeout(() => {
      setTestingInfo('Oscillator test completed.');
      setIsTesting(false);
    }, 12500);
  }

  const audioBufferTest = async () => {
    setupAudioContext();
    setIsTesting(true);
    await audioBufferChannelsTest(audioContextRef, setTestingInfo);
    await audioBufferFormatsTest(audioContextRef, setTestingInfo);
    await audioBufferBase64Test(audioContextRef, setTestingInfo);
    setIsTesting(false);
  }

  const recordingTest = () => {
    setupAudioContext();
    setIsTesting(true);
    setTestingInfo('Recording...');
    let buffers: AudioBuffer[] = [];
    recorderTest(audioContextRef, buffers);
    setTimeout(() => {
      setTestingInfo('Stopping recording and playing back...');
      recorderPlaybackTest(audioContextRef, buffers);
    }, 5500);
    setTimeout(() => {
      setTestingInfo('Recording test completed.');
      setIsTesting(false);
    }, 11000);
  }

  const streamingTest = () => {
    setIsTesting(true);
    setupAudioContext();
    setTestingInfo('Streaming test');
    streamerTest(audioContextRef);
    setTimeout(() => {
      setTestingInfo('Streaming test completed.');
      setIsTesting(false);
    }, 5000);
  }

  const workletsTest = () => {
    setIsTesting(true);
    setupAudioContext();

    setTestingInfo('Worklet test that reduces gain to 0.1');
    workletTest(audioContextRef);
    setTimeout(() => {
      setTestingInfo('Worklet test completed.');
      setIsTesting(false);
    }, 4000);
  }


  return (
    <View style={{ flex: 1, backgroundColor: '#020617' }}>
      <PageHeader 
        title="Audio API Demo" 
        backgroundColor="#020617"
        textColor="#e5e7eb"
        backIconColor="#e5e7eb"
      />
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingVertical: 32,
          paddingHorizontal: 20,
          justifyContent: 'space-between',
        }}
      >
        <View>
          <View style={{ alignItems: 'center', marginBottom: 24 }}>
            <Text style={{ color: '#9ca3af', fontSize: 12, textAlign: 'center' }}>
              {testingInfo || '选择一个测试开始体验音频能力'}
            </Text>
          </View>

          <View style={{ gap: 12 }}>
            <View style={{ borderRadius: 12, overflow: 'hidden', backgroundColor: '#111827' }}>
              <Button title="Oscillator 测试" onPress={oscillatorTest} disabled={isTesting} />
            </View>
            <View style={{ borderRadius: 12, overflow: 'hidden', backgroundColor: '#111827' }}>
              <Button title="Audio Buffer 测试" onPress={audioBufferTest} disabled={isTesting} />
            </View>
            <View style={{ borderRadius: 12, overflow: 'hidden', backgroundColor: '#111827' }}>
              <Button title="Recorder 录音测试" onPress={recordingTest} disabled={isTesting} />
            </View>
            <View style={{ borderRadius: 12, overflow: 'hidden', backgroundColor: '#111827' }}>
              <Button title="Streaming 流式测试" onPress={streamingTest} disabled={isTesting} />
            </View>
            <View style={{ borderRadius: 12, overflow: 'hidden', backgroundColor: '#111827' }}>
              <Button title="Worklet Node 测试" onPress={workletsTest} disabled={isTesting} />
            </View>
          </View>

          {isTesting && (
            <View style={{ marginTop: 24, alignItems: 'center' }}>
              <Text style={{ color: '#9ca3af', fontSize: 12 }}>
                测试进行中，请稍候…
              </Text>
            </View>
          )}
        </View>

        <View style={{ alignItems: 'center', marginTop: 32 }}>
          <Text style={{ color: '#6b7280', fontSize: 10 }}>
            CHECK IF EVERYTHING WORKS AFTER HOT RELOAD
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

export default Test;
