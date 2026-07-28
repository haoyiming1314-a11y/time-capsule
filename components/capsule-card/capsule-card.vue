<template>
  <view class="capsule-card" :class="{ locked: !isUnlocked }" @click="handleClick">
    <view class="card-header">
      <view class="status-tag" :class="isUnlocked ? 'unlocked' : 'locked'">
        <text class="status-icon">{{ isUnlocked ? '✓' : '🔒' }}</text>
        <text class="status-text">{{ isUnlocked ? '已解锁' : '未解锁' }}</text>
      </view>
    </view>
    <view class="card-content">
      <view class="title" :class="{ blur: !isUnlocked }">{{ title }}</view>
      <view class="meta">创建于 {{ createTimeText }}</view>
      <view v-if="isUnlocked" class="unlock-text">已于 {{ unlockTimeText }} 解封</view>
      <view v-else class="countdown-text">
        {{ countdownText }}
      </view>
    </view>
  </view>
</template>

<script>
import { formatDate, getCountdown, formatCountdown } from '@/utils/util.js'

export default {
  name: 'CapsuleCard',
  props: {
    id: {
      type: [Number, String],
      required: true
    },
    title: {
      type: String,
      default: '无标题'
    },
    createTime: {
      type: Number,
      required: true
    },
    unlockTime: {
      type: Number,
      required: true
    },
    isUnlocked: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      countdown: { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: false },
      timer: null
    }
  },
  computed: {
    createTimeText() {
      return formatDate(this.createTime, 'YYYY-MM-DD')
    },
    unlockTimeText() {
      return formatDate(this.unlockTime, 'YYYY-MM-DD')
    },
    countdownText() {
      return formatCountdown(this.countdown)
    }
  },
  mounted() {
    if (!this.isUnlocked) {
      this.updateCountdown()
      this.startTimer()
    }
  },
  beforeUnmount() {
    this.stopTimer()
  },
  methods: {
    updateCountdown() {
      this.countdown = getCountdown(this.unlockTime)
    },
    startTimer() {
      this.timer = setInterval(() => {
        this.updateCountdown()
        if (this.countdown.isExpired) {
          this.stopTimer()
          this.$emit('unlock', this.id)
        }
      }, 1000)
    },
    stopTimer() {
      if (this.timer) {
        clearInterval(this.timer)
        this.timer = null
      }
    },
    handleClick() {
      this.$emit('tap', this.id)
    }
  }
}
</script>

<style lang="scss" scoped>
.capsule-card {
  background: #ffffff;
  border-radius: 20rpx;
  padding: 30rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.04);
  
  &.locked {
    .title {
      filter: blur(8rpx);
      user-select: none;
    }
  }
  
  .card-header {
    margin-bottom: 20rpx;
    
    .status-tag {
      display: inline-flex;
      align-items: center;
      padding: 6rpx 16rpx;
      border-radius: 20rpx;
      font-size: 22rpx;
      
      &.unlocked {
        background: #f0f7f0;
        color: #7bc67b;
      }
      
      &.locked {
        background: #f5f5f5;
        color: #999;
      }
      
      .status-icon {
        margin-right: 6rpx;
        font-size: 20rpx;
      }
    }
  }
  
  .card-content {
    .title {
      font-size: 36rpx;
      font-weight: 600;
      color: #333;
      margin-bottom: 16rpx;
    }
    
    .meta {
      font-size: 26rpx;
      color: #999;
      margin-bottom: 12rpx;
    }
    
    .unlock-text {
      font-size: 26rpx;
      color: #b8a696;
    }
    
    .countdown-text {
      display: inline-block;
      font-size: 26rpx;
      color: #fff;
      background: rgba(184, 166, 150, 0.8);
      padding: 4rpx 12rpx;
      border-radius: 8rpx;
      margin-top: 8rpx;
    }
  }
}
</style>
