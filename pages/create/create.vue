<template>
  <view class="create-page">
    <view class="form-section">
      <input 
        class="title-input" 
        v-model="title" 
        placeholder="给这封时光信起个标题"
        placeholder-class="placeholder"
        maxlength="50"
      />
      <textarea 
        class="content-input" 
        v-model="content" 
        placeholder="写下此刻的心情、期许、计划……"
        placeholder-class="placeholder"
        maxlength="2000"
        auto-height
      />
    </view>
    
    <view class="section">
      <view class="section-title">选择解封时间</view>
      <view class="time-options">
        <view 
          class="time-option" 
          :class="{ active: selectedTime === 30 }"
          @click="selectTime(30)"
        >
          30天后
        </view>
        <view 
          class="time-option" 
          :class="{ active: selectedTime === 90 }"
          @click="selectTime(90)"
        >
          90天后
        </view>
        <view 
          class="time-option" 
          :class="{ active: selectedTime === 180 }"
          @click="selectTime(180)"
        >
          半年后
        </view>
        <view 
          class="time-option" 
          :class="{ active: selectedTime === 'custom' }"
          @click="selectTime('custom')"
        >
          自定义时间
        </view>
      </view>
      <view class="selected-time-text" v-if="unlockTime > 0">
        预计解封日期：{{ formatDate(unlockTime, 'YYYY-MM-DD') }}
      </view>
      <view class="custom-time-picker" v-if="selectedTime === 'custom'" @click="showDatePicker">
        <picker mode="date" :start="tomorrowStr" :value="customDateStr" @change="onDateChange">
          <view class="picker-trigger">
            <text>{{ customDateStr || '点击选择日期' }}</text>
            <text class="picker-arrow">›</text>
          </view>
        </picker>
      </view>
    </view>
    
    <view class="section">
      <view class="section-title">添加相册照片</view>
      <view class="image-list">
        <view 
          class="image-item add-btn" 
          v-if="images.length < 9"
          @click="chooseImage"
        >
          <text class="add-icon">📷</text>
        </view>
        <view 
          class="image-item" 
          v-for="(img, index) in images" 
          :key="index"
        >
          <image :src="img" class="image-thumb" mode="aspectFill" />
          <view class="delete-btn" @click="deleteImage(index)">
            <text class="delete-icon">×</text>
          </view>
        </view>
      </view>
    </view>
    
    <view class="drafts-entry" @click="goToDrafts">
      <text class="drafts-icon">📝</text>
      <text class="drafts-text">查看草稿箱</text>
      <text v-if="draftCount > 0" class="draft-count">{{ draftCount }}</text>
    </view>
    
    <view class="footer-bar">
      <view 
        class="save-btn" 
        :class="{ disabled: !canSave }"
        @click="handleSave"
      >
        封存胶囊
      </view>
    </view>
    
    <view v-if="showUnsavedTip" class="unsaved-tip">
      <text>有未保存的内容，已自动存为草稿</text>
    </view>
  </view>
</template>

<script>
import db from '@/utils/db.js'
import { formatDate, getFutureDate, showToast, showModal, debounce } from '@/utils/util.js'
import { getDefaultUnlockDays } from '@/utils/password.js'

export default {
  data() {
    return {
      title: '',
      content: '',
      images: [],
      selectedTime: 30,
      customDateStr: '',
      unlockTime: 0,
      tomorrowStr: '',
      draftId: null,
      draftCount: 0,
      showUnsavedTip: false,
      autoSaveTimer: null,
      hasUnsavedChanges: false
    }
  },
  computed: {
    canSave() {
      return this.title.trim() && this.unlockTime > 0 && this.unlockTime > Date.now()
    }
  },
  async onLoad(options) {
    // 设置明天为最小可选日期
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    this.tomorrowStr = formatDate(tomorrow.getTime(), 'YYYY-MM-DD')
    
    // 获取默认解封天数
    const defaultDays = await getDefaultUnlockDays()
    this.selectedTime = defaultDays
    this.unlockTime = getFutureDate(defaultDays)
    
    // 如果是从草稿箱进来的
    if (options.draftId) {
      this.loadDraft(options.draftId)
    }
    
    // 加载草稿数量
    this.loadDraftCount()
    
    // 设置自动保存
    this.setupAutoSave()
  },
  onUnload() {
    // 离开页面时自动保存草稿
    this.autoSaveDraft()
  },
  onBackPress() {
    // 有未保存内容时，拦截返回并询问
    if (this.hasUnsavedChanges && (this.title.trim() || this.content.trim() || this.images.length > 0)) {
      uni.showModal({
        title: '提示',
        content: '有未保存的内容，是否保存为草稿？',
        confirmText: '保存',
        cancelText: '不保存',
        confirmColor: '#d9c7b8',
        success: (res) => {
          if (res.confirm) {
            this.autoSaveDraft().then(() => {
              uni.navigateBack()
            })
          } else {
            // 不保存，如果有草稿ID则删除
            if (this.draftId) {
              db.deleteDraft(this.draftId)
            }
            uni.navigateBack()
          }
        }
      })
      return true
    }
    return false
  },
  methods: {
    formatDate,
    
    selectTime(days) {
      this.selectedTime = days
      if (days === 'custom') {
        if (this.customDateStr) {
          this.unlockTime = new Date(this.customDateStr + ' 00:00:00').getTime()
        } else {
          this.unlockTime = 0
        }
      } else {
        this.unlockTime = getFutureDate(days)
        this.customDateStr = ''
      }
      this.markUnsaved()
    },
    
    showDatePicker() {
      // 由picker组件触发
    },
    
    onDateChange(e) {
      this.customDateStr = e.detail.value
      this.unlockTime = new Date(e.detail.value + ' 00:00:00').getTime()
      this.markUnsaved()
    },
    
    chooseImage() {
      uni.chooseImage({
        count: 9 - this.images.length,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: (res) => {
          this.images = [...this.images, ...res.tempFilePaths]
          this.markUnsaved()
        }
      })
    },
    
    deleteImage(index) {
      this.images.splice(index, 1)
      this.markUnsaved()
    },
    
    setupAutoSave() {
      // 防抖自动保存
      this.autoSaveDebounced = debounce(() => {
        this.autoSaveDraft()
      }, 3000)
    },
    
    markUnsaved() {
      this.hasUnsavedChanges = true
      if (this.autoSaveDebounced) {
        this.autoSaveDebounced()
      }
    },
    
    async autoSaveDraft() {
      if (!this.hasUnsavedChanges) return
      if (!this.title.trim() && !this.content.trim() && this.images.length === 0) return
      
      try {
        // 检查草稿数量上限（最多20篇）
        const allDrafts = await db.getAllDrafts()
        if (!this.draftId && allDrafts.length >= 20) {
          showToast('草稿箱已满，请先删除部分草稿')
          return
        }
        
        const result = await db.saveDraft({
          id: this.draftId,
          title: this.title,
          content: this.content,
          images: this.images,
          unlockTime: this.unlockTime
        })
        
        this.draftId = result.id
        this.hasUnsavedChanges = false
        this.loadDraftCount()
        
        this.showUnsavedTip = true
        setTimeout(() => {
          this.showUnsavedTip = false
        }, 2000)
      } catch (e) {
        console.error('自动保存失败:', e)
      }
    },
    
    async loadDraft(id) {
      const draft = await db.getDraftById(id)
      if (draft) {
        this.draftId = draft.id
        this.title = draft.title || ''
        this.content = draft.content || ''
        this.images = draft.images || []
        this.unlockTime = draft.unlock_time || 0
        
        if (this.unlockTime > 0) {
          const diffDays = Math.ceil((this.unlockTime - Date.now()) / (24 * 60 * 60 * 1000))
          if (diffDays === 30) {
            this.selectedTime = 30
          } else if (diffDays === 90) {
            this.selectedTime = 90
          } else if (diffDays === 180) {
            this.selectedTime = 180
          } else {
            this.selectedTime = 'custom'
            this.customDateStr = formatDate(this.unlockTime, 'YYYY-MM-DD')
          }
        }
      }
    },
    
    async loadDraftCount() {
      const drafts = await db.getAllDrafts()
      this.draftCount = drafts.length
    },
    
    async handleSave() {
      if (!this.canSave) {
        if (!this.title.trim()) {
          showToast('请输入标题')
          return
        }
        if (this.unlockTime <= Date.now()) {
          showToast('解封时间必须在未来')
          return
        }
        return
      }
      
      const confirmed = await showModal(
        '确认封存',
        '封存后将无法编辑内容，确定要封存这颗时光胶囊吗？',
        { confirmText: '确认封存', confirmColor: '#d9c7b8' }
      )
      
      if (!confirmed) return
      
      try {
        await db.addCapsule({
          title: this.title.trim(),
          content: this.content,
          images: this.images,
          unlockTime: this.unlockTime
        })
        
        const wasDraft = !!this.draftId
        
        // 删除对应草稿（从草稿编辑来的，或自动生成了草稿的）
        if (this.draftId) {
          await db.deleteDraft(this.draftId)
          this.draftId = null
        }
        
        this.hasUnsavedChanges = false
        
        showToast('封存成功！', 'success')
        
        setTimeout(() => {
          // 如果是从草稿箱来的，返回首页而不是草稿箱
          if (wasDraft) {
            uni.switchTab({
              url: '/pages/index/index'
            })
          } else {
            uni.navigateBack()
          }
        }, 1500)
      } catch (e) {
        showToast('封存失败，请重试')
        console.error(e)
      }
    },
    
    goToDrafts() {
      uni.navigateTo({
        url: '/pages/drafts/drafts'
      })
    }
  },
  
  watch: {
    title() {
      this.markUnsaved()
    },
    content() {
      this.markUnsaved()
    }
  }
}
</script>

<style lang="scss" scoped>
.create-page {
  min-height: 100vh;
  background: #f9f9f9;
  padding-bottom: 160rpx;
}

.form-section {
  background: #ffffff;
  padding: 30rpx;
  margin-bottom: 20rpx;
  
  .title-input {
    font-size: 36rpx;
    font-weight: 500;
    color: #333;
    margin-bottom: 20rpx;
    height: 60rpx;
  }
  
  .content-input {
    width: 100%;
    min-height: 200rpx;
    font-size: 28rpx;
    color: #333;
    line-height: 1.6;
  }
  
  .placeholder {
    color: #ccc;
  }
}

.section {
  background: #ffffff;
  padding: 30rpx;
  margin-bottom: 20rpx;
  
  .section-title {
    font-size: 30rpx;
    font-weight: 500;
    color: #333;
    margin-bottom: 24rpx;
  }
}

.time-options {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
  margin-bottom: 20rpx;
  
  .time-option {
    padding: 16rpx 28rpx;
    background: #f9f9f9;
    border-radius: 40rpx;
    font-size: 26rpx;
    color: #666;
    border: 2rpx solid transparent;
    transition: all 0.2s ease;
    
    &.active {
      background: #ede4dc;
      color: #b8a696;
      border-color: #d9c7b8;
    }
  }
}

.selected-time-text {
  font-size: 26rpx;
  color: #999;
  margin-top: 16rpx;
}

.custom-time-picker {
  margin-top: 20rpx;
  
  .picker-trigger {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20rpx;
    background: #f9f9f9;
    border-radius: 12rpx;
    font-size: 28rpx;
    color: #666;
    
    .picker-arrow {
      color: #ccc;
      font-size: 32rpx;
    }
  }
}

.image-list {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  
  .image-item {
    position: relative;
    width: 180rpx;
    height: 180rpx;
    border-radius: 12rpx;
    overflow: hidden;
    
    &.add-btn {
      background: #f9f9f9;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2rpx dashed #ddd;
      
      .add-icon {
        font-size: 48rpx;
      }
    }
    
    .image-thumb {
      width: 100%;
      height: 100%;
    }
    
    .delete-btn {
      position: absolute;
      top: -8rpx;
      right: -8rpx;
      width: 40rpx;
      height: 40rpx;
      background: rgba(0, 0, 0, 0.6);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      
      .delete-icon {
        color: #ffffff;
        font-size: 28rpx;
        line-height: 1;
      }
    }
  }
}

.drafts-entry {
  display: flex;
  align-items: center;
  padding: 30rpx;
  margin: 0 30rpx 30rpx;
  background: #ffffff;
  border-radius: 16rpx;
  
  .drafts-icon {
    font-size: 36rpx;
    margin-right: 16rpx;
  }
  
  .drafts-text {
    flex: 1;
    font-size: 28rpx;
    color: #666;
  }
  
  .draft-count {
    background: #ee6b6e;
    color: #ffffff;
    font-size: 22rpx;
    min-width: 36rpx;
    height: 36rpx;
    line-height: 36rpx;
    text-align: center;
    border-radius: 18rpx;
    padding: 0 10rpx;
  }
}

.footer-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  background: #ffffff;
  padding: 20rpx 30rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  box-shadow: 0 -4rpx 20rpx rgba(0, 0, 0, 0.05);
  
  .save-btn {
    height: 88rpx;
    line-height: 88rpx;
    text-align: center;
    background: #d9c7b8;
    color: #ffffff;
    font-size: 32rpx;
    font-weight: 500;
    border-radius: 44rpx;
    
    &.disabled {
      opacity: 0.5;
    }
    
    &:active {
      opacity: 0.8;
    }
  }
}

.unsaved-tip {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: rgba(0, 0, 0, 0.7);
  color: #ffffff;
  padding: 20rpx 40rpx;
  border-radius: 12rpx;
  font-size: 26rpx;
  z-index: 999;
}
</style>
