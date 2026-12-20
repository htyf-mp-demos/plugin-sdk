import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import jssdk from '@htyf-mp/js-sdk';
import type { AIResult, AIStatus, AIStreamEvent } from '@htyf-mp/js-sdk';
import tw from 'twrnc';
import { PageHeader } from '../../components/PageHeader';

type DemoMode = 'once' | 'stream' | 'session';

const DEFAULT_PROMPT = '用三句话介绍一下 React Native';

function StatusBadge({ label, active }: { label: string; active: boolean }) {
  return (
    <View
      style={tw`px-[10px] py-[4px] rounded-full mr-[8px] mb-[8px] ${
        active ? 'bg-emerald-100' : 'bg-slate-200'
      }`}>
      <Text
        style={tw`text-[12px] font-medium ${
          active ? 'text-emerald-700' : 'text-slate-500'
        }`}>
        {label}
      </Text>
    </View>
  );
}

export default function AIDemoPage() {
  const [status, setStatus] = useState<AIStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [mode, setMode] = useState<DemoMode>('once');
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [systemPrompt, setSystemPrompt] = useState('你是一个简洁友好的助手。');
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState('');
  const [meta, setMeta] = useState('');
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [activeRequestId, setActiveRequestId] = useState<string | undefined>();
  const [events, setEvents] = useState<AIStreamEvent[]>([]);

  const unsubscribeRef = useRef<(() => void) | null>(null);
  const sessionIdRef = useRef<string | undefined>();

  const refreshStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const next = await jssdk.getAIStatus();
      setStatus(next);
    } catch (error) {
      setStatus({ available: false, ready: false, busy: false });
      setMeta(`状态获取失败: ${String(error)}`);
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
    unsubscribeRef.current = jssdk.addAIEventListener(event => {
      setEvents(prev => [...prev.slice(-19), event]);

      if (event.type === 'started') {
        setActiveRequestId(event.requestId);
        if (event.sessionId) {
          sessionIdRef.current = event.sessionId;
          setSessionId(event.sessionId);
        }
        return;
      }

      if (event.type === 'delta') {
        setOutput(prev => prev + event.text);
        return;
      }

      if (event.type === 'completed') {
        setActiveRequestId(undefined);
        setOutput(event.result.text);
        appendResultMeta(event.result);
        if (event.result.sessionId) {
          sessionIdRef.current = event.result.sessionId;
          setSessionId(event.result.sessionId);
        }
        return;
      }

      if (event.type === 'cancelled') {
        setActiveRequestId(undefined);
        if (event.partialText) {
          setOutput(event.partialText);
        }
        setMeta('请求已取消');
        return;
      }

      if (event.type === 'error') {
        setActiveRequestId(undefined);
        if (event.partialText) {
          setOutput(event.partialText);
        }
        setMeta(`错误 [${event.code}]: ${event.message}`);
      }
    });

    return () => {
      unsubscribeRef.current?.();
      unsubscribeRef.current = null;
    };
  }, [refreshStatus]);

  const appendResultMeta = (result: AIResult) => {
    const usage = result.usage
      ? `tokens: ${result.usage.totalTokens ?? '-'}`
      : 'tokens: -';
    setMeta(
      [
        `model: ${result.modelId}`,
        `finish: ${result.finishReason}`,
        usage,
        result.contextTruncated ? 'context truncated' : null,
        result.sessionId ? `session: ${result.sessionId}` : null,
      ]
        .filter(Boolean)
        .join(' · '),
    );
  };

  const resetOutput = () => {
    setOutput('');
    setMeta('');
    setEvents([]);
    setActiveRequestId(undefined);
  };

  const handleAskOnce = async () => {
    if (!prompt.trim()) {
      jssdk.showToast({ type: 'warning', title: '请输入 prompt' });
      return;
    }

    resetOutput();
    setLoading(true);
    try {
      const result = await jssdk.askAI({
        prompt: prompt.trim(),
        systemPrompt: systemPrompt.trim() || undefined,
        sessionId: mode === 'session' ? sessionIdRef.current : undefined,
        generation: {
          temperature: 0.7,
          maxTokens: 512,
        },
      });
      setOutput(result.text);
      if (result.sessionId) {
        sessionIdRef.current = result.sessionId;
        setSessionId(result.sessionId);
      }
      appendResultMeta(result);
    } catch (error) {
      const message = String(error);
      setMeta(message);
      jssdk.showToast({ type: 'error', title: 'askAI 失败', description: message });
    } finally {
      setLoading(false);
      refreshStatus();
    }
  };

  const handleStartStream = async () => {
    if (!prompt.trim()) {
      jssdk.showToast({ type: 'warning', title: '请输入 prompt' });
      return;
    }

    resetOutput();
    setLoading(true);
    try {
      const started = await jssdk.startAI({
        prompt: prompt.trim(),
        systemPrompt: systemPrompt.trim() || undefined,
        sessionId: mode === 'session' ? sessionIdRef.current : undefined,
        generation: {
          temperature: 0.7,
          maxTokens: 512,
        },
      });
      setActiveRequestId(started.requestId);
      if (started.sessionId) {
        sessionIdRef.current = started.sessionId;
        setSessionId(started.sessionId);
      }
      setMeta(`streaming · requestId: ${started.requestId}`);
    } catch (error) {
      const message = String(error);
      setMeta(message);
      jssdk.showToast({ type: 'error', title: 'startAI 失败', description: message });
    } finally {
      setLoading(false);
      refreshStatus();
    }
  };

  const handleCancel = async () => {
    if (!activeRequestId) {
      return;
    }
    const ok = await jssdk.cancelAI(activeRequestId);
    jssdk.showToast({
      type: ok ? 'success' : 'warning',
      title: ok ? '已发送取消' : '取消失败',
    });
    refreshStatus();
  };

  const handleCloseSession = async () => {
    const currentSessionId = sessionIdRef.current;
    if (!currentSessionId) {
      jssdk.showToast({ type: 'info', title: '当前没有 session' });
      return;
    }
    const ok = await jssdk.closeAISession(currentSessionId);
    if (ok) {
      sessionIdRef.current = undefined;
      setSessionId(undefined);
      jssdk.showToast({ type: 'success', title: 'Session 已关闭' });
    } else {
      jssdk.showToast({ type: 'error', title: '关闭 Session 失败' });
    }
    refreshStatus();
  };

  const handleSubmit = async () => {
    if (mode === 'once') {
      await handleAskOnce();
      return;
    }
    await handleStartStream();
  };

  const ModeButton = ({
    value,
    label,
  }: {
    value: DemoMode;
    label: string;
  }) => (
    <TouchableOpacity
      onPress={() => setMode(value)}
      style={tw`px-[12px] py-[8px] rounded-lg mr-[8px] ${
        mode === value ? 'bg-indigo-600' : 'bg-white border border-slate-200'
      }`}>
      <Text style={tw`${mode === value ? 'text-white' : 'text-slate-700'} text-[13px]`}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={tw`flex-1 bg-slate-50`}>
      <PageHeader title="AI Demo" />

      <ScrollView contentContainerStyle={tw`px-[20px] pb-[32px]`}>
        <View style={tw`rounded-xl bg-white p-[16px] mb-[16px] shadow-sm`}>
          <View style={tw`flex-row items-center justify-between mb-[12px]`}>
            <Text style={tw`text-[16px] font-semibold text-slate-900`}>AI 状态</Text>
            <TouchableOpacity onPress={refreshStatus} disabled={statusLoading}>
              <Text style={tw`text-[13px] text-indigo-600`}>
                {statusLoading ? '刷新中...' : '刷新'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={tw`flex-row flex-wrap`}>
            <StatusBadge label="available" active={!!status?.available} />
            <StatusBadge label="ready" active={!!status?.ready} />
            <StatusBadge label="busy" active={!!status?.busy} />
          </View>

          <Text style={tw`text-[12px] text-slate-500 mt-[4px]`}>
            {status?.currentModelDisplayName
              ? `当前模型: ${status.currentModelDisplayName}`
              : '未检测到本地模型名称'}
          </Text>
        </View>

        <View style={tw`rounded-xl bg-white p-[16px] mb-[16px] shadow-sm`}>
          <Text style={tw`text-[16px] font-semibold text-slate-900 mb-[12px]`}>调用模式</Text>
          <View style={tw`flex-row flex-wrap`}>
            <ModeButton value="once" label="askAI 一次性" />
            <ModeButton value="stream" label="startAI 流式" />
            <ModeButton value="session" label="多轮 Session" />
          </View>
          {mode === 'session' && (
            <Text style={tw`text-[12px] text-slate-500 mt-[8px]`}>
              sessionId: {sessionId ?? '(首次请求后自动创建)'}
            </Text>
          )}
        </View>

        <View style={tw`rounded-xl bg-white p-[16px] mb-[16px] shadow-sm`}>
          <Text style={tw`text-[13px] font-medium text-slate-700 mb-[8px]`}>System Prompt</Text>
          <TextInput
            value={systemPrompt}
            onChangeText={setSystemPrompt}
            multiline
            style={tw`min-h-[72px] border border-slate-200 rounded-lg px-[12px] py-[10px] text-[14px] text-slate-900 mb-[12px]`}
          />

          <Text style={tw`text-[13px] font-medium text-slate-700 mb-[8px]`}>Prompt</Text>
          <TextInput
            value={prompt}
            onChangeText={setPrompt}
            multiline
            placeholder="输入你的问题"
            style={tw`min-h-[96px] border border-slate-200 rounded-lg px-[12px] py-[10px] text-[14px] text-slate-900`}
          />

          <View style={tw`flex-row mt-[16px]`}>
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={loading || !!activeRequestId}
              style={tw`flex-1 bg-indigo-600 rounded-lg py-[12px] items-center mr-[8px] ${
                loading || activeRequestId ? 'opacity-60' : ''
              }`}>
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={tw`text-white font-semibold text-[14px]`}>
                  {mode === 'once' ? 'askAI' : 'startAI'}
                </Text>
              )}
            </TouchableOpacity>

            {activeRequestId ? (
              <TouchableOpacity
                onPress={handleCancel}
                style={tw`px-[16px] rounded-lg py-[12px] items-center bg-rose-500`}>
                <Text style={tw`text-white font-semibold text-[14px]`}>取消</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {mode === 'session' ? (
            <TouchableOpacity
              onPress={handleCloseSession}
              style={tw`mt-[12px] rounded-lg py-[12px] items-center bg-slate-100`}>
              <Text style={tw`text-slate-700 font-medium text-[14px]`}>closeAISession</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={tw`rounded-xl bg-white p-[16px] mb-[16px] shadow-sm`}>
          <Text style={tw`text-[16px] font-semibold text-slate-900 mb-[8px]`}>输出</Text>
          {meta ? (
            <Text style={tw`text-[12px] text-slate-500 mb-[8px]`}>{meta}</Text>
          ) : null}
          <Text style={tw`text-[14px] leading-[22px] text-slate-800`}>
            {output || '(等待 AI 响应...)'}
          </Text>
        </View>

        {(mode === 'stream' || mode === 'session') && events.length > 0 ? (
          <View style={tw`rounded-xl bg-white p-[16px] shadow-sm`}>
            <Text style={tw`text-[16px] font-semibold text-slate-900 mb-[8px]`}>
              流式事件
            </Text>
            {events
              .slice()
              .reverse()
              .map((event, index) => (
                <Text
                  key={`${event.requestId}-${event.type}-${index}`}
                  style={tw`text-[11px] text-slate-500 mb-[6px]`}>
                  [{event.type}] {JSON.stringify(event)}
                </Text>
              ))}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
