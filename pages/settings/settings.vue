<template>
  <view class="settings-page">
    <view class="settings-section">
      <view class="setting-item" @click="toggleNotification">
        <view class="item-left">
          <text class="item-icon">🔔</text>
          <text class="item-label">消息通知</text>
        </view>
        <view class="item-right">
          <switch 
            :checked="notificationEnabled" 
            color="#d9c7b8"
            @change="toggleNotification"
          />
        </view>
      </view>
    </view>
    
    <view class="settings-section">
      <view class="setting-item" @click="goToPasswordSet">
        <view class="item-left">
          <text class="item-icon">🔐</text>
          <text class="item-label">隐私密码锁</text>
        </view>
        <view class="item-right">
          <text class="item-value">{{ hasPwd ? '已开启' : '未设置' }}</text>
          <text class="item-arrow">›</text>
        </view>
      </view>
      
      <view class="setting-item" @click="selectDefaultTime">
        <view class="item-left">
          <text class="item-icon">⏰</text>
          <text class="item-label">默认解封时间</text>
        </view>
        <view class="item-right">
          <text class="item-value">{{ defaultUnlockText }}</text>
          <text class="item-arrow">›</text>
        </view>
      </view>
      
      <view class="setting-item" @click="showExportInfo">
        <view class="item-left">
          <text class="item-icon">📤</text>
          <text class="item-label">胶囊导出管理</text>
        </view>
        <view class="item-right">
          <text class="item-arrow">›</text>
        </view>
      </view>
    </view>
    
    <view class="settings-section">
      <view class="setting-item danger" @click="showClearConfirm">
        <view class="item-left">
          <text class="item-icon">🗑️</text>
          <text class="item-label">清除全部数据</text>
        </view>
      </view>
    </view>
    
    <view class="settings-section">
      <view class="setting-item">
        <view class="item-left">
          <text class="item-icon">ℹ️</text>
          <text class="item-label">关于APP</text>
        </view>
        <view class="item-right">
          <text class="item-value">v1.0.0</text>
        </view>
      </view>
    </view>
    
    <view class="app-info">
      <text class="app-name">时间胶囊</text>
      <text class="app-slogan">封存此刻，寄往未来</text>
    </view>
    
    <!-- 清除确认 -->
    <confirm-modal
      :visible="showClearModal"
      title="清除全部数据"
      content="确定要清除全部数据吗？所有胶囊、草稿和设置都将被删除，此操作不可恢复！"
      confirm-color="#ee6b6e"
      @confirm="confirmClear"
      @cancel="showClearModal = false"
      @update:visible="(val) => showClearModal = val"
    ></confirm-modal>
    
    <!-- 默认时间选择 -->
    <action-sheet
      :visible="showTimeSheet"
      title="选择默认解封时间"
      :actions="timeOptions"
      @action="handleTimeSelect"
      @update:visible="(val) => showTimeSheet = val"
    ></action-sheet>
  </view>
</template>

<script>
import ConfirmModal from '@/components/confirm-modal/confirm-modal.vue'
import ActionSheet from '@/components/action-sheet/action-sheet.vue'
import db from '@/utils/db.js'
import { 
  hasPassword, 
  isNotificationEnabled, 
  setNotificationEnabled,
  getDefaultUnlockDays,
  setDefaultUnlockDays
} from '@/utils/password.js'
import { showToast, showModal } from '@/utils/util.js'
import { requestNotificationPermission } from '@/utils/notification.js'

export default {
  components: {
    ConfirmModal,
    ActionSheet
  },
  data() {
    return {
      hasPwd: false,
      notificationEnabled: false,
      defaultUnlockDays: 30,
      showClearModal: false,
      showTimeSheet: false,
      timeOptions: [
        { text: '30天后' },
        { text: '90天后' },
        { text: '半年后（180天）' },
        { text: '一年后（365天）' }
      ]
    }
  },
  computed: {
    defaultUnlockText() {
      const days = this.defaultUnlockDays
      if (days === 30) return '30天后'
      if (days === 90) return '90天后'
      if (days === 180) return '半年后'
      if (days === 365) return '一年后'
      return `${days}天后`
    }
  },
  onShow() {
    this.loadSettings()
  },
  methods: {
    async loadSettings() {
      this.hasPwd = await hasPassword()
      this.notificationEnabled = await isNotificationEnabled()
      this.defaultUnlockDays = await getDefaultUnlockDays()
    },
    
    async toggleNotification(e) {
      const newValue = e.detail !== undefined ? e.detail.value : !this.notificationEnabled
      
      if (newValue) {
        const granted = await requestNotificationPermission()
        if (!granted) {
          showToast('请在系统设置中开启通知权限')
          return
        }
      }
      
      this.notificationEnabled = newValue
      await setNotificationEnabled(newValue)
    },
    
    selectDefaultTime() {
      this.showTimeSheet = true
    },
    
    async handleTimeSelect(item, index) {
      const daysList = [30, 90, 180, 365]
      this.defaultUnlockDays = daysList[index]
      await setDefaultUnlockDays(daysList[index])
      showToast('已保存')
    },
    
    goToPasswordSet() {
      uni.navigateTo({
        url: '/pages/password-set/password-set'
      })
    },
    
    showExportInfo() {
      uni.showModal({
        title: '胶囊导出管理',
        content: '在胶囊详情页点击「导出存档」，可选择导出为TXT或PDF格式。导出的文件将保存在设备本地。',
        showCancel: false,
        confirmText: '知道了',
        confirmColor: '#d9c7b8'
      })
    },
    
    showClearConfirm() {
      this.showClearModal = true
    },
    
    async confirmClear() {
      try {
        await db.clearAllData()
        this.showClearModal = false
        showToast('数据已清除', 'success')
        
        setTimeout(() => {
          uni.reLaunch({
            url: '/pages/lock/lock'
          })
        }, 1500)
      } catch (e) {
        showToast('清除失败')
        console.error(e)
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.settings-page {
  min-height: 100vh;
  background: #f9f9f9;
  padding-top: 20rpx;
}

.settings-section {
  background: #ffffff;
  margin-bottom: 20rpx;
  
  .setting-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 30rpx;
    border-bottom: 1rpx solid #f5f5f5;
    
    &:last-child {
      border-bottom: none;
    }
    
    &:active {
      background: #f9f9f9;
    }
    
    &.danger {
      .item-label {
        color: #ee6b6e;
      }
    }
    
    .item-left {
      display: flex;
      align-items: center;
      
      .item-icon {
        font-size: 36rpx;
        margin-right: 20rpx;
      }
      
      .item-label {
        font-size: 30rpx;
        color: #333;
      }
    }
    
    .item-right {
      display: flex;
      align-items: center;
      
      .item-value {
        font-size: 26rpx;
        color: #999;
        margin-right: 10rpx;
      }
      
      .item-arrow {
        font-size: 32rpx;
        color: #ccc;
      }
    }
  }
}

.app-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 60rpx 0;
  
  .app-name {
    font-size: 28rpx;
    color: #999;
    margin-bottom: 10rpx;
  }
  
  .app-slogan {
    font-size: 24rpx;
    color: #ccc;
  }
}
</style>
