<template>
  <view v-if="visible" class="modal-mask" @click="handleMaskClick">
    <view class="modal-content" @click.stop>
      <view class="modal-title">{{ title }}</view>
      <view class="modal-body">
        <slot></slot>
        <view v-if="content" class="modal-text">{{ content }}</view>
      </view>
      <view class="modal-footer">
        <view class="btn btn-cancel" @click="handleCancel">{{ cancelText }}</view>
        <view class="btn btn-confirm" :style="{ background: confirmColor }" @click="handleConfirm">{{ confirmText }}</view>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  name: 'ConfirmModal',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    title: {
      type: String,
      default: '提示'
    },
    content: {
      type: String,
      default: ''
    },
    cancelText: {
      type: String,
      default: '取消'
    },
    confirmText: {
      type: String,
      default: '确定'
    },
    confirmColor: {
      type: String,
      default: '#d9c7b8'
    },
    maskClosable: {
      type: Boolean,
      default: false
    }
  },
  methods: {
    handleCancel() {
      this.$emit('cancel')
      this.$emit('update:visible', false)
    },
    handleConfirm() {
      this.$emit('confirm')
    },
    handleMaskClick() {
      if (this.maskClosable) {
        this.handleCancel()
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.modal-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
}

.modal-content {
  width: 600rpx;
  background: #ffffff;
  border-radius: 24rpx;
  padding: 40rpx 30rpx 30rpx;
}

.modal-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #333;
  text-align: center;
  margin-bottom: 30rpx;
}

.modal-body {
  margin-bottom: 40rpx;
  
  .modal-text {
    font-size: 28rpx;
    color: #666;
    text-align: center;
    line-height: 1.6;
  }
}

.modal-footer {
  display: flex;
  gap: 20rpx;
  
  .btn {
    flex: 1;
    height: 80rpx;
    line-height: 80rpx;
    text-align: center;
    border-radius: 12rpx;
    font-size: 28rpx;
    
    &.btn-cancel {
      background: #f5f5f5;
      color: #999;
      border: 2rpx solid #eee;
    }
    
    &.btn-confirm {
      color: #ffffff;
    }
  }
}
</style>
