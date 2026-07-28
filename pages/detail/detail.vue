<template>
  <view class="detail-page">
    <view v-if="isUnlocked" class="detail-content unlocked">
      <view class="capsule-title">{{ capsule.title }}</view>
      
      <!-- 图片预览 -->
      <scroll-view 
        v-if="capsule.images && capsule.images.length > 0" 
        class="image-scroll" 
        scroll-x
      >
        <view class="image-list">
          <image 
            v-for="(img, index) in capsule.images" 
            :key="index"
            :src="img" 
            class="detail-image"
            mode="aspectFill"
            @click="previewImage(index)"
          />
        </view>
      </scroll-view>
      
      <!-- 内容 -->
      <view class="capsule-content">{{ capsule.content || '（无内容）' }}</view>
      
      <!-- 时间信息 -->
      <view class="time-info">
        <view class="time-item">
          <text class="time-label">创建时间</text>
          <text class="time-value">{{ formatDate(capsule.create_time, 'YYYY-MM-DD HH:mm') }}</text>
        </view>
        <view class="time-item">
          <text class="time-label">解封时间</text>
          <text class="time-value">{{ formatDate(capsule.unlock_time, 'YYYY-MM-DD HH:mm') }}</text>
        </view>
      </view>
      
      <!-- 操作按钮 -->
      <view class="action-buttons">
        <view class="action-btn secondary" @click="copyContent">
          <text class="btn-icon">📋</text>
          <text class="btn-text">复制文字</text>
        </view>
        <view class="action-btn primary" @click="showExportSheet">
          <text class="btn-icon">📤</text>
          <text class="btn-text">导出存档</text>
        </view>
      </view>
      
      <view class="delete-action" @click="showDeleteConfirm">
        <text class="delete-action-text">删除此胶囊</text>
      </view>
    </view>
    
    <!-- 未解锁状态 -->
    <view v-else class="detail-content locked">
      <view class="lock-icon-big">🔒</view>
      <view class="locked-title">{{ capsule.title }}</view>
      <view class="unlock-time-info">
        预计解锁时间：{{ formatDate(capsule.unlock_time, 'YYYY-MM-DD') }}
      </view>
      <view class="countdown-section">
        <view class="countdown-box">
          <view class="countdown-item">
            <text class="countdown-num">{{ countdown.days }}</text>
            <text class="countdown-label">天</text>
          </view>
          <view class="countdown-item">
            <text class="countdown-num">{{ countdown.hours }}</text>
            <text class="countdown-label">时</text>
          </view>
          <view class="countdown-item">
            <text class="countdown-num">{{ countdown.minutes }}</text>
            <text class="countdown-label">分</text>
          </view>
          <view class="countdown-item">
            <text class="countdown-num">{{ countdown.seconds }}</text>
            <text class="countdown-label">秒</text>
          </view>
        </view>
      </view>
      <view class="sleeping-tip">
        胶囊还在沉睡中，静待约定那天
      </view>
      
      <view class="delete-action" @click="showDeleteConfirm">
        <text class="delete-action-text">删除此胶囊</text>
      </view>
    </view>
    
    <!-- 解锁动画 -->
    <unlock-animation 
      :show="showUnlockAnim" 
      @complete="onUnlockComplete"
    ></unlock-animation>
    
    <!-- 删除确认 -->
    <confirm-modal
      :visible="showDeleteModal"
      title="确认删除"
      content="确定要永久删除这颗时光胶囊吗？此操作不可恢复。"
      confirm-color="#ee6b6e"
      @confirm="confirmDelete"
      @cancel="showDeleteModal = false"
      @update:visible="(val) => showDeleteModal = val"
    ></confirm-modal>
    
    <!-- 导出选项 -->
    <action-sheet
      :visible="showExportModal"
      title="导出格式"
      :actions="exportActions"
      @action="handleExportAction"
      @update:visible="(val) => showExportModal = val"
    ></action-sheet>
  </view>
</template>

<script>
import UnlockAnimation from '@/components/unlock-animation/unlock-animation.vue'
import ConfirmModal from '@/components/confirm-modal/confirm-modal.vue'
import ActionSheet from '@/components/action-sheet/action-sheet.vue'
import db from '@/utils/db.js'
import { 
  formatDate, 
  getCountdown, 
  copyToClipboard, 
  exportAsTxt, 
  exportAsPdf, 
  showToast 
} from '@/utils/util.js'
import { isNotificationEnabled } from '@/utils/password.js'

export default {
  components: {
    UnlockAnimation,
    ConfirmModal,
    ActionSheet
  },
  data() {
    return {
      capsule: {
        title: '时光胶囊',
        content: '',
        images: [],
        unlock_time: Date.now() + 86400000,
        create_time: Date.now(),
        is_unlocked: 0
      },
      isUnlocked: false,
      countdown: { days: 0, hours: 0, minutes: 0, seconds: 0 },
      timer: null,
      showUnlockAnim: false,
      showDeleteModal: false,
      showExportModal: false,
      exportActions: [
        { text: '导出为 TXT' },
        { text: '导出为 PDF' }
      ]
    }
  },
  onLoad(options) {
    this.startCountdown()
    if (options.id) {
      this.loadCapsule(options.id)
    }
    
    uni.setNavigationBarTitle({
      title: '胶囊详情'
    })
  },
  onUnload() {
    this.stopTimer()
  },
  methods: {
    formatDate,
    
    async loadCapsule(id) {
      const data = await db.getCapsuleById(id)
      if (data) {
        this.capsule = data
        this.isUnlocked = data.is_unlocked === 1 || 
                         data.is_unlocked === '1' || 
                         data.is_unlocked === true
        
        if (!this.isUnlocked && data.unlock_time && data.unlock_time <= Date.now()) {
          this.triggerUnlock()
        } else if (!this.isUnlocked) {
          this.startCountdown()
        }
      } else {
        this.startCountdown()
      }
    },
    
    startCountdown() {
      this.stopTimer()
      this.updateCountdown()
      this.timer = setInterval(() => {
        this.updateCountdown()
        if (this.countdown.total <= 0) {
          this.stopTimer()
          this.triggerUnlock()
        }
      }, 1000)
    },
    
    stopTimer() {
      if (this.timer) {
        clearInterval(this.timer)
        this.timer = null
      }
    },
    
    updateCountdown() {
      this.countdown = getCountdown(this.capsule.unlock_time)
    },
    
    async triggerUnlock() {
      // 播放解锁动画
      this.showUnlockAnim = true
      
      // 更新数据库
      await db.updateCapsuleUnlocked(this.capsule.id, 1)
      
      // 发送通知
      const notifyEnabled = await isNotificationEnabled()
      if (notifyEnabled) {
        // 通知已在notification.js中统一处理
      }
    },
    
    onUnlockComplete() {
      this.showUnlockAnim = false
      this.isUnlocked = true
      this.stopTimer()
      // 刷新数据
      this.loadCapsule(this.capsule.id)
    },
    
    showDeleteConfirm() {
      this.showDeleteModal = true
    },
    
    async confirmDelete() {
      if (this.capsule) {
        await db.deleteCapsule(this.capsule.id)
        showToast('删除成功', 'success')
        setTimeout(() => {
          uni.navigateBack()
        }, 1000)
      }
    },
    
    showExportSheet() {
      this.showExportModal = true
    },
    
    async handleExportAction(item, index) {
      if (!this.capsule) return
      
      const images = this.capsule.images || []
      
      try {
        if (index === 0) {
          // 导出TXT
          await exportAsTxt(
            this.capsule.title,
            this.capsule.content,
            this.capsule.create_time,
            this.capsule.unlock_time,
            images
          )
        } else if (index === 1) {
          // 导出PDF
          await exportAsPdf(
            this.capsule.title,
            this.capsule.content,
            this.capsule.create_time,
            this.capsule.unlock_time,
            images
          )
        }
      } catch (e) {
        console.error('导出失败:', e)
      }
    },
    
    copyContent() {
      if (this.capsule) {
        copyToClipboard(this.capsule.content || '')
      }
    },
    
    previewImage(index) {
      if (this.capsule && this.capsule.images) {
        uni.previewImage({
          urls: this.capsule.images,
          current: index
        })
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.detail-page {
  min-height: 100vh;
  background: #f9f9f9;
}

.detail-content {
  padding: 30rpx;
  
  &.unlocked {
    .capsule-title {
      font-size: 44rpx;
      font-weight: 600;
      color: #333;
      margin-bottom: 30rpx;
    }
    
    .image-scroll {
      margin-bottom: 30rpx;
      
      .image-list {
        display: flex;
        gap: 16rpx;
        padding-right: 30rpx;
        
        .detail-image {
          width: 300rpx;
          height: 300rpx;
          border-radius: 16rpx;
          flex-shrink: 0;
        }
      }
    }
    
    .capsule-content {
      background: #ffffff;
      padding: 30rpx;
      border-radius: 16rpx;
      font-size: 30rpx;
      color: #333;
      line-height: 1.8;
      white-space: pre-wrap;
      margin-bottom: 30rpx;
    }
    
    .time-info {
      background: #ffffff;
      padding: 24rpx 30rpx;
      border-radius: 16rpx;
      margin-bottom: 40rpx;
      
      .time-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12rpx 0;
        
        &:not(:last-child) {
          border-bottom: 1rpx solid #f5f5f5;
        }
        
        .time-label {
          font-size: 26rpx;
          color: #999;
        }
        
        .time-value {
          font-size: 26rpx;
          color: #666;
        }
      }
    }
    
    .action-buttons {
      display: flex;
      gap: 24rpx;
      
      .action-btn {
        flex: 1;
        height: 96rpx;
        border-radius: 48rpx;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 12rpx;
        
        &.secondary {
          background: #ffffff;
          border: 2rpx solid #d9c7b8;
          
          .btn-text {
            color: #b8a696;
          }
        }
        
        &.primary {
          background: #d9c7b8;
          
          .btn-text {
            color: #ffffff;
          }
        }
        
        .btn-icon {
          font-size: 32rpx;
        }
        
        .btn-text {
          font-size: 30rpx;
          font-weight: 500;
        }
      }
    }
  }
  
  &.locked {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding-top: 120rpx;
    
    .lock-icon-big {
      font-size: 120rpx;
      margin-bottom: 40rpx;
      opacity: 0.5;
    }
    
    .locked-title {
      font-size: 40rpx;
      font-weight: 600;
      color: #333;
      margin-bottom: 20rpx;
    }
    
    .unlock-time-info {
      font-size: 28rpx;
      color: #999;
      margin-bottom: 60rpx;
    }
    
    .countdown-section {
      margin-bottom: 60rpx;
      
      .countdown-box {
        display: flex;
        gap: 20rpx;
        
        .countdown-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          min-width: 100rpx;
          
          .countdown-num {
            font-size: 48rpx;
            font-weight: 600;
            color: #d9c7b8;
            background: #ffffff;
            width: 100rpx;
            height: 100rpx;
            line-height: 100rpx;
            text-align: center;
            border-radius: 16rpx;
            margin-bottom: 10rpx;
          }
          
          .countdown-label {
            font-size: 24rpx;
            color: #999;
          }
        }
      }
    }
    
    .sleeping-tip {
      font-size: 28rpx;
      color: #999;
      background: #f5f7fa;
      padding: 40rpx 60rpx;
      border-radius: 20rpx;
      text-align: center;
    }
  }
}

.delete-action {
  margin-top: 40rpx;
  text-align: center;
  padding: 30rpx;
  
  .delete-action-text {
    font-size: 28rpx;
    color: #ee6b6e;
  }
  
  &:active {
    opacity: 0.7;
  }
}
</style>
