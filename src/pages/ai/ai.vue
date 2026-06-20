<script setup lang="ts">
import { ref } from "vue";
import AppIcon from "@/components/AppIcon.vue";
import AppTabBar from "@/components/AppTabBar.vue";
import AppTopBar from "@/components/AppTopBar.vue";
import { aiRagChat } from "@/api/ai";
import type { ChatMessage } from "@/types/ai";

const messages = ref<ChatMessage[]>([
  { role: "assistant", content: "你好，我是你的专属校园 AI 助手，可以帮你处理作业、规划课程或解答疑惑。" },
]);
const input = ref("");
const loading = ref(false);
const ragEnabled = ref(true);

const tools = [
  { title: "论文润色", desc: "检查语法与结构", icon: "file", tone: "blue", prompt: "请帮我润色论文段落，并指出语法、结构和表达问题：" },
  { title: "课程规划", desc: "学分与排课建议", icon: "calendar", tone: "purple", prompt: "请根据我的目标帮我制定课程规划和学分安排建议。" },
  { title: "日程管理", desc: "提取任务与提醒", icon: "clock", tone: "orange", prompt: "请帮我把下面内容整理成待办任务和提醒时间：" },
  { title: "代码调试", desc: "分析报错与优化", icon: "bug", tone: "red", prompt: "请帮我分析这段代码或报错，并给出修复建议：" },
] as const;

async function sendMessage(customContent?: string) {
  const content = (customContent || input.value).trim();
  if (!content || loading.value) return;
  messages.value.push({ role: "user", content });
  input.value = "";
  loading.value = true;
  try {
    const response = await aiRagChat(messages.value.slice(-12), ragEnabled.value ? "校园广场、学习圈与资源库" : undefined);
    messages.value.push({ role: "assistant", content: response.reply || response.summary || "暂时没有生成回复。" });
  } catch (error) {
    messages.value.push({ role: "assistant", content: error instanceof Error ? error.message : "AI 服务调用失败" });
  } finally {
    loading.value = false;
  }
}

function useTool(prompt: string) {
  input.value = prompt;
}

function toggleRag() {
  ragEnabled.value = !ragEnabled.value;
  uni.showToast({ title: ragEnabled.value ? "已开启校园知识" : "已关闭校园知识", icon: "none" });
}
</script>

<template>
  <view class="shell">
    <AppTopBar title="AI 助手" home-target="/pages/square/square" />

    <view class="page">
      <view class="hero">
        <view class="ai-orb">
          <AppIcon name="bot" :size="58" color="#ffffff" />
        </view>
        <text class="headline">你好，需要什么帮助？</text>
        <text class="subtitle">我是你的专属校园 AI 助手，可以帮你处理作业、规划课程或解答疑惑。</text>
      </view>

      <view class="tool-grid">
        <button v-for="tool in tools" :key="tool.title" class="tool-card" :class="tool.tone" @tap="useTool(tool.prompt)">
          <view class="tool-icon">
            <AppIcon :name="tool.icon" :size="31" />
          </view>
          <text class="tool-title">{{ tool.title }}</text>
          <text class="tool-desc">{{ tool.desc }}</text>
        </button>
      </view>

      <view v-if="messages.length > 1 || loading" class="chat-panel">
        <view v-for="(message, index) in messages.slice(1)" :key="index" class="bubble" :class="{ user: message.role === 'user' }">
          <text>{{ message.content }}</text>
        </view>
        <view v-if="loading" class="bubble">
          <text>正在思考...</text>
        </view>
      </view>
    </view>

    <view class="composer">
      <button class="image-btn" @tap="toggleRag">
        <AppIcon name="image" :size="30" :color="ragEnabled ? '#005bc8' : '#283447'" />
      </button>
      <input v-model="input" confirm-type="send" placeholder="输入你想问的问题..." @confirm="sendMessage()" />
      <AppIcon name="mic" :size="28" color="#283447" />
      <button class="send-btn" :disabled="loading || !input.trim()" @tap="sendMessage()">
        <AppIcon name="arrow-up" :size="31" color="#ffffff" />
      </button>
    </view>

    <AppTabBar active="ai" />
  </view>
</template>

<style scoped>
.shell {
  min-height: 100vh;
  background: #f7f7fb;
}

.page {
  min-height: 100vh;
  padding: 86rpx 36rpx 270rpx;
}

.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.ai-orb {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 148rpx;
  height: 148rpx;
  border-radius: 50%;
  background: linear-gradient(145deg, #9bc3ff 0%, #0077f4 100%);
  box-shadow: 0 22rpx 48rpx rgba(0, 91, 200, 0.16);
}

.headline,
.subtitle,
.tool-title,
.tool-desc {
  display: block;
}

.headline {
  margin-top: 34rpx;
  color: #151820;
  font-size: 45rpx;
  font-weight: 900;
  line-height: 1.2;
}

.subtitle {
  margin-top: 24rpx;
  color: #283447;
  font-size: 27rpx;
  line-height: 1.6;
}

.tool-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20rpx;
  margin-top: 78rpx;
}

.tool-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  height: 214rpx;
  padding: 30rpx 32rpx;
  border-radius: 0;
  background: #ffffff;
  box-shadow: 0 18rpx 42rpx rgba(34, 43, 68, 0.04);
  text-align: left;
}

.tool-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
}

.tool-card.blue .tool-icon {
  color: #005bc8;
  background: #eef3ff;
}

.tool-card.purple .tool-icon {
  color: #4b43d8;
  background: #f1efff;
}

.tool-card.orange .tool-icon {
  color: #a83c08;
  background: #f4f1f6;
}

.tool-card.red .tool-icon {
  color: #c81722;
  background: #f1eff5;
}

.tool-title {
  margin-top: 20rpx;
  color: #151820;
  font-size: 28rpx;
  font-weight: 900;
}

.tool-desc {
  margin-top: 8rpx;
  color: #283447;
  font-size: 22rpx;
  font-weight: 800;
}

.chat-panel {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
  margin-top: 44rpx;
}

.bubble {
  max-width: 86%;
  align-self: flex-start;
  padding: 20rpx 24rpx;
  border-radius: 24rpx;
  background: #ffffff;
  color: #283447;
  box-shadow: 0 12rpx 30rpx rgba(34, 43, 68, 0.05);
  font-size: 27rpx;
  line-height: 1.65;
}

.bubble.user {
  align-self: flex-end;
  background: #005bc8;
  color: #ffffff;
}

.composer {
  position: fixed;
  left: 36rpx;
  right: 36rpx;
  bottom: calc(112rpx + env(safe-area-inset-bottom));
  z-index: 25;
  display: flex;
  align-items: center;
  gap: 18rpx;
  min-height: 90rpx;
  padding: 12rpx 16rpx;
  border-radius: 54rpx;
  background: #ffffff;
  box-shadow: 0 18rpx 42rpx rgba(34, 43, 68, 0.08);
}

.image-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 58rpx;
  height: 58rpx;
}

.composer input {
  flex: 1;
  min-width: 0;
  height: 68rpx;
  padding: 0 26rpx;
  border-radius: 38rpx;
  background: #f0f0f6;
  color: #151820;
  font-size: 27rpx;
}

.send-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 68rpx;
  height: 68rpx;
  border-radius: 50%;
  background: #005bc8;
  box-shadow: 0 10rpx 20rpx rgba(0, 91, 200, 0.26);
}

.send-btn[disabled] {
  opacity: 0.55;
}
</style>
