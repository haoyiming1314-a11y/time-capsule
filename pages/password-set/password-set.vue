<template>
  <view class="password-set-page">
    <view class="password-header">
      <view class="password-icon">🔐</view>
      <view class="password-title">{{ pageTitle }}</view>
      <view class="password-desc">{{ pageDesc }}</view>
    </view>
    
    <view class="password-dots">
      <view 
        v-for="i in 4" 
        :key="i" 
        class="dot"
        :class="{ filled: currentPassword.length >= i, error: inputError }"
      ></view>
    </view>
    
    <view v-if="inputError" class="error-tip">{{ errorText }}</view>
    <view v-if="step === 2 && !inputError" class="success-tip">请再输入一次以确认</view>
    
    <view v-if="showFingerprint && hasPwd && step === 0" class="fingerprint-setting">
      <view class="fp-item" @click="toggleFingerprint">
        <view class="fp-left">
          <text class="fp-icon">👆</text>
          <text class="fp-label">指纹/面容解锁</text>
        </view>
        <switch 
          :checked="fingerprintEnabled" 
          color="#d9c7b8"
          @change="toggleFingerprint"
        />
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
        <view class="key key-delete" @click="deleteNum">
          <text>⌫</text>
        </view>
      </view>
    </view>
    
    <view v-if="hasPwd && step === 0" class="bottom-actions">
      <view class="action-link" @click="handleClosePassword">
        关闭密码锁
      </view>
    </view>
  </view>
</template>

<script>
import { 
  hasPassword, 
  verifyPassword, 
  setPassword, 
  clearPassword,
  isFingerprintEnabled,
  setFingerprintEnabled,
  authenticateFingerprint
} from '@/utils/password.js'
import { showToast, showModal } from '@/utils/util.js'

export default {
  data() {
    return {
      step: 0, // 0: 验证旧密码  1: 设置新密码  2: 确认新密码
      currentPassword: '',
      firstPassword: '',
      inputError: false,
      errorText: '',
      hasPwd: false,
      fingerprintEnabled: false,
      showFingerprint: false
    }
  },
  computed: {
    pageTitle() {
      if (!this.hasPwd) return '设置密码'
      if (this.step === 0) return '验证旧密码'
      if (this.step === 1) return '设置新密码'
      if (this.step === 2) return '确认新密码'
      return '设置密码'
    },
    pageDesc() {
      if (!this.hasPwd) return '请设置4位数字密码，保护你的时光胶囊'
      if (this.step === 0) return '请输入当前密码'
      if (this.step === 1) return '请输入新的4位数字密码'
      if (this.step === 2) return '请再次输入新密码'
      return ''
    }
  },
  async onLoad() {
    this.hasPwd = await hasPassword()
    this.fingerprintEnabled = await isFingerprintEnabled()
    
    // 检测是否支持指纹
    // #ifdef APP-PLUS
    this.showFingerprint = true
    // #endif
    
    if (this.hasPwd) {
      this.step = 0
    } else {
      this.step = 1
    }
    
    uni.setNavigationBarTitle({
      title: this.pageTitle
    })
  },
  methods: {
    inputNum(num) {
      if (this.currentPassword.length >= 4) return
      this.inputError = false
      this.currentPassword += num
      
      if (this.currentPassword.length === 4) {
        this.handlePasswordComplete()
      }
    },
    
    deleteNum() {
      if (this.currentPassword.length > 0) {
        this.currentPassword = this.currentPassword.slice(0, -1)
        this.inputError = false
      }
    },
    
    async handlePasswordComplete() {
      if (this.hasPwd && this.step === 0) {
        // 验证旧密码
        const valid = await verifyPassword(this.currentPassword)
        if (valid) {
          this.step = 1
          this.currentPassword = ''
        } else {
          this.showError('密码错误，请重试')
        }
      } else if (this.step === 1) {
        // 设置新密码第一步
        this.firstPassword = this.currentPassword
        this.step = 2
        this.currentPassword = ''
      } else if (this.step === 2) {
        // 确认新密码
        if (this.currentPassword === this.firstPassword) {
          await setPassword(this.currentPassword)
          showToast('密码设置成功', 'success')
          setTimeout(() => {
            uni.navigateBack()
          }, 1500)
        } else {
          this.showError('两次输入不一致，请重试')
        }
      }
    },
    
    showError(text) {
      this.inputError = true
      this.errorText = text
      uni.vibrateShort({})
      setTimeout(() => {
        this.currentPassword = ''
      }, 500)
    },
    
    async toggleFingerprint(e) {
      const newValue = e.detail !== undefined ? e.detail.value : !this.fingerprintEnabled
      
      if (newValue) {
        const result = await authenticateFingerprint()
        if (result.success) {
          this.fingerprintEnabled = true
          await setFingerprintEnabled(true)
          showToast('指纹解锁已开启', 'success')
        } else {
          showToast(result.message || '指纹验证失败')
        }
      } else {
        this.fingerprintEnabled = false
        await setFingerprintEnabled(false)
        showToast('指纹解锁已关闭')
      }
    },
    
    async handleClosePassword() {
      const confirmed = await showModal(
        '关闭密码锁',
        '确定要关闭密码锁吗？关闭后任何人都可以查看你的时光胶囊。',
        { confirmColor: '#ee6b6e' }
      )
      
      if (confirmed) {
        await clearPassword()
        showToast('密码锁已关闭', 'success')
        setTimeout(() => {
          uni.navigateBack()
        }, 1500)
      }
    }
  },
  
  watch: {
    step() {
      uni.setNavigationBarTitle({
        title: this.pageTitle
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.password-set-page {
  min-height: 100vh;
  background: #ffffff;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 60rpx;
}

.password-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 60rpx;
  
  .password-icon {
    font-size: 80rpx;
    margin-bottom: 30rpx;
  }
  
  .password-title {
    font-size: 40rpx;
    font-weight: 600;
    color: #333;
    margin-bottom: 16rpx;
  }
  
  .password-desc {
    font-size: 26rpx;
    color: #999;
  }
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

.success-tip {
  font-size: 26rpx;
  color: #7bc67b;
  margin-bottom: 20rpx;
}

.fingerprint-setting {
  width: 100%;
  padding: 0 60rpx;
  margin-bottom: 40rpx;
  
  .fp-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 24rpx 30rpx;
    background: #f9f9f9;
    border-radius: 16rpx;
    
    .fp-left {
      display: flex;
      align-items: center;
      
      .fp-icon {
        font-size: 36rpx;
        margin-right: 16rpx;
      }
      
      .fp-label {
        font-size: 28rpx;
        color: #333;
      }
    }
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

.bottom-actions {
  margin-top: 40rpx;
  
  .action-link {
    font-size: 28rpx;
    color: #ee6b6e;
    padding: 20rpx;
  }
}
</style>
