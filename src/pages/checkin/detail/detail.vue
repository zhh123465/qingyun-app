<script setup lang="ts">
import { computed, ref } from "vue";
import { onLoad, onPullDownRefresh } from "@dcloudio/uni-app";
import { checkin, getChallengeById, getLeaderboard, getRecords, shareCheckinRecord } from "@/api/checkin";
import { useAuthStore } from "@/stores/auth";
import type { CheckinChallengeVO, CheckinRecordVO, LeaderboardEntry } from "@/types/checkin";

const authStore = useAuthStore();
const challengeId = ref<number | null>(null);
const challenge = ref<CheckinChallengeVO | null>(null);
const records = ref<CheckinRecordVO[]>([]);
const leaderboard = ref<LeaderboardEntry[]>([]);
const content = ref("");
const loading = ref(false);
const submitting = ref(false);

const canCheckin = computed(() => authStore.isLoggedIn && authStore.user?.role !== "GUEST");
const isActive = computed(() => {
  if (!challenge.value) return false;
  const today = new Date().toISOString().split("T")[0];
  return challenge.value.startDate <= today && challenge.value.endDate >= today;
});

async function loadDetail() {
  if (!challengeId.value) return;
  loading.value = true;
  try {
    const [detail, recordList, rankList] = await Promise.all([
      getChallengeById(challengeId.value),
      getRecords(challengeId.value, undefined, 20).catch(() => []),
      getLeaderboard(challengeId.value).catch(() => []),
    ]);
    challenge.value = detail;
    records.value = recordList;
    leaderboard.value = rankList;
  } catch (error) {
    challenge.value = null;
    uni.showToast({ title: error instanceof Error ? error.message : "挑战加载失败", icon: "none" });
  } finally {
    loading.value = false;
    uni.stopPullDownRefresh();
  }
}

async function submitCheckin() {
  if (!challenge.value || submitting.value) return;
  if (!canCheckin.value) {
    uni.showToast({ title: "请先登录后打卡", icon: "none" });
    return;
  }
  if (!isActive.value) {
    uni.showToast({ title: "挑战不在进行期", icon: "none" });
    return;
  }
  submitting.value = true;
  try {
    await checkin(challenge.value.id, { content: content.value.trim() || undefined });
    content.value = "";
    uni.showToast({ title: "打卡成功", icon: "success" });
    void loadDetail();
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "打卡失败", icon: "none" });
  } finally {
    submitting.value = false;
  }
}

async function shareRecord(record: CheckinRecordVO) {
  try {
    const result = await shareCheckinRecord(record.id);
    uni.navigateTo({ url: `/pages/post/detail?id=${result.postId}` });
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "分享失败", icon: "none" });
  }
}

function goBack() {
  const pages = getCurrentPages();
  if (pages.length > 1) {
    uni.navigateBack();
  } else {
    uni.reLaunch({ url: "/pages/checkin/checkin" });
  }
}

onLoad((query) => {
  const id = Number(query?.id);
  if (!Number.isFinite(id) || id <= 0) {
    uni.showToast({ title: "挑战参数错误", icon: "none" });
    return;
  }
  challengeId.value = id;
  void loadDetail();
});

onPullDownRefresh(() => {
  void loadDetail();
});
</script>

<template>
  <view class="page">
    <view class="topbar">
      <button class="nav-btn" @tap="goBack">返回</button>
      <text class="top-title">挑战详情</text>
      <view class="spacer" />
    </view>

    <view v-if="loading && !challenge" class="state-card">加载中...</view>

    <template v-else-if="challenge">
      <view class="hero-card">
        <text class="name">{{ challenge.name }}</text>
        <text class="desc">{{ challenge.description || "这个挑战还没有填写说明。" }}</text>
        <view class="stats">
          <text>{{ challenge.startDate }} ~ {{ challenge.endDate }}</text>
          <text>{{ challenge.memberCount }} 人参与</text>
          <text>累计 {{ challenge.myTotalDays || 0 }} 天</text>
          <text>连续 {{ challenge.myConsecutiveDays || 0 }} 天</text>
        </view>
      </view>

      <view class="check-card">
        <text class="section-title">{{ isActive ? "今日打卡" : "挑战未进行" }}</text>
        <textarea v-model="content" placeholder="记录今天的学习或习惯进度" maxlength="1000" />
        <button :loading="submitting" :disabled="submitting || !isActive" @tap="submitCheckin">
          {{ submitting ? "提交中..." : "提交打卡" }}
        </button>
      </view>

      <view class="section-head">
        <text>排行榜</text>
      </view>
      <view v-if="leaderboard.length" class="rank-list">
        <view v-for="(entry, index) in leaderboard" :key="entry.userId" class="rank-row">
          <text class="rank-index">{{ index + 1 }}</text>
          <text class="rank-name">{{ entry.userName }}</text>
          <text class="rank-days">{{ entry.totalDays }} 天</text>
        </view>
      </view>
      <view v-else class="empty-card">暂无排行榜</view>

      <view class="section-head">
        <text>最近打卡</text>
      </view>
      <view v-if="records.length" class="record-list">
        <view v-for="record in records" :key="record.id" class="record-card">
          <view class="record-head">
            <text class="record-user">{{ record.user?.nickname || "未知用户" }}</text>
            <text class="record-date">{{ record.checkinDate }}</text>
          </view>
          <text class="record-content">{{ record.content || "完成今日打卡" }}</text>
          <button v-if="record.userId === authStore.user?.id" @tap="shareRecord(record)">分享到广场</button>
        </view>
      </view>
      <view v-else class="empty-card">暂无打卡记录</view>
    </template>

    <view v-else class="state-card">挑战不存在或已被删除</view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  padding: 28rpx 28rpx 72rpx;
  background: #f6f8fb;
}
.topbar,
.stats,
.record-head,
.rank-row {
  display: flex;
  align-items: center;
}
.topbar {
  justify-content: space-between;
  margin-bottom: 24rpx;
}
.nav-btn,
.spacer {
  width: 110rpx;
}
.nav-btn {
  height: 62rpx;
  border-radius: 31rpx;
  color: #008c7c;
  background: rgba(0, 216, 191, 0.12);
  font-size: 26rpx;
  font-weight: 800;
}
.top-title {
  color: #07111f;
  font-size: 34rpx;
  font-weight: 900;
}
.hero-card,
.check-card,
.record-card,
.empty-card,
.state-card,
.rank-list {
  padding: 28rpx;
  border: 2rpx solid rgba(15, 23, 42, 0.08);
  border-radius: 30rpx;
  background: #ffffff;
  box-shadow: 0 18rpx 46rpx rgba(15, 23, 42, 0.06);
}
.hero-card,
.check-card,
.empty-card,
.rank-list {
  margin-bottom: 22rpx;
}
.name,
.desc,
.section-title,
.section-head text,
.record-user,
.record-date,
.record-content {
  display: block;
}
.name,
.section-title,
.section-head text {
  color: #07111f;
  font-size: 32rpx;
  font-weight: 900;
}
.desc {
  margin-top: 14rpx;
  color: #526174;
  font-size: 28rpx;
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
.check-card textarea {
  box-sizing: border-box;
  width: 100%;
  min-height: 160rpx;
  margin-top: 18rpx;
  padding: 20rpx;
  border-radius: 24rpx;
  background: #f8fafc;
  font-size: 28rpx;
}
.check-card button,
.record-card button {
  height: 74rpx;
  margin-top: 18rpx;
  border-radius: 28rpx;
  color: #041311;
  background: #00d8bf;
  font-size: 27rpx;
  font-weight: 900;
}
.section-head {
  margin: 30rpx 0 18rpx;
}
.rank-row {
  justify-content: space-between;
  padding: 18rpx 0;
  border-bottom: 2rpx solid rgba(15, 23, 42, 0.06);
}
.rank-row:last-child {
  border-bottom: 0;
}
.rank-index {
  width: 56rpx;
  color: #008c7c;
  font-weight: 900;
}
.rank-name {
  flex: 1;
  color: #07111f;
  font-weight: 800;
}
.rank-days,
.record-date {
  color: #7b8aa0;
  font-size: 24rpx;
}
.record-list {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}
.record-head {
  justify-content: space-between;
  gap: 16rpx;
}
.record-user {
  color: #07111f;
  font-size: 28rpx;
  font-weight: 900;
}
.record-content {
  margin-top: 12rpx;
  color: #526174;
  font-size: 27rpx;
  line-height: 1.65;
}
.empty-card,
.state-card {
  color: #7b8aa0;
  font-size: 27rpx;
  text-align: center;
}
</style>
