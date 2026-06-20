<script setup lang="ts">
import { computed, ref } from "vue";
import { onLoad, onPullDownRefresh } from "@dcloudio/uni-app";
import { getUserAchievements } from "@/api/achievement";
import { follow, getFollowCounts, isFollowing, unfollow } from "@/api/follows";
import { getPosts } from "@/api/posts";
import { getUserById } from "@/api/users";
import { useAuthStore } from "@/stores/auth";
import type { AchievementVO } from "@/types/achievement";
import type { PostVO } from "@/types/post";
import type { UserVO } from "@/types/user";
import { toDisplayText } from "@/utils/content";

const authStore = useAuthStore();
const userId = ref<number | null>(null);
const user = ref<UserVO | null>(null);
const recentPosts = ref<PostVO[]>([]);
const achievements = ref<AchievementVO[]>([]);
const followerCount = ref(0);
const followingCount = ref(0);
const following = ref(false);
const loading = ref(false);
const followLoading = ref(false);

const isSelf = computed(() => !!user.value && authStore.user?.id === user.value.id);
const canFollow = computed(() => authStore.isLoggedIn && authStore.user?.role !== "GUEST" && !isSelf.value);
const campusLine = computed(() => {
  if (!user.value) return "校园资料待完善";
  return [user.value.college, user.value.major, user.value.grade].filter(Boolean).join(" / ") || "校园资料待完善";
});
const awardedAchievements = computed(() => achievements.value.filter((item) => item.awarded));

function formatTime(value?: string) {
  if (!value) return "刚刚";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "刚刚";
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${month}-${day}`;
}

function postTitle(post: PostVO) {
  return toDisplayText(post.title).trim() || (post.type === "QA" ? "问答帖" : "校园动态");
}

function postPreview(content: unknown) {
  const normalized = toDisplayText(content).replace(/\s+/g, " ").trim();
  return normalized.length > 90 ? `${normalized.slice(0, 90)}...` : normalized;
}

async function loadUser() {
  if (!userId.value) return;
  loading.value = true;
  try {
    const [profile, counts, posts, userAchievements, followState] = await Promise.all([
      getUserById(userId.value),
      getFollowCounts(userId.value).catch(() => ({ followers: 0, following: 0 })),
      getPosts({ scope: "SQUARE", authorId: userId.value, sort: "latest", limit: 6 }).catch(() => []),
      getUserAchievements(userId.value).catch(() => []),
      authStore.user?.id && authStore.user.id !== userId.value ? isFollowing(userId.value).catch(() => false) : false,
    ]);
    user.value = profile;
    followerCount.value = counts.followers;
    followingCount.value = counts.following;
    recentPosts.value = posts;
    achievements.value = userAchievements;
    following.value = followState;
  } catch (error) {
    user.value = null;
    uni.showToast({ title: error instanceof Error ? error.message : "用户主页加载失败", icon: "none" });
  } finally {
    loading.value = false;
    uni.stopPullDownRefresh();
  }
}

async function toggleFollow() {
  if (!user.value || followLoading.value) return;
  if (!canFollow.value) {
    uni.showToast({ title: "请先登录后关注", icon: "none" });
    return;
  }

  followLoading.value = true;
  const previous = following.value;
  const previousCount = followerCount.value;
  following.value = !previous;
  followerCount.value = Math.max(0, previousCount + (following.value ? 1 : -1));

  try {
    if (previous) {
      await unfollow(user.value.id);
      uni.showToast({ title: "已取消关注", icon: "none" });
    } else {
      await follow(user.value.id);
      uni.showToast({ title: "关注成功", icon: "success" });
    }
  } catch (error) {
    following.value = previous;
    followerCount.value = previousCount;
    uni.showToast({ title: error instanceof Error ? error.message : "关注操作失败", icon: "none" });
  } finally {
    followLoading.value = false;
  }
}

function openFollows(type: "followers" | "following") {
  if (!user.value) return;
  uni.navigateTo({ url: `/pages/user/follows/follows?id=${user.value.id}&type=${type}` });
}

function openPost(post: PostVO) {
  uni.navigateTo({ url: `/pages/post/detail?id=${post.id}` });
}

function goMessage() {
  if (!user.value) return;
  uni.reLaunch({ url: `/pages/messages/messages?peer=${user.value.id}` });
}

function goProfile() {
  uni.reLaunch({ url: "/pages/profile/profile" });
}

function goBack() {
  const pages = getCurrentPages();
  if (pages.length > 1) {
    uni.navigateBack();
  } else {
    uni.reLaunch({ url: "/pages/square/square" });
  }
}

onLoad((query) => {
  const id = Number(query?.id);
  if (!Number.isFinite(id) || id <= 0) {
    uni.showToast({ title: "用户参数错误", icon: "none" });
    return;
  }
  userId.value = id;
  void loadUser();
});

onPullDownRefresh(() => {
  void loadUser();
});
</script>

<template>
  <view class="page">
    <view class="topbar">
      <button class="nav-btn" @tap="goBack">返回</button>
      <text class="top-title">用户主页</text>
      <view class="spacer" />
    </view>

    <view v-if="loading && !user" class="state-card">加载中...</view>

    <template v-else-if="user">
      <view class="profile-card">
        <view class="profile-head">
          <view class="avatar">
            <image v-if="user.avatarUrl" :src="user.avatarUrl" mode="aspectFill" />
            <text v-else>{{ user.nickname?.slice(0, 1) || "青" }}</text>
          </view>
          <view class="identity">
            <text class="name">{{ user.nickname }}</text>
            <text class="meta">{{ campusLine }}</text>
          </view>
        </view>
        <text class="bio">{{ user.bio || "这个人还没有留下简介。" }}</text>

        <view class="stats">
          <button @tap="openFollows('followers')">
            <text class="stat-value">{{ followerCount }}</text>
            <text class="stat-label">粉丝</text>
          </button>
          <button @tap="openFollows('following')">
            <text class="stat-value">{{ followingCount }}</text>
            <text class="stat-label">关注</text>
          </button>
          <view>
            <text class="stat-value">{{ recentPosts.length }}</text>
            <text class="stat-label">近期动态</text>
          </view>
        </view>

        <view class="actions">
          <button v-if="isSelf" @tap="goProfile">编辑资料</button>
          <button v-else :loading="followLoading" @tap="toggleFollow">{{ following ? "已关注" : "关注" }}</button>
          <button v-if="!isSelf" class="ghost" @tap="goMessage">发私信</button>
        </view>
      </view>

      <view class="section-head">
        <text>成就</text>
        <text class="section-sub">{{ awardedAchievements.length }}/{{ achievements.length }}</text>
      </view>
      <view v-if="achievements.length" class="achievement-list">
        <view v-for="item in achievements.slice(0, 6)" :key="item.id" class="achievement" :class="{ locked: !item.awarded }">
          <text class="achievement-name">{{ item.name }}</text>
          <text class="achievement-desc">{{ item.description }}</text>
        </view>
      </view>
      <view v-else class="empty-card">暂无成就记录</view>

      <view class="section-head">
        <text>最近发布</text>
      </view>
      <view v-if="recentPosts.length" class="post-list">
        <view v-for="post in recentPosts" :key="post.id" class="post-card" @tap="openPost(post)">
          <text class="post-title">{{ postTitle(post) }}</text>
          <text class="post-content">{{ postPreview(post.content) }}</text>
          <text class="post-meta">{{ formatTime(post.createdAt) }} · 赞 {{ post.likeCount }} · 评 {{ post.commentCount }}</text>
        </view>
      </view>
      <view v-else class="empty-card">还没有发布内容</view>
    </template>

    <view v-else class="state-card">用户不存在或已被删除</view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  padding: 28rpx 28rpx 72rpx;
  background: #f6f8fb;
}

.topbar,
.profile-head,
.stats,
.actions,
.section-head {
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

.top-title,
.name,
.section-head text,
.post-title,
.achievement-name,
.stat-value,
.bio,
.meta,
.post-content,
.post-meta,
.achievement-desc,
.stat-label {
  display: block;
}

.top-title {
  color: #07111f;
  font-size: 34rpx;
  font-weight: 900;
}

.profile-card,
.post-card,
.empty-card,
.state-card,
.achievement {
  border: 2rpx solid rgba(15, 23, 42, 0.08);
  border-radius: 30rpx;
  background: #ffffff;
  box-shadow: 0 18rpx 46rpx rgba(15, 23, 42, 0.06);
}

.profile-card,
.post-card,
.empty-card,
.state-card,
.achievement {
  padding: 28rpx;
}

.profile-head {
  gap: 18rpx;
}

.avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 104rpx;
  height: 104rpx;
  border-radius: 38rpx;
  color: #008c7c;
  background: rgba(0, 216, 191, 0.14);
  font-size: 38rpx;
  font-weight: 900;
  overflow: hidden;
}

.avatar image {
  width: 100%;
  height: 100%;
}

.identity {
  flex: 1;
  min-width: 0;
}

.name {
  color: #07111f;
  font-size: 36rpx;
  font-weight: 900;
}

.meta,
.post-meta,
.achievement-desc,
.stat-label,
.section-sub {
  margin-top: 8rpx;
  color: #7b8aa0;
  font-size: 24rpx;
}

.bio {
  margin-top: 24rpx;
  color: #526174;
  font-size: 28rpx;
  line-height: 1.7;
}

.stats {
  gap: 14rpx;
  margin-top: 24rpx;
}

.stats button,
.stats view {
  flex: 1;
  padding: 18rpx 10rpx;
  border-radius: 24rpx;
  background: #f6f8fb;
  text-align: center;
}

.stat-value {
  color: #07111f;
  font-size: 32rpx;
  font-weight: 900;
}

.actions {
  gap: 16rpx;
  margin-top: 24rpx;
}

.actions button {
  flex: 1;
  height: 74rpx;
  border-radius: 28rpx;
  color: #041311;
  background: #00d8bf;
  font-size: 27rpx;
  font-weight: 900;
}

.actions .ghost {
  color: #008c7c;
  background: rgba(0, 216, 191, 0.12);
}

.section-head {
  justify-content: space-between;
  margin: 34rpx 0 18rpx;
}

.section-head text:first-child {
  color: #07111f;
  font-size: 32rpx;
  font-weight: 900;
}

.achievement-list,
.post-list {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
}

.achievement.locked {
  opacity: 0.58;
}

.achievement-name,
.post-title {
  color: #07111f;
  font-size: 30rpx;
  font-weight: 900;
  line-height: 1.4;
}

.post-content {
  margin-top: 10rpx;
  color: #526174;
  font-size: 26rpx;
  line-height: 1.6;
}

.empty-card,
.state-card {
  color: #7b8aa0;
  font-size: 27rpx;
  text-align: center;
}
</style>
