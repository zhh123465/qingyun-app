<script setup lang="ts">
import { ref } from "vue";
import { onLoad, onPullDownRefresh, onReachBottom } from "@dcloudio/uni-app";
import { getChallenges } from "@/api/checkin";
import type { CheckinChallengeVO } from "@/types/checkin";

const challenges = ref<CheckinChallengeVO[]>([]);
const loading = ref(false);
const hasMore = ref(true);

function todayText() {
  const date = new Date();
  return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, "0")}-${`${date.getDate()}`.padStart(2, "0")}`;
}

function statusText(item: CheckinChallengeVO) {
  const today = todayText();
  if (item.startDate > today) return "未开始";
  if (item.endDate < today) return "已结束";
  return "进行中";
}

async function loadChallenges(reset = false) {
  if (loading.value) return;
  loading.value = true;
  try {
    const last = challenges.value[challenges.value.length - 1];
    const list = await getChallenges({ cursor: reset ? undefined : last?.id, limit: 10 });
    challenges.value = reset ? list : [...challenges.value, ...list];
    hasMore.value = list.length >= 10;
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "打卡挑战加载失败", icon: "none" });
  } finally {
    loading.value = false;
    uni.stopPullDownRefresh();
  }
}

function openChallenge(item: CheckinChallengeVO) {
  uni.navigateTo({ url: `/pages/checkin/detail/detail?id=${item.id}` });
}

function goSquare() {
  uni.reLaunch({ url: "/pages/square/square" });
}

function goCreate() {
  uni.navigateTo({ url: "/pages/checkin/create/create" });
}

onLoad(() => {
  void loadChallenges(true);
});

onPullDownRefresh(() => {
  hasMore.value = true;
  void loadChallenges(true);
});

onReachBottom(() => {
  if (hasMore.value) void loadChallenges(false);
});
</script>

<template>
  <view class="page">
    <view class="topbar">
      <view>
        <text class="eyebrow">Check-in</text>
        <text class="title">打卡挑战</text>
      </view>
      <button class="nav-btn" @tap="goSquare">广场</button>
    </view>

    <button class="create-btn" @tap="goCreate">创建打卡挑战</button>

    <view class="hero-card">
      <text class="hero-title">今天也完成一点点</text>
      <text class="hero-text">选择一个挑战，记录今天的进度。</text>
    </view>

    <view v-if="challenges.length === 0 && !loading" class="empty-card">
      <text class="empty-title">暂无打卡挑战</text>
      <text class="empty-text">稍后再来看看，或在 Web 端创建新的挑战。</text>
    </view>

    <view class="list">
      <view v-for="item in challenges" :key="item.id" class="challenge-card" @tap="openChallenge(item)">
        <view class="card-head">
          <view class="mark">{{ item.name.slice(0, 1) }}</view>
          <view class="main">
            <text class="challenge-name">{{ item.name }}</text>
            <text class="challenge-meta">{{ statusText(item) }} · {{ item.memberCount }} 人参与</text>
          </view>
        </view>
        <text class="desc">{{ item.description || "这个挑战还没有说明。" }}</text>
        <view class="stats">
          <text>{{ item.startDate }} ~ {{ item.endDate }}</text>
          <text>累计 {{ item.myTotalDays || 0 }} 天</text>
          <text>连续 {{ item.myConsecutiveDays || 0 }} 天</text>
        </view>
      </view>
    </view>

    <view v-if="loading" class="state-text">加载中...</view>
    <view v-else-if="!hasMore && challenges.length > 0" class="state-text">已经到底了</view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  padding: 34rpx 28rpx 70rpx;
  background: #f6f8fb;
}
.topbar,
.card-head,
.stats {
  display: flex;
  align-items: center;
}
.topbar {
  justify-content: space-between;
  margin-bottom: 26rpx;
}
.eyebrow,
.title,
.hero-title,
.hero-text,
.challenge-name,
.challenge-meta,
.desc,
.empty-title,
.empty-text {
  display: block;
}
.eyebrow {
  color: #00a692;
  font-size: 24rpx;
  font-weight: 800;
}
.title {
  margin-top: 8rpx;
  color: #07111f;
  font-size: 46rpx;
  font-weight: 900;
}
.nav-btn {
  height: 66rpx;
  padding: 0 24rpx;
  border-radius: 33rpx;
  color: #008c7c;
  background: rgba(0, 216, 191, 0.12);
  font-size: 26rpx;
  font-weight: 800;
}
.create-btn {
  width: 100%;
  height: 82rpx;
  margin-bottom: 22rpx;
  border-radius: 33rpx;
  color: #041311;
  background: #00d8bf;
  font-size: 29rpx;
  font-weight: 900;
}
.hero-card,
.challenge-card,
.empty-card {
  padding: 28rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.08);
  border-radius: 30rpx;
  background: #ffffff;
  box-shadow: 0 18rpx 46rpx rgba(15, 23, 42, 0.06);
}
.hero-card,
.empty-card {
  margin-bottom: 22rpx;
}
.hero-title,
.empty-title {
  color: #07111f;
  font-size: 32rpx;
  font-weight: 900;
}
.hero-text,
.empty-text,
.challenge-meta {
  margin-top: 8rpx;
  color: #7b8aa0;
  font-size: 24rpx;
}
.list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}
.card-head {
  gap: 18rpx;
}
.mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 82rpx;
  height: 82rpx;
  border-radius: 28rpx;
  color: #008c7c;
  background: rgba(0, 216, 191, 0.14);
  font-size: 32rpx;
  font-weight: 900;
}
.main {
  flex: 1;
  min-width: 0;
}
.challenge-name {
  color: #07111f;
  font-size: 31rpx;
  font-weight: 900;
}
.desc {
  margin-top: 20rpx;
  color: #526174;
  font-size: 27rpx;
  line-height: 1.65;
}
.stats {
  flex-wrap: wrap;
  gap: 10rpx;
  margin-top: 20rpx;
}
.stats text {
  padding: 8rpx 14rpx;
  border-radius: 999rpx;
  color: #64748b;
  background: #f6f8fb;
  font-size: 23rpx;
  font-weight: 800;
}
.state-text {
  padding: 30rpx 0;
  color: #7b8aa0;
  font-size: 26rpx;
  text-align: center;
}
</style>
