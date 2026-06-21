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

const isGuest = computed(() => !authStore.token || authStore.user?.role === "GUEST" || authStore.token === "GUEST_TOKEN");

const stats = computed(() => [
  { value: favorites.value.length || 0, label: "动态" },
  { value: isGuest.value ? "0" : "1.2k", label: "粉丝" },
  { value: isGuest.value ? "0" : "350", label: "关注" },
]);

const roleLabel = computed(() => {
  const role = profile.value?.role;
  if (role === "SUPER_ADMIN") return "超级管理员";
  if (role === "ADMIN") return "管理员";
  if (role === "TEACHER") return "教师";
  if (role === "GUEST") return "游客";
  return "学生";
});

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
    <AppTopBar title="个人" home-target="/pages/square/square" />

    <view class="page">
      <view class="identity">
        <view class="avatar-ring">
          <view class="avatar">
            <image v-if="profile?.avatarUrl" :src="profile.avatarUrl" mode="aspectFill" />
            <text v-else>{{ profile?.nickname?.slice(0, 1) || "青" }}</text>
          </view>
        </view>
        <text class="name">{{ profile?.nickname || "未登录用户" }}</text>
        <text class="student-id">学号：{{ profile?.studentNo || profile?.id || "Guest" }}</text>
        <text class="role-pill">{{ roleLabel }}</text>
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

      <button v-if="isGuest" class="account-btn login-btn" @tap="goLogin">登录账号</button>
      <button v-else class="account-btn logout-btn" @tap="logout">退出登录</button>

      <view v-if="loading" class="state-text">加载中...</view>
    </view>

    <AppTabBar active="profile" />
  </view>
</template>

<style scoped>
.shell {
  min-height: 100vh;
  background: #faf9fe;
}

.page {
  min-height: 100vh;
  padding: 64rpx 40rpx 152rpx;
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
  width: 256rpx;
  height: 256rpx;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 8rpx 60rpx rgba(0, 0, 0, 0.08);
}

.avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 240rpx;
  height: 240rpx;
  overflow: hidden;
  border: 8rpx solid #ffffff;
  border-radius: 50%;
  background: #eaf2ff;
  color: #0058bc;
  font-size: 54rpx;
  font-weight: 900;
}

.avatar image {
  width: 100%;
  height: 100%;
}

.name,
.student-id,
.role-pill,
.bio,
.stat-value,
.stat-label,
.menu-item text {
  display: block;
}

.name {
  margin-top: 32rpx;
  color: #1a1b1f;
  font-size: 56rpx;
  font-weight: 600;
  letter-spacing: -1.12rpx;
  line-height: 68rpx;
}

.student-id {
  margin-top: 0;
  padding: 8rpx 24rpx;
  border-radius: 999rpx;
  background: #e3e2e7;
  color: #414755;
  font-size: 24rpx;
  font-weight: 500;
  line-height: 36rpx;
}

.role-pill {
  margin-top: 12rpx;
  color: #8a91a2;
  font-size: 22rpx;
  font-weight: 700;
  letter-spacing: 1rpx;
}

.bio {
  max-width: 520rpx;
  margin-top: 16rpx;
  color: #414755;
  font-size: 24rpx;
  line-height: 1.5;
}

.stats-card {
  display: flex;
  align-items: center;
  margin-top: 48rpx;
  padding: 42rpx 0;
  border-radius: 48rpx;
  background: #ffffff;
  box-shadow: 0 8rpx 60rpx rgba(0, 0, 0, 0.03);
}

.stat-item {
  position: relative;
  width: 33.3333%;
  flex: 0 0 33.3333%;
  text-align: center;
}

.stat-value {
  color: #1a1b1f;
  font-size: 40rpx;
  font-weight: 600;
}

.stat-label {
  margin-top: 8rpx;
  color: #414755;
  font-size: 22rpx;
  font-weight: 500;
}

.stat-line {
  position: absolute;
  top: 12rpx;
  right: 0;
  width: 1rpx;
  height: 72rpx;
  background: rgba(193, 198, 215, 0.3);
}

.menu-card,
.form-card {
  margin-top: 48rpx;
  overflow: hidden;
  border: 1rpx solid rgba(193, 198, 215, 0.3);
  border-radius: 48rpx;
  background: #ffffff;
  box-shadow: 0 8rpx 60rpx rgba(0, 0, 0, 0.03);
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 28rpx;
  width: 100%;
  height: 132rpx;
  padding: 0 32rpx;
  border-bottom: 1rpx solid rgba(193, 198, 215, 0.3);
  color: #1a1b1f;
  background-color: #ffffff !important;
  text-align: left;
}

.menu-item:last-child {
  border-bottom: 0;
}

.menu-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 68rpx;
  height: 68rpx;
  flex: 0 0 68rpx;
  border-radius: 50%;
}

.menu-icon.blue {
  color: #0058bc;
  background-color: rgba(216, 226, 255, 0.3);
}

.menu-icon.purple {
  color: #4b43d8;
  background-color: rgba(226, 223, 255, 0.3);
}

.menu-icon.orange {
  color: #a83c08;
  background-color: rgba(255, 219, 204, 0.3);
}

.menu-icon.gray {
  color: #394150;
  background-color: #e3e2e7;
}

.menu-item text {
  flex: 1;
  min-width: 0;
  font-size: 32rpx;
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
  background: #f4f3f8;
  color: #1a1b1f;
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
  background-color: #0058bc !important;
  color: #ffffff;
  font-size: 27rpx;
  font-weight: 900;
}

.account-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 160rpx;
  height: 72rpx;
  margin: 48rpx auto 0;
  font-size: 27rpx;
  font-weight: 700;
}

.logout-btn {
  color: #c81722;
}

.login-btn {
  color: #0058bc;
}

.state-text {
  padding: 28rpx 0;
  color: #737b8d;
  font-size: 25rpx;
  text-align: center;
}
</style>
