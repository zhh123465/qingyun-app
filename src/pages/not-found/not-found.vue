<script setup lang="ts">
function goHome() {
  uni.reLaunch({ url: "/pages/index/index" });
}
function goSquare() {
  uni.reLaunch({ url: "/pages/square/square" });
}
</script>
<template>
  <view class="page">
    <text class="code">404</text>
    <text class="title">页面不存在</text>
    <text class="desc">当前路径没有对应的小程序页面。</text>
    <button @tap="goSquare">回到广场</button>
    <button class="ghost" @tap="goHome">回到首页</button>
  </view>
</template>
<style scoped>
.page{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18rpx;padding:40rpx;background:#f6f8fb}.code{color:#00a692;font-size:88rpx;font-weight:900}.title{color:#07111f;font-size:38rpx;font-weight:900}.desc{color:#64748b;font-size:26rpx}button{width:320rpx;height:82rpx;border-radius:41rpx;background:#00d8bf;color:#041311;font-size:29rpx;font-weight:900}.ghost{background:#eef2f7;color:#475569}
</style>
