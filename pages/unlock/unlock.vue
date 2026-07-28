<template>
  <view class="unlock-page">
    <view class="lock-content">
      <view class="lock-icon">🔒</view>
      <view class="unlock-title">时间胶囊</view>
      <view class="unlock-desc">请验证身份以继续</view>
      
      <view class="password-dots">
        <view 
          v-for="i in 4" 
          :key="i" 
          class="dot"
          :class="{ filled: password.length >= i, error: inputError }"
        ></view>
      </view>
      
      <view v-if="inputError" class="error-tip">密码错误</view>
      
      <view v-if="showFingerprint" class="fingerprint-btn" @click="handleFingerprint">
        <text>👆 指纹解锁</text>
      </view>
    </view>
    
    <view class="keyboard">
      <view class="keyboard-row">
        <view class="key" v-for="num in 3" :key="num" @click="inputNum(num)">{{ num }}</view>
      </view>
      <view class="keyboard-row">
        <view class="key" v-for="num in 3" :key="num + 3" @click="inputNum(num + 3)">{{ num + 3 }}</view>
      </view>
      <view class="keyboard-row">
        <view class="key" v-for="num in 3" :key="num + 6" @click="inputNum(num + 6)">{{ num + 6 }}</view>
      </view>
      <view class="keyboard-row">
        <view class="key key-empty"></view>
        <view class="key" @click="inputNum(0)">0</view>
        <view class="key key-delete" @click="deleteNum">⌫</view>
      </view>
    </view>
  </view>
</template>

<script>
import { verifyPassword, isFingerprintEnabled, authenticateFingerprint } from '@/utils/password.js'
import { showToast } from '@/utils/util.js'

export default {
  data() {
    return {
      password: '',
      inputError: false,
      showFingerprint: false
    }
  },
  async onLoad() {
    this.showFingerprint = await isFingerprintEnabled()
  },
  methods: {
    inputNum(num) {
      if (this.password.length >= 4) return
      this.inputError = false
      this.password += num
      
      if (this.password.length === 4) {
        this.checkPassword()
      }
    },
    
    deleteNum() {
      if (this.password.length > 0) {
        this.password = this.password.slice(0, -1)
        this.inputError = false
      }
    },
    
    async checkPassword() {
      const valid = await verifyPassword(this.password)
      if (valid) {
        uni.navigateBack()
      } else {
        this.inputError = true
        setTimeout(() => {
          this.password = ''
        }, 500)
      }
    },
    
    async handleFingerprint() {
      const result = await authenticateFingerprint()
      if (result.success) {
        uni.navigateBack()
      } else {
        showToast(result.message || '指纹验证失败')
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.unlock-page {
  min-height: 100vh;
  background: #ffffff;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 120rpx;
}

.lock-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  
  .lock-icon {
    font-size: 80rpx;
    margin-bottom: 30rpx;
  }
  
  .unlock-title {
    font-size: 40rpx;
    font-weight: 600;
    color: #333;
    margin-bottom: 12rpx;
  }
  
  .unlock-desc {
    font-size: 26rpx;
    color: #999;
    margin-bottom: 60rpx;
  }
  
  .password-dots {
    display: flex;
    gap: 40rpx;
    margin-bottom: 30rpx;
    
    .dot {
      width: 24rpx;
      height: 24rpx;
      border: 2rpx solid #d9c7b8;
      border-radius: 50%;
      
      &.filled {
        background: #d9c7b8;
      }
      
      &.error {
        border-color: #ee6b6e;
        background: #ee6b6e;
      }
    }
  }
  
  .error-tip {
    font-size: 26rpx;
    color: #ee6b6e;
    margin-bottom: 20rpx;
  }
  
  .fingerprint-btn {
    margin-top: 30rpx;
    padding: 20rpx;
    font-size: 28rpx;
    color: #b8a696;
  }
}

.keyboard {
  width: 100%;
  padding: 0 40rpx;
  margin-top: 40rpx;
  
  .keyboard-row {
    display: flex;
    justify-content: center;
    gap: 30rpx;
    margin-bottom: 24rpx;
  }
  
  .key {
    width: 150rpx;
    height: 110rpx;
    background: #f5f5f5;
    border-radius: 16rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 44rpx;
    font-weight: 500;
    color: #333;
    
    &:active {
      background: #e8e8e8;
    }
    
    &.key-empty {
      background: transparent;
    }
    
    &.key-delete {
      font-size: 36rpx;
      color: #999;
    }
  }
}
</style>
