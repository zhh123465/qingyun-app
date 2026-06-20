<script setup lang="ts">
import { onShow } from "@dcloudio/uni-app";

const modules = [
  {
    title: "广场讨论",
    text: "浏览校园帖子、问答和热门话题。",
    mark: "聊",
  },
  {
    title: "学习圈",
    text: "按课程、兴趣和项目沉淀长期交流。",
    mark: "学",
  },
  {
    title: "资源协作",
    text: "上传、检索和下载可复用学习资料。",
    mark: "资",
  },
];

function goLogin() {
  uni.navigateTo({ url: "/pages/login/login" });
}

function goSquare() {
  uni.reLaunch({ url: "/pages/square/square" });
}

onShow(() => {
  const token = uni.getStorageSync("token");
  if (token) {
    uni.reLaunch({ url: "/pages/square/square" });
  }
});
</script>

<template>
  <view class="page">
    <view class="nav">
      <view class="brand">
        <image class="brand-logo" src="/static/logo.png" mode="aspectFill" />
        <text class="brand-name">青云阁</text>
      </view>
      <button class="login-link" @click="goLogin">登录</button>
    </view>

    <view class="hero">
      <view class="pill">青云阁社区</view>
      <text class="headline">校园讨论、学习圈与资源协作都在这里</text>
      <text class="subtitle">
        从广场交流到打卡挑战，从资料共享到 AI 辅助学习，青云阁帮你把校园里的信息流整理成可参与、可沉淀的社区体验。
      </text>
      <view class="actions">
        <button class="primary-btn" @click="goLogin">加入社区</button>
        <button class="secondary-btn" @click="goSquare">进入广场</button>
      </view>
    </view>

    <image class="showcase" src="/static/hero_workspace.png" mode="widthFix" />

    <view class="feature-list">
      <view v-for="item in modules" :key="item.title" class="feature-card">
        <view class="feature-icon">
          <text>{{ item.mark }}</text>
        </view>
        <view class="feature-copy">
          <text class="feature-title">{{ item.title }}</text>
          <text class="feature-text">{{ item.text }}</text>
        </view>
      </view>
    </view>

    <view class="topic-card">
      <image class="topic-image" src="/static/abstract_network.png" mode="aspectFill" />
      <view class="topic-copy">
        <text class="topic-tag">学术探索</text>
        <text class="topic-title">建立属于你的校园学习讨论圈</text>
        <text class="topic-text">按课程、兴趣和项目创建板块，邀请同伴一起交流学习、沉淀知识。</text>
      </view>
    </view>
  </view>
</template>

<style scoped>
.page {
  min-height: 100vh;
  padding: 56rpx 32rpx 72rpx;
  background:
    radial-gradient(circle at 18% 8%, rgba(0, 216, 191, 0.16), transparent 30%),
    linear-gradient(180deg, #ffffff 0%, #f6f8fb 100%);
}

.nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 64rpx;
}

.brand {
  display: flex;
  align-items: center;
  gap: 18rpx;
}

.brand-logo {
  width: 72rpx;
  height: 72rpx;
  border-radius: 22rpx;
}

.brand-name {
  font-size: 38rpx;
  font-weight: 800;
  color: #07111f;
}

.login-link {
  height: 68rpx;
  padding: 0 28rpx;
  border-radius: 34rpx;
  color: #00a692;
  font-size: 28rpx;
  font-weight: 700;
  background: rgba(0, 216, 191, 0.1);
}

.hero {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.pill {
  margin-bottom: 24rpx;
  padding: 12rpx 20rpx;
  border-radius: 20rpx;
  color: #008c7c;
  background: rgba(0, 216, 191, 0.14);
  font-size: 24rpx;
  font-weight: 700;
}

.headline {
  color: #07111f;
  font-size: 58rpx;
  font-weight: 900;
  line-height: 1.14;
}

.subtitle {
  margin-top: 28rpx;
  color: #475569;
  font-size: 30rpx;
  line-height: 1.75;
}

.actions {
  display: flex;
  gap: 20rpx;
  margin-top: 40rpx;
}

.primary-btn,
.secondary-btn {
  height: 88rpx;
  padding: 0 34rpx;
  border-radius: 44rpx;
  font-size: 30rpx;
  font-weight: 800;
}

.primary-btn {
  color: #041311;
  background: #00d8bf;
  box-shadow: 0 18rpx 42rpx rgba(0, 191, 168, 0.22);
}

.secondary-btn {
  color: #334155;
  background: #ffffff;
  border: 2rpx solid rgba(15, 23, 42, 0.08);
}

.showcase {
  width: 100%;
  margin: 56rpx 0 36rpx;
  border-radius: 32rpx;
  box-shadow: 0 26rpx 70rpx rgba(15, 23, 42, 0.12);
}

.feature-list {
  display: flex;
  flex-direction: column;
  gap: 22rpx;
}

.feature-card,
.topic-card {
  border: 2rpx solid rgba(15, 23, 42, 0.08);
  border-radius: 28rpx;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 18rpx 46rpx rgba(15, 23, 42, 0.06);
}

.feature-card {
  display: flex;
  gap: 22rpx;
  padding: 28rpx;
}

.feature-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 72rpx;
  height: 72rpx;
  flex: 0 0 72rpx;
  border-radius: 22rpx;
  color: #008c7c;
  background: rgba(0, 216, 191, 0.14);
  font-size: 28rpx;
  font-weight: 900;
}

.feature-copy {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.feature-title {
  color: #07111f;
  font-size: 32rpx;
  font-weight: 800;
}

.feature-text {
  color: #64748b;
  font-size: 27rpx;
  line-height: 1.55;
}

.topic-card {
  margin-top: 28rpx;
  overflow: hidden;
}

.topic-image {
  width: 100%;
  height: 260rpx;
}

.topic-copy {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  padding: 28rpx;
}

.topic-tag {
  align-self: flex-start;
  padding: 8rpx 16rpx;
  border-radius: 16rpx;
  color: #7b61ff;
  background: rgba(123, 97, 255, 0.12);
  font-size: 24rpx;
  font-weight: 800;
}

.topic-title {
  color: #07111f;
  font-size: 34rpx;
  font-weight: 900;
  line-height: 1.35;
}

.topic-text {
  color: #64748b;
  font-size: 27rpx;
  line-height: 1.6;
}
</style>
