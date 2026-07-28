<template>
  <view v-if="visible" class="action-sheet-mask" @click="handleClose">
    <view class="action-sheet-content" @click.stop>
      <view class="action-sheet-title" v-if="title">{{ title }}</view>
      <view class="action-list">
        <view 
          v-for="(item, index) in actions" 
          :key="index"
          class="action-item"
          :class="{ danger: item.danger }"
          @click="handleAction(item, index)"
        >
          {{ item.text }}
        </view>
      </view>
      <view class="action-cancel" @click="handleClose">取消</view>
    </view>
  </view>
</template>

<script>
export default {
  name: 'ActionSheet',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    title: {
      type: String,
      default: ''
    },
    actions: {
      type: Array,
      default: () => []
    }
  },
  methods: {
    handleAction(item, index) {
      this.$emit('action', item, index)
      this.$emit('update:visible', false)
    },
    handleClose() {
      this.$emit('close')
      this.$emit('update:visible', false)
    }
  }
}
</script>

<style lang="scss" scoped>
.action-sheet-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: flex-end;
  z-index: 999;
}

.action-sheet-content {
  width: 100%;
  background: #f5f5f5;
  border-radius: 24rpx 24rpx 0 0;
  padding-bottom: env(safe-area-inset-bottom);
}

.action-sheet-title {
  padding: 30rpx;
  font-size: 26rpx;
  color: #999;
  text-align: center;
  background: #ffffff;
  border-radius: 24rpx 24rpx 0 0;
}

.action-list {
  background: #ffffff;
  margin-top: 2rpx;
  
  .action-item {
    padding: 30rpx;
    font-size: 32rpx;
    color: #333;
    text-align: center;
    border-bottom: 2rpx solid #f5f5f5;
    
    &.danger {
      color: #ee6b6e;
    }
    
    &:last-child {
      border-bottom: none;
    }
  }
}

.action-cancel {
  margin-top: 16rpx;
  padding: 30rpx;
  font-size: 32rpx;
  color: #666;
  text-align: center;
  background: #ffffff;
}
</style>
