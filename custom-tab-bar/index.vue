<template>
  <view class="custom-tabbar">
    <view 
      class="tabbar-item" 
      v-for="(item, index) in tabList" 
      :key="index"
      :class="{ active: currentIndex === index }"
      @click="switchTab(item, index)"
    >
      <view class="tab-icon">{{ item.icon }}</view>
      <view class="tab-text">{{ item.text }}</view>
    </view>
  </view>
</template>

<script>
export default {
  name: 'CustomTabBar',
  data() {
    return {
      tabList: [
        {
          pagePath: '/pages/index/index',
          text: '胶囊',
          icon: '💊'
        },
        {
          pagePath: '/pages/calendar/calendar',
          text: '日历',
          icon: '📅'
        },
        {
          pagePath: '/pages/settings/settings',
          text: '设置',
          icon: '⚙️'
        }
      ],
      currentIndex: 0
    }
  },
  methods: {
    switchTab(item, index) {
      this.currentIndex = index
      uni.switchTab({
        url: item.pagePath
      })
    },
    
    setCurrentIndex(index) {
      this.currentIndex = index
    }
  }
}
</script>

<style lang="scss" scoped>
.custom-tabbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: 100rpx;
  padding-bottom: env(safe-area-inset-bottom);
  background: #ffffff;
  display: flex;
  align-items: center;
  box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);
  z-index: 999;
  
  .tabbar-item {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    
    .tab-icon {
      font-size: 40rpx;
      margin-bottom: 4rpx;
      opacity: 0.6;
      transition: all 0.2s ease;
    }
    
    .tab-text {
      font-size: 22rpx;
      color: #999;
      transition: all 0.2s ease;
    }
    
    &.active {
      .tab-icon {
        opacity: 1;
        transform: scale(1.1);
      }
      
      .tab-text {
        color: #d9c7b8;
        font-weight: 500;
      }
    }
  }
}
</style>
