<script setup lang="ts">
withDefaults(
  defineProps<{
    name: string;
    active?: boolean;
    size?: number;
    color?: string;
  }>(),
  {
    active: false,
    size: 28,
    color: "",
  },
);
</script>

<template>
  <view
    class="app-icon"
    :class="[`icon-${name}`, { active }]"
    :style="{ width: `${size}px`, height: `${size}px`, color: color || (active ? '#005bc8' : '#283447') }"
  >
    <template v-if="name === 'home'">
      <view class="roof" />
      <view class="house" />
    </template>
    <template v-else-if="name === 'grid'">
      <view v-for="item in 4" :key="item" class="grid-cell" />
    </template>
    <template v-else-if="name === 'users'">
      <view class="user-head main" />
      <view class="user-body main" />
      <view class="user-head side" />
      <view class="user-body side" />
    </template>
    <template v-else-if="name === 'bot'">
      <view class="bot-head" />
      <view class="bot-eye left" />
      <view class="bot-eye right" />
      <view class="bot-mouth" />
      <view class="bot-ear left" />
      <view class="bot-ear right" />
      <view class="bot-neck" />
    </template>
    <template v-else-if="name === 'message'">
      <view class="message-box" />
      <view class="message-tail" />
    </template>
    <template v-else-if="name === 'profile'">
      <view class="profile-head" />
      <view class="profile-body" />
    </template>
    <template v-else-if="name === 'search'">
      <view class="search-circle" />
      <view class="search-line" />
    </template>
    <template v-else-if="name === 'mic'">
      <view class="mic-head" />
      <view class="mic-stem" />
      <view class="mic-base" />
    </template>
    <template v-else-if="name === 'calendar'">
      <view class="calendar-box" />
      <view class="calendar-line" />
      <view class="calendar-pin left" />
      <view class="calendar-pin right" />
      <view class="calendar-dot one" />
      <view class="calendar-dot two" />
    </template>
    <template v-else-if="name === 'resource' || name === 'book'">
      <view class="book-left" />
      <view class="book-right" />
      <view class="book-spine" />
    </template>
    <template v-else-if="name === 'admin'">
      <view v-for="item in 4" :key="item" class="admin-cell" />
    </template>
    <template v-else-if="name === 'more'">
      <view v-for="item in 3" :key="item" class="more-dot" />
    </template>
    <template v-else-if="name === 'heart'">
      <text class="glyph">♡</text>
    </template>
    <template v-else-if="name === 'bookmark'">
      <view class="bookmark" />
    </template>
    <template v-else-if="name === 'download'">
      <view class="download-line" />
      <view class="download-stem" />
      <view class="download-arrow" />
    </template>
    <template v-else-if="name === 'edit'">
      <view class="edit-box" />
      <view class="edit-pencil" />
    </template>
    <template v-else-if="name === 'file'">
      <view class="file-box" />
      <view class="file-fold" />
      <view class="file-line one" />
      <view class="file-line two" />
    </template>
    <template v-else-if="name === 'lock'">
      <view class="lock-hook" />
      <view class="lock-box" />
    </template>
    <template v-else-if="name === 'settings'">
      <text class="glyph">⚙</text>
    </template>
    <template v-else-if="name === 'arrow-up'">
      <view class="arrow-stem" />
      <view class="arrow-head" />
    </template>
    <template v-else-if="name === 'image'">
      <view class="image-box" />
      <view class="image-sun" />
      <view class="image-mountain" />
    </template>
    <template v-else-if="name === 'clock'">
      <view class="clock-face" />
      <view class="clock-hand hour" />
      <view class="clock-hand minute" />
    </template>
    <template v-else-if="name === 'bug'">
      <view class="bug-body" />
      <view class="bug-line" />
    </template>
    <template v-else-if="name === 'cap'">
      <view class="cap-top" />
      <view class="cap-base" />
      <view class="cap-tail" />
    </template>
    <template v-else>
      <view class="fallback" />
    </template>
  </view>
</template>

<style scoped>
.app-icon {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
}

.app-icon view {
  position: absolute;
  box-sizing: border-box;
  border-color: currentColor;
}

.roof {
  width: 54%;
  height: 54%;
  top: 10%;
  border-top: 3px solid currentColor;
  border-left: 3px solid currentColor;
  transform: rotate(45deg);
  border-radius: 2px;
}

.house {
  width: 56%;
  height: 48%;
  left: 22%;
  bottom: 14%;
  border: 3px solid currentColor;
  border-top: 0;
  border-radius: 2px;
}

.grid-cell,
.admin-cell {
  width: 27%;
  height: 27%;
  border: 3px solid currentColor;
  border-radius: 2px;
}

.grid-cell:nth-child(1),
.admin-cell:nth-child(1) {
  left: 15%;
  top: 15%;
}

.grid-cell:nth-child(2),
.admin-cell:nth-child(2) {
  right: 15%;
  top: 15%;
}

.grid-cell:nth-child(3),
.admin-cell:nth-child(3) {
  left: 15%;
  bottom: 15%;
}

.grid-cell:nth-child(4),
.admin-cell:nth-child(4) {
  right: 15%;
  bottom: 15%;
}

.user-head.main,
.profile-head {
  width: 28%;
  height: 28%;
  top: 18%;
  left: 36%;
  border: 3px solid currentColor;
  border-radius: 50%;
}

.user-body.main,
.profile-body {
  width: 58%;
  height: 26%;
  left: 21%;
  bottom: 14%;
  border: 3px solid currentColor;
  border-radius: 50% 50% 4px 4px;
  border-bottom-width: 3px;
}

.user-head.side {
  width: 22%;
  height: 22%;
  top: 25%;
  right: 10%;
  border: 3px solid currentColor;
  border-radius: 50%;
}

.user-body.side {
  width: 34%;
  height: 20%;
  right: 4%;
  bottom: 16%;
  border: 3px solid currentColor;
  border-left: 0;
  border-radius: 50% 50% 4px 4px;
}

.bot-head {
  width: 58%;
  height: 52%;
  left: 21%;
  top: 25%;
  border: 3px solid currentColor;
  border-radius: 6px;
}

.bot-eye {
  width: 7%;
  height: 7%;
  top: 47%;
  border-radius: 50%;
  background: currentColor;
}

.bot-eye.left {
  left: 39%;
}

.bot-eye.right {
  right: 39%;
}

.bot-mouth {
  width: 20%;
  height: 3px;
  left: 40%;
  bottom: 30%;
  background: currentColor;
  border-radius: 4px;
}

.bot-ear {
  width: 13%;
  height: 24%;
  top: 40%;
  border: 3px solid currentColor;
  border-radius: 4px;
}

.bot-ear.left {
  left: 8%;
}

.bot-ear.right {
  right: 8%;
}

.bot-neck {
  width: 18%;
  height: 12%;
  left: 41%;
  top: 15%;
  border-radius: 4px;
  background: currentColor;
}

.message-box {
  width: 72%;
  height: 58%;
  left: 14%;
  top: 17%;
  border: 3px solid currentColor;
  border-radius: 3px;
}

.message-tail {
  width: 18%;
  height: 18%;
  left: 22%;
  bottom: 13%;
  border-left: 3px solid currentColor;
  border-bottom: 3px solid currentColor;
  transform: skewY(-35deg);
}

.search-circle,
.clock-face {
  width: 55%;
  height: 55%;
  left: 14%;
  top: 12%;
  border: 3px solid currentColor;
  border-radius: 50%;
}

.search-line {
  width: 35%;
  height: 3px;
  right: 12%;
  bottom: 18%;
  background: currentColor;
  transform: rotate(45deg);
  border-radius: 4px;
}

.mic-head {
  width: 28%;
  height: 54%;
  top: 9%;
  left: 36%;
  border: 3px solid currentColor;
  border-radius: 20px;
}

.mic-stem {
  width: 48%;
  height: 33%;
  left: 26%;
  top: 42%;
  border: 3px solid currentColor;
  border-top: 0;
  border-radius: 0 0 18px 18px;
}

.mic-base {
  width: 42%;
  height: 3px;
  left: 29%;
  bottom: 10%;
  background: currentColor;
  border-radius: 4px;
}

.calendar-box {
  width: 68%;
  height: 64%;
  left: 16%;
  bottom: 12%;
  border: 3px solid currentColor;
  border-radius: 4px;
}

.calendar-line {
  width: 68%;
  height: 3px;
  left: 16%;
  top: 36%;
  background: currentColor;
}

.calendar-pin {
  width: 3px;
  height: 18%;
  top: 8%;
  background: currentColor;
}

.calendar-pin.left {
  left: 34%;
}

.calendar-pin.right {
  right: 34%;
}

.calendar-dot {
  width: 8%;
  height: 8%;
  top: 55%;
  border-radius: 50%;
  background: currentColor;
}

.calendar-dot.one {
  left: 34%;
}

.calendar-dot.two {
  right: 34%;
}

.book-left,
.book-right {
  width: 34%;
  height: 58%;
  top: 20%;
  border: 3px solid currentColor;
  border-radius: 4px;
}

.book-left {
  left: 15%;
  transform: skewY(8deg);
}

.book-right {
  right: 15%;
  transform: skewY(-8deg);
}

.book-spine {
  width: 3px;
  height: 58%;
  top: 20%;
  left: calc(50% - 1px);
  background: currentColor;
}

.more-dot {
  width: 14%;
  height: 14%;
  top: 43%;
  border-radius: 50%;
  background: currentColor;
}

.more-dot:nth-child(1) {
  left: 16%;
}

.more-dot:nth-child(2) {
  left: 43%;
}

.more-dot:nth-child(3) {
  right: 16%;
}

.glyph {
  color: currentColor;
  font-size: 1em;
  font-weight: 900;
  line-height: 1;
}

.bookmark {
  width: 48%;
  height: 68%;
  top: 14%;
  left: 26%;
  border: 3px solid currentColor;
  border-bottom-color: transparent;
  border-radius: 3px 3px 0 0;
}

.bookmark::after {
  content: "";
  position: absolute;
  left: 18%;
  bottom: -3px;
  width: 58%;
  height: 42%;
  border-left: 3px solid currentColor;
  border-bottom: 3px solid currentColor;
  transform: rotate(-45deg);
  background: transparent;
}

.download-line {
  width: 54%;
  height: 3px;
  left: 23%;
  bottom: 17%;
  background: currentColor;
}

.download-stem {
  width: 3px;
  height: 50%;
  top: 12%;
  left: calc(50% - 1px);
  background: currentColor;
}

.download-arrow {
  width: 24%;
  height: 24%;
  left: 38%;
  top: 39%;
  border-right: 3px solid currentColor;
  border-bottom: 3px solid currentColor;
  transform: rotate(45deg);
}

.edit-box,
.file-box {
  width: 62%;
  height: 62%;
  left: 16%;
  top: 22%;
  border: 3px solid currentColor;
  border-radius: 3px;
}

.edit-pencil {
  width: 45%;
  height: 3px;
  right: 8%;
  top: 28%;
  background: currentColor;
  transform: rotate(-45deg);
  border-radius: 4px;
}

.file-fold {
  width: 22%;
  height: 22%;
  right: 22%;
  top: 22%;
  border-left: 3px solid currentColor;
  border-bottom: 3px solid currentColor;
}

.file-line {
  height: 3px;
  left: 29%;
  background: currentColor;
  border-radius: 4px;
}

.file-line.one {
  width: 38%;
  top: 52%;
}

.file-line.two {
  width: 28%;
  top: 66%;
}

.lock-hook {
  width: 38%;
  height: 34%;
  left: 31%;
  top: 10%;
  border: 3px solid currentColor;
  border-bottom: 0;
  border-radius: 18px 18px 0 0;
}

.lock-box {
  width: 62%;
  height: 48%;
  left: 19%;
  bottom: 13%;
  border: 3px solid currentColor;
  border-radius: 4px;
}

.arrow-stem {
  width: 4px;
  height: 56%;
  left: calc(50% - 2px);
  bottom: 14%;
  background: currentColor;
  border-radius: 4px;
}

.arrow-head {
  width: 36%;
  height: 36%;
  top: 16%;
  left: 32%;
  border-left: 4px solid currentColor;
  border-top: 4px solid currentColor;
  transform: rotate(45deg);
}

.image-box {
  width: 70%;
  height: 58%;
  left: 15%;
  top: 22%;
  border: 3px solid currentColor;
  border-radius: 4px;
}

.image-sun {
  width: 11%;
  height: 11%;
  right: 28%;
  top: 34%;
  border-radius: 50%;
  background: currentColor;
}

.image-mountain {
  width: 35%;
  height: 35%;
  left: 25%;
  bottom: 21%;
  border-left: 3px solid currentColor;
  border-top: 3px solid currentColor;
  transform: rotate(45deg);
}

.clock-hand.hour {
  width: 3px;
  height: 24%;
  left: 50%;
  top: 30%;
  background: currentColor;
}

.clock-hand.minute {
  width: 24%;
  height: 3px;
  left: 49%;
  top: 52%;
  background: currentColor;
  transform: rotate(35deg);
  transform-origin: left center;
}

.bug-body {
  width: 54%;
  height: 54%;
  left: 23%;
  top: 24%;
  border: 3px solid currentColor;
  border-radius: 45%;
}

.bug-line {
  width: 3px;
  height: 54%;
  top: 24%;
  left: 50%;
  background: currentColor;
}

.cap-top {
  width: 62%;
  height: 34%;
  left: 19%;
  top: 24%;
  border: 3px solid currentColor;
  transform: rotate(30deg) skewX(-28deg);
}

.cap-base {
  width: 42%;
  height: 18%;
  left: 29%;
  bottom: 25%;
  border: 3px solid currentColor;
  border-top: 0;
  border-radius: 0 0 20px 20px;
}

.cap-tail {
  width: 3px;
  height: 28%;
  right: 24%;
  top: 44%;
  background: currentColor;
}

.fallback {
  width: 56%;
  height: 56%;
  border: 3px solid currentColor;
  border-radius: 50%;
}
</style>
