<script setup lang="ts">
import { computed, ref } from "vue";
import { onLoad, onPullDownRefresh } from "@dcloudio/uni-app";
import AppIcon from "@/components/AppIcon.vue";
import AppTabBar from "@/components/AppTabBar.vue";
import AppTopBar from "@/components/AppTopBar.vue";
import { getFavorites, getMyProfile, updateProfile } from "@/api/users";
import { useAuthStore } from "@/stores/auth";
import type { FavoriteVO, UserVO } from "@/types/user";

const authStore = useAuthStore();
const profile = ref<UserVO | null>(authStore.user as UserVO | null);
const favorites = ref<FavoriteVO[]>([]);
const loading = ref(false);
const saving = ref(false);
const editing = ref(false);
const form = ref({
  nickname: "",
  bio: "",
  college: "",
  major: "",
  grade: "",
});

const isGuest = computed(() => authStore.user?.role === "GUEST" || authStore.token === "GUEST_TOKEN");

const stats = computed(() => [
  { value: favorites.value.length || 0, label: "动态" },
  { value: profile.value?.role === "GUEST" ? "0" : "1.2k", label: "粉丝" },
  { value: profile.value?.role === "GUEST" ? "0" : "350", label: "关注" },
]);

const menus = [
  { key: "posts", label: "我的发布", icon: "grid", tone: "blue" },
  { key: "favorites", label: "收藏资源", icon: "bookmark", tone: "purple" },
  { key: "privacy", label: "隐私设置", icon: "lock", tone: "orange" },
  { key: "settings", label: "系统设置", icon: "settings", tone: "gray" },
] as const;

function syncForm(user: UserVO | null) {
  form.value = {
    nickname: user?.nickname || "",
    bio: user?.bio || "",
    college: user?.college || "",
    major: user?.major || "",
    grade: user?.grade || "",
  };
}

async function loadProfile() {
  if (isGuest.value) {
    profile.value = authStore.user as UserVO | null;
    syncForm(profile.value);
    favorites.value = [];
    uni.stopPullDownRefresh();
    return;
  }

  loading.value = true;
  try {
    const [user, favoriteList] = await Promise.all([getMyProfile(), getFavorites({ limit: 8 })]);
    profile.value = user;
    authStore.setUser(user as Parameters<typeof authStore.setUser>[0]);
    syncForm(user);
    favorites.value = favoriteList;
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "个人信息加载失败", icon: "none" });
  } finally {
    loading.value = false;
    uni.stopPullDownRefresh();
  }
}

async function saveProfile() {
  if (!form.value.nickname.trim()) {
    uni.showToast({ title: "昵称不能为空", icon: "none" });
    return;
  }

  saving.value = true;
  try {
    const user = await updateProfile({
      nickname: form.value.nickname.trim(),
      bio: form.value.bio.trim(),
      college: form.value.college.trim(),
      major: form.value.major.trim(),
      grade: form.value.grade.trim(),
    });
    profile.value = user;
    authStore.setUser(user as Parameters<typeof authStore.setUser>[0]);
    editing.value = false;
    uni.showToast({ title: "已保存", icon: "success" });
  } catch (error) {
    uni.showToast({ title: error instanceof Error ? error.message : "保存失败", icon: "none" });
  } finally {
    saving.value = false;
  }
}

function logout() {
  authStore.logout();
  uni.reLaunch({ url: "/pages/login/login" });
}

function goLogin() {
  uni.reLaunch({ url: "/pages/login/login" });
}

function handleMenu(key: string) {
  if (key === "favorites") {
    uni.navigateTo({ url: "/pages/resources/resources" });
    return;
  }
  if (key === "settings") {
    if (isGuest.value) {
      goLogin();
      return;
    }
    editing.value = !editing.value;
    return;
  }
  if (key === "posts") {
    uni.showToast({ title: "我的发布将在后续列表页展示", icon: "none" });
    return;
  }
  uni.showToast({ title: "功能建设中", icon: "none" });
}

onLoad(() => {
  void loadProfile();
});

onPullDownRefresh(() => {
  void loadProfile();
});
</script>

<template>
  <view class="shell">
    <AppTopBar title="Campus Square" home-target="/pages/square/square" />

    <view class="page">
      <view class="identity">
        <view class="avatar-ring">
          <view class="avatar">
            <image v-if="profile?.avatarUrl" :src="profile.avatarUrl" mode="aspectFill" />
            <text v-else>{{ profile?.nickname?.slice(0, 1) || "青" }}</text>
          </view>
        </view>
        <text class="name">{{ profile?.nickname || "未登录用户" }}</text>
        <text class="student-id">Student ID: {{ profile?.studentNo || profile?.id || "Guest" }}</text>
        <text class="bio">{{ profile?.bio || profile?.major || "还没有填写个人简介。" }}</text>
      </view>

      <view class="stats-card">
        <view v-for="(item, index) in stats" :key="item.label" class="stat-item">
          <text class="stat-value">{{ item.value }}</text>
          <text class="stat-label">{{ item.label }}</text>
          <view v-if="index < stats.length - 1" class="stat-line" />
        </view>
      </view>

      <view class="menu-card">
        <button v-for="item in menus" :key="item.key" class="menu-item" @tap="handleMenu(item.key)">
          <view class="menu-icon" :class="item.tone">
            <AppIcon :name="item.icon" :size="31" />
          </view>
          <text>{{ item.label }}</text>
          <view class="chevron" />
        </button>
      </view>

      <view v-if="editing" class="form-card">
        <input v-model="form.nickname" placeholder="昵称" />
        <input v-model="form.college" placeholder="学院" />
        <input v-model="form.major" placeholder="专业" />
        <input v-model="form.grade" placeholder="年级" />
        <textarea v-model="form.bio" placeholder="个人简介" />
        <button :loading="saving" @tap="saveProfile">保存资料</button>
      </view>

      <button v-if="isGuest" class="login-btn" @tap="goLogin">登录账号</button>
      <button v-else class="logout-btn" @tap="logout">退出登录</button>

      <view v-if="loading" class="state-text">加载中...</view>
    </view>

    <AppTabBar active="profile" />
  </view>
</template>

<style scoped>
.shell {
  min-height: 100vh;
  background: #f7f7fb;
}

.page {
  min-height: 100vh;
  padding: 58rpx 36rpx 132rpx;
}

.identity {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.avatar-ring {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 184rpx;
  height: 184rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #d8d2ff 0%, #ffffff 52%, #ffd6d2 100%);
}

.avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 160rpx;
  height: 160rpx;
  overflow: hidden;
  border: 8rpx solid #ffffff;
  border-radius: 50%;
  background: #eaf2ff;
  color: #005bc8;
  font-size: 54rpx;
  font-weight: 900;
}

.avatar image {
  width: 100%;
  height: 100%;
}

.name,
.student-id,
.bio,
.stat-value,
.stat-label,
.menu-item text {
  display: block;
}

.name {
  margin-top: 36rpx;
  color: #151820;
  font-size: 52rpx;
  font-weight: 900;
  line-height: 1.1;
}

.student-id {
  margin-top: 14rpx;
  padding: 8rpx 26rpx;
  border-radius: 28rpx;
  background: #e2e2e8;
  color: #283447;
  font-size: 25rpx;
  font-weight: 500;
}

.bio {
  max-width: 520rpx;
  margin-top: 16rpx;
  color: #737b8d;
  font-size: 24rpx;
  line-height: 1.5;
}

.stats-card {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: 46rpx;
  padding: 34rpx 0;
  border-radius: 72rpx;
  background: #ffffff;
  box-shadow: 0 18rpx 44rpx rgba(34, 43, 68, 0.06);
}

.stat-item {
  position: relative;
  text-align: center;
}

.stat-value {
  color: #005bc8;
  font-size: 40rpx;
  font-weight: 900;
}

.stat-label {
  margin-top: 8rpx;
  color: #283447;
  font-size: 24rpx;
  font-weight: 900;
}

.stat-line {
  position: absolute;
  top: 12rpx;
  right: 0;
  width: 1rpx;
  height: 72rpx;
  background: #e3e5ec;
}

.menu-card,
.form-card {
  margin-top: 48rpx;
  overflow: hidden;
  border-radius: 42rpx;
  background: #ffffff;
  box-shadow: 0 18rpx 44rpx rgba(34, 43, 68, 0.06);
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 28rpx;
  height: 132rpx;
  padding: 0 30rpx;
  border-bottom: 1rpx solid #e4e5ec;
  color: #151820;
  text-align: left;
}

.menu-item:last-child {
  border-bottom: 0;
}

.menu-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 70rpx;
  height: 70rpx;
  flex: 0 0 70rpx;
  border-radius: 50%;
}

.menu-icon.blue {
  color: #005bc8;
  background: #eaf2ff;
}

.menu-icon.purple {
  color: #4b43d8;
  background: #f1efff;
}

.menu-icon.orange {
  color: #a83c08;
  background: #fff0ea;
}

.menu-icon.gray {
  color: #394150;
  background: #e6e7ec;
}

.menu-item text {
  flex: 1;
  min-width: 0;
  font-size: 31rpx;
  font-weight: 500;
}

.chevron {
  width: 18rpx;
  height: 18rpx;
  border-top: 4rpx solid #c6cad6;
  border-right: 4rpx solid #c6cad6;
  transform: rotate(45deg);
}

.form-card {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  padding: 28rpx;
}

.form-card input,
.form-card textarea {
  width: 100%;
  border-radius: 22rpx;
  background: #f0f0f6;
  color: #151820;
  font-size: 27rpx;
}

.form-card input {
  height: 74rpx;
  padding: 0 22rpx;
}

.form-card textarea {
  height: 140rpx;
  padding: 20rpx 22rpx;
}

.form-card button {
  height: 74rpx;
  border-radius: 26rpx;
  background: #005bc8;
  color: #ffffff;
  font-size: 27rpx;
  font-weight: 900;
}

.logout-btn,
.login-btn {
  height: 72rpx;
  margin: 48rpx auto 0;
  color: #c81722;
  font-size: 27rpx;
  font-weight: 500;
}

.login-btn {
  color: #005bc8;
}

.state-text {
  padding: 28rpx 0;
  color: #737b8d;
  font-size: 25rpx;
  text-align: center;
}
</style>
