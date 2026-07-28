<template>
  <view v-if="show" class="unlock-animation">
    <view class="lock-icon" :class="{ unlocked: unlocked }">
      <view class="lock-body">
        <view class="lock-shackle" :class="{ open: unlocked }"></view>
        <view class="lock-face">
          <view class="keyhole"></view>
        </view>
      </view>
    </view>
    <view class="unlock-text" :class="{ show: unlocked }">
      {{ unlocked ? '胶囊已解封！' : '解封中...' }}
    </view>
  </view>
</template>

<script>
export default {
  name: 'UnlockAnimation',
  props: {
    show: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      unlocked: false,
      timer: null
    }
  },
  watch: {
    show(val) {
      if (val) {
        this.unlocked = false
        this.startAnimation()
      }
    }
  },
  beforeUnmount() {
    if (this.timer) {
      clearTimeout(this.timer)
    }
  },
  methods: {
    startAnimation() {
      this.timer = setTimeout(() => {
        this.unlocked = true
        setTimeout(() => {
          this.$emit('complete')
        }, 1500)
      }, 1000)
    }
  }
}
</script>

<style lang="scss" scoped>
.unlock-animation {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.95);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.lock-icon {
  width: 200rpx;
  height: 200rpx;
  position: relative;
  margin-bottom: 40rpx;
  
  .lock-body {
    position: relative;
    width: 100%;
    height: 100%;
  }
  
  .lock-shackle {
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    width: 100rpx;
    height: 80rpx;
    border: 12rpx solid #d9c7b8;
    border-bottom: none;
    border-radius: 50rpx 50rpx 0 0;
    transition: all 0.6s ease;
    transform-origin: bottom left;
    
    &.open {
      transform: translateX(-50%) rotate(-30deg);
      border-color: #7bc67b;
    }
  }
  
  .lock-face {
    position: absolute;
    bottom: 20rpx;
    left: 50%;
    transform: translateX(-50%);
    width: 120rpx;
    height: 100rpx;
    background: #d9c7b8;
    border-radius: 16rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.6s ease;
    
    .keyhole {
      width: 24rpx;
      height: 24rpx;
      background: #ffffff;
      border-radius: 50%;
      position: relative;
      
      &::after {
        content: '';
        position: absolute;
        bottom: -30rpx;
        left: 50%;
        transform: translateX(-50%);
        width: 10rpx;
        height: 30rpx;
        background: #ffffff;
        border-radius: 4rpx;
      }
    }
  }
  
  &.unlocked {
    .lock-face {
      background: #7bc67b;
    }
  }
}

.unlock-text {
  font-size: 36rpx;
  font-weight: 600;
  color: #333;
  opacity: 0;
  transform: translateY(20rpx);
  transition: all 0.5s ease;
  
  &.show {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
