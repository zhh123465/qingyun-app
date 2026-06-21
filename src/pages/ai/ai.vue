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
        <AppIcon name="image" :size="30" :color="ragEnabled ? '#0058bc' : '#283447'" />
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
  background: #faf9fe;
}

.page {
  min-height: 100vh;
  padding: 64rpx 40rpx 280rpx;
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
  width: 160rpx;
  height: 160rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #006fe8 0%, #0058bc 100%);
  box-shadow: 0 16rpx 60rpx rgba(0, 88, 188, 0.18);
}

.headline,
.subtitle,
.tool-title,
.tool-desc {
  display: block;
}

.headline {
  margin-top: 32rpx;
  color: #1a1b1f;
  font-size: 40rpx;
  font-weight: 600;
  line-height: 60rpx;
}

.subtitle {
  margin-top: 16rpx;
  color: #414755;
  font-size: 26rpx;
  line-height: 40rpx;
}

.tool-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24rpx;
  margin-top: 80rpx;
}

.tool-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  height: 234rpx;
  padding: 34rpx;
  border-radius: 32rpx;
  background-color: #ffffff !important;
  box-shadow: 0 8rpx 30rpx rgba(0, 0, 0, 0.03) !important;
  text-align: left;
}

.tool-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
}

.tool-card.blue .tool-icon {
  color: #0058bc;
  background: rgba(216, 226, 255, 0.3);
}

.tool-card.purple .tool-icon {
  color: #4b43d8;
  background: rgba(226, 223, 255, 0.3);
}

.tool-card.orange .tool-icon {
  color: #a83c08;
  background: rgba(255, 219, 204, 0.3);
}

.tool-card.red .tool-icon {
  color: #c81722;
  background: rgba(255, 218, 214, 0.25);
}

.tool-title {
  margin-top: 20rpx;
  color: #1a1b1f;
  font-size: 26rpx;
  font-weight: 600;
}

.tool-desc {
  margin-top: 8rpx;
  color: #414755;
  font-size: 22rpx;
  font-weight: 500;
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
  color: #414755;
  box-shadow: 0 12rpx 30rpx rgba(0, 0, 0, 0.04);
  font-size: 27rpx;
  line-height: 1.65;
}

.bubble.user {
  align-self: flex-end;
  background: #0058bc;
  color: #ffffff;
}

.composer {
  position: fixed;
  left: 40rpx;
  right: 40rpx;
  bottom: calc(152rpx + env(safe-area-inset-bottom));
  z-index: 25;
  display: flex;
  align-items: center;
  gap: 16rpx;
  min-height: 144rpx;
  padding: 18rpx;
  border: 1rpx solid rgba(227, 226, 231, 0.5);
  border-radius: 48rpx;
  background: rgba(255, 255, 255, 0.86);
  box-shadow: 0 16rpx 30rpx rgba(0, 0, 0, 0.08);
  backdrop-filter: blur(24rpx);
}

.image-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 80rpx;
  height: 80rpx;
}

.composer input {
  flex: 1;
  min-width: 0;
  height: 108rpx;
  padding: 0 32rpx;
  border-radius: 32rpx;
  background: #f4f3f8;
  color: #1a1b1f;
  font-size: 28rpx;
}

.send-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  background-color: #0058bc !important;
  box-shadow: 0 12rpx 24rpx rgba(0, 88, 188, 0.24) !important;
}

.send-btn[disabled] {
  opacity: 0.55;
}
</style>
