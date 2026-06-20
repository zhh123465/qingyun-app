<script setup lang="ts">
import { ref } from "vue";
import { onLoad, onPullDownRefresh } from "@dcloudio/uni-app";
import { getDashboard } from "@/api/admin";
import type { DashboardVO } from "@/types/admin";

const data = ref<DashboardVO | null>(null);
const loading = ref(false);

const cards = () =>
  data.value
    ? [
        { label: "用户", value: data.value.userCount },
        { label: "帖子", value: data.value.postCount },
        { label: "学习圈", value: data.value.spaceCount },
        { label: "评论", value: data.value.commentCount },
        { label: "今日帖子", value: data.value.todayPostCount },
        { label: "今日用户", value: data.value.todayUserCount },
      ]
    : [];

async function loadData() {
  loading.value = true;
  try {
    data.value = await getDashboard();
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "仪表盘加载失败", icon: "none" });
  } finally {
    loading.value = false;
    uni.stopPullDownRefresh();
  }
}

function openAdmin(path: string) {
  uni.navigateTo({ url: path });
}

function goSquare() {
  uni.reLaunch({ url: "/pages/square/square" });
}

onLoad(loadData);
onPullDownRefresh(loadData);
</script>

<template>
  <view class="page">
    <view class="topbar">
      <view>
        <text class="eyebrow">Admin</text>
        <text class="title">管理后台</text>
      </view>
      <button class="nav-btn" @tap="goSquare">广场</button>
    </view>
    <view v-if="data" class="tenant-card">当前租户：{{ data.tenantCode || data.tenantId || "默认" }}</view>
    <view class="grid">
      <view v-for="item in cards()" :key="item.label" class="stat-card">
        <text class="value">{{ item.value }}</text>
        <text class="label">{{ item.label }}</text>
      </view>
    </view>
    <view class="menu">
      <button @tap="openAdmin('/pages/admin/users/users')">用户管理</button>
      <button @tap="openAdmin('/pages/admin/posts/posts')">帖子管理</button>
      <button @tap="openAdmin('/pages/admin/spaces/spaces')">学习圈管理</button>
      <button @tap="openAdmin('/pages/admin/reports/reports')">举报处理</button>
      <button @tap="openAdmin('/pages/admin/audit-logs/audit-logs')">审计日志</button>
      <button @tap="openAdmin('/pages/admin/sensitive-words/sensitive-words')">敏感词</button>
      <button @tap="openAdmin('/pages/admin/tenants/tenants')">租户管理</button>
      <button @tap="openAdmin('/pages/admin/ai-config/ai-config')">AI 配置</button>
    </view>
    <view v-if="loading" class="state-text">加载中...</view>
  </view>
</template>

<style scoped>
.page { min-height: 100vh; padding: 34rpx 28rpx 72rpx; background: #f6f8fb; }
.topbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24rpx; }
.eyebrow,.title,.value,.label { display: block; }
.eyebrow { color: #7b61ff; font-size: 24rpx; font-weight: 800; }
.title { margin-top: 8rpx; color: #07111f; font-size: 46rpx; font-weight: 900; }
.nav-btn { height: 66rpx; padding: 0 24rpx; border-radius: 33rpx; color: #008c7c; background: rgba(0,216,191,.12); font-size: 26rpx; font-weight: 800; }
.tenant-card,.stat-card,.menu button { border: 2rpx solid rgba(15,23,42,.08); border-radius: 28rpx; background: #fff; box-shadow: 0 14rpx 38rpx rgba(15,23,42,.06); }
.tenant-card { padding: 24rpx; margin-bottom: 20rpx; color: #475569; font-size: 27rpx; }
.grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 16rpx; }
.stat-card { padding: 26rpx; }
.value { color: #07111f; font-size: 42rpx; font-weight: 900; }
.label { margin-top: 8rpx; color: #7b8aa0; font-size: 24rpx; }
.menu { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 16rpx; margin-top: 24rpx; }
.menu button { height: 82rpx; color: #07111f; font-size: 27rpx; font-weight: 900; }
.state-text { padding: 30rpx 0; color: #7b8aa0; text-align: center; }
</style>
