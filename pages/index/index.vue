<template>
  <view class="index-page">
    <view class="page-header">
      <view class="header-left" @click="goToCalendar">
        <text class="calendar-icon">📅</text>
      </view>
      <view class="header-title">时光胶囊</view>
      <view class="header-right" @click="goToSettings">
        <text class="settings-icon">⚙️</text>
      </view>
    </view>
    
    <view class="capsule-list" v-if="capsules.length > 0">
      <capsule-card
        v-for="item in capsules"
        :key="item.id"
        :id="item.id"
        :title="item.title"
        :create-time="item.create_time"
        :unlock-time="item.unlock_time"
        :is-unlocked="item.is_unlocked === 1"
        @tap="goToDetail"
        @unlock="handleUnlock"
      ></capsule-card>
    </view>
    
    <empty-state
      v-else
      icon="💊"
      text="还没有时光胶囊"
      sub-text="点击右下角按钮封存你的第一颗胶囊"
    ></empty-state>
    
    <view class="fab-btn" @click="goToCreate">
      <text class="fab-icon">+</text>
    </view>
  </view>
</template>

<script>
import CapsuleCard from '@/components/capsule-card/capsule-card.vue'
import EmptyState from '@/components/empty-state/empty-state.vue'
import db from '@/utils/db.js'
import { checkExpiredCapsules } from '@/utils/notification.js'

export default {
  components: {
    CapsuleCard,
    EmptyState
  },
  data() {
    return {
      capsules: []
    }
  },
  onShow() {
    this.loadCapsules()
    this.checkExpired()
  },
  onPullDownRefresh() {
    this.loadCapsules().then(() => {
      uni.stopPullDownRefresh()
    })
  },
  methods: {
    async loadCapsules() {
      this.capsules = await db.getAllCapsules()
    },
    
    async checkExpired() {
      await checkExpiredCapsules()
      this.loadCapsules()
    },
    
    goToDetail(id) {
      uni.navigateTo({
        url: `/pages/detail/detail?id=${id}`
      })
    },
    
    goToCreate() {
      uni.navigateTo({
        url: '/pages/create/create'
      })
    },
    
    goToCalendar() {
      uni.switchTab({
        url: '/pages/calendar/calendar'
      })
    },
    
    goToSettings() {
      uni.switchTab({
        url: '/pages/settings/settings'
      })
    },
    
    async handleUnlock(id) {
      await db.updateCapsuleUnlocked(id, 1)
      this.loadCapsules()
    }
  }
}
</script>

<style lang="scss" scoped>
.index-page {
  min-height: 100vh;
  background: #f9f9f9;
  padding: 20rpx 30rpx 120rpx;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 0 30rpx;
  
  .header-left,
  .header-right {
    width: 80rpx;
    height: 80rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    
    .calendar-icon,
    .settings-icon {
      font-size: 44rpx;
    }
  }
  
  .header-title {
    font-size: 36rpx;
    font-weight: 600;
    color: #333;
  }
}

.capsule-list {
  padding-bottom: 40rpx;
}

.fab-btn {
  position: fixed;
  right: 40rpx;
  bottom: 60rpx;
  width: 100rpx;
  height: 100rpx;
  background: #d9c7b8;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(217, 199, 184, 0.5);
  z-index: 99;
  
  .fab-icon {
    font-size: 56rpx;
    color: #ffffff;
    line-height: 1;
    font-weight: 300;
  }
  
  &:active {
    transform: scale(0.95);
  }
}
</style>
