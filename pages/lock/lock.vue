<template>
  <view class="lock-page">
    <view class="lock-content">
      <view class="app-icon">🔒</view>
      <view class="app-title">时间胶囊</view>
      <view class="app-slogan">封存此刻，寄往未来</view>
      
      <!-- 锁定状态 -->
      <view v-if="isLocked" class="lock-warning">
        <view class="warning-icon">⏰</view>
        <view class="warning-title">密码错误次数过多</view>
        <view class="warning-countdown">
          {{ lockCountdownText }}
        </view>
        <view class="warning-tip">请稍后再试，或使用指纹解锁</view>
      </view>
      
      <!-- 正常输入 -->
      <template v-else>
        <view class="password-dots">
          <view 
            v-for="i in 4" 
            :key="i" 
            class="dot"
            :class="{ filled: password.length >= i, error: inputError }"
          ></view>
        </view>
        
        <view v-if="inputError" class="error-tip">{{ errorMessage || '密码错误，请重试' }}</view>
        <view v-else-if="remainingAttempts < 5 && remainingAttempts > 0" class="remaining-tip">
          还剩 {{ remainingAttempts }} 次机会
        </view>
        
        <view v-if="showFingerprint" class="fingerprint-btn" @click="handleFingerprint">
          <text class="fp-icon">👆</text>
          <text class="fp-text">指纹解锁</text>
        </view>
      </template>
    </view>
    
    <view v-if="!isLocked" class="keyboard">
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
        <view class="key key-delete" @click="deleteNum">
          <text>⌫</text>
        </view>
      </view>
    </view>
    
    <view class="lock-footer">
      <text>仅本地隐私保护，无网络上传</text>
    </view>
  </view>
</template>

<script>
import { 
  verifyPasswordWithLimit, 
  isFingerprintEnabled, 
  authenticateFingerprint, 
  hasPassword,
  isPasswordLocked
} from '@/utils/password.js'
import { showToast } from '@/utils/util.js'

export default {
  data() {
    return {
      password: '',
      inputError: false,
      errorMessage: '',
      showFingerprint: false,
      isChecking: true,
      isLocked: false,
      lockUntil: 0,
      remainingAttempts: 5,
      lockCountdownText: '',
      lockTimer: null
    }
  },
  onLoad() {
    this.checkPasswordStatus()
  },
  onUnload() {
    if (this.lockTimer) {
      clearInterval(this.lockTimer)
    }
  },
  computed: {
    lockCountdownText() {
      if (!this.isLocked || !this.lockUntil) return ''
      const diff = Math.max(0, this.lockUntil - Date.now())
      const minutes = Math.floor(diff / 60000)
      const seconds = Math.floor((diff % 60000) / 1000)
      return `${minutes}分${String(seconds).padStart(2, '0')}秒`
    }
  },
  methods: {
    async checkPasswordStatus() {
      const hasPwd = await hasPassword()
      if (!hasPwd) {
        this.goToHome()
        return
      }
      
      // 检查是否被锁定
      const lockStatus = await isPasswordLocked()
      if (lockStatus.locked) {
        this.isLocked = true
        this.lockUntil = lockStatus.lockUntil
        this.startLockCountdown()
      }
      
      const fpEnabled = await isFingerprintEnabled()
      this.showFingerprint = fpEnabled
      this.isChecking = false
      
      // 如果支持指纹且没锁定，自动弹出指纹认证
      if (fpEnabled && !this.isLocked) {
        setTimeout(() => {
          this.handleFingerprint()
        }, 500)
      }
    },
    
    startLockCountdown() {
      this.lockTimer = setInterval(() => {
        if (Date.now() >= this.lockUntil) {
          this.isLocked = false
          this.lockUntil = 0
          this.remainingAttempts = 5
          clearInterval(this.lockTimer)
          this.lockTimer = null
        }
      }, 1000)
    },
    
    inputNum(num) {
      if (this.isLocked) return
      if (this.password.length >= 4) return
      this.inputError = false
      this.errorMessage = ''
      this.password += num
      
      if (this.password.length === 4) {
        this.checkPassword()
      }
    },
    
    deleteNum() {
      if (this.isLocked) return
      if (this.password.length > 0) {
        this.password = this.password.slice(0, -1)
        this.inputError = false
        this.errorMessage = ''
      }
    },
    
    async checkPassword() {
      const result = await verifyPasswordWithLimit(this.password)
      
      if (result.success) {
        this.remainingAttempts = 5
        this.goToHome()
      } else {
        this.inputError = true
        this.errorMessage = result.message
        this.remainingAttempts = result.remaining || 0
        
        if (result.locked) {
          this.isLocked = true
          this.lockUntil = result.lockUntil
          this.startLockCountdown()
        }
        
        uni.vibrateShort({})
        setTimeout(() => {
          this.password = ''
        }, 800)
      }
    },
    
    async handleFingerprint() {
      const result = await authenticateFingerprint()
      if (result.success) {
        this.remainingAttempts = 5
        this.goToHome()
      } else if (result.message) {
        showToast(result.message)
      }
    },
    
    goToHome() {
      uni.switchTab({
        url: '/pages/index/index'
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.lock-page {
  min-height: 100vh;
  background: linear-gradient(180deg, #f9f9f9 0%, #ffffff 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 120rpx;
  padding-bottom: 40rpx;
}

.lock-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  
  .app-icon {
    font-size: 100rpx;
    margin-bottom: 30rpx;
  }
  
  .app-title {
    font-size: 48rpx;
    font-weight: 600;
    color: #333;
    margin-bottom: 16rpx;
  }
  
  .app-slogan {
    font-size: 28rpx;
    color: #999;
    margin-bottom: 80rpx;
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
      transition: all 0.2s ease;
      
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
  
  .remaining-tip {
    font-size: 24rpx;
    color: #f0a020;
    margin-bottom: 20rpx;
  }
  
  .lock-warning {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 40rpx;
    
    .warning-icon {
      font-size: 80rpx;
      margin-bottom: 20rpx;
    }
    
    .warning-title {
      font-size: 32rpx;
      font-weight: 500;
      color: #333;
      margin-bottom: 16rpx;
    }
    
    .warning-countdown {
      font-size: 56rpx;
      font-weight: 600;
      color: #ee6b6e;
      margin-bottom: 16rpx;
    }
    
    .warning-tip {
      font-size: 24rpx;
      color: #999;
    }
  }
  
  .fingerprint-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 20rpx;
    
    .fp-icon {
      font-size: 60rpx;
      margin-bottom: 10rpx;
    }
    
    .fp-text {
      font-size: 24rpx;
      color: #b8a696;
    }
  }
}

.keyboard {
  width: 100%;
  padding: 0 40rpx;
  
  .keyboard-row {
    display: flex;
    justify-content: center;
    gap: 30rpx;
    margin-bottom: 24rpx;
  }
  
  .key {
    width: 150rpx;
    height: 110rpx;
    background: #ffffff;
    border-radius: 16rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 44rpx;
    font-weight: 500;
    color: #333;
    box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.05);
    
    &:active {
      background: #f5f5f5;
    }
    
    &.key-empty {
      background: transparent;
      box-shadow: none;
    }
    
    &.key-delete {
      font-size: 36rpx;
      color: #999;
    }
  }
}

.lock-footer {
  margin-top: 40rpx;
  font-size: 22rpx;
  color: #ccc;
}
</style>
