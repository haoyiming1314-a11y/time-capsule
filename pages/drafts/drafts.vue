<template>
  <view class="drafts-page">
    <view v-if="drafts.length > 0" class="drafts-header">
      <view class="drafts-count">
        共 <text class="count-num">{{ drafts.length }}</text> 篇草稿
      </view>
      <view class="clear-btn" @click="clearAllDrafts">
        <text>清空全部</text>
      </view>
    </view>
    
    <view v-if="drafts.length > 0" class="draft-list">
      <view 
        class="draft-item" 
        v-for="item in drafts" 
        :key="item.id"
        @click="editDraft(item.id)"
        @longpress="showDraftActions(item)"
      >
        <view class="draft-header">
          <view class="draft-title">{{ item.title || '无标题草稿' }}</view>
          <view class="draft-time">{{ formatDate(item.update_time, 'MM-DD HH:mm') }}</view>
        </view>
        <view class="draft-preview" v-if="item.content">
          {{ item.content.slice(0, 50) }}{{ item.content.length > 50 ? '...' : '' }}
        </view>
        <view class="draft-preview empty-preview" v-else>
          （无文字内容）
        </view>
        <view class="draft-meta">
          <text v-if="item.images && item.images.length > 0" class="image-count">
            {{ item.images.length }}张图片
          </text>
          <text v-if="item.unlock_time > 0" class="unlock-time">
            预计 {{ formatDate(item.unlock_time, 'YYYY-MM-DD') }} 解封
          </text>
          <text v-else class="unlock-time no-set">
            未设置解封时间
          </text>
        </view>
        <view class="draft-actions">
          <view class="action-btn" @click.stop="editDraft(item.id)">
            <text>✏️ 继续编辑</text>
          </view>
          <view class="action-btn delete" @click.stop="deleteSingleDraft(item.id)">
            <text>🗑️ 删除</text>
          </view>
        </view>
      </view>
    </view>
    
    <empty-state
      v-else
      icon="📝"
      text="暂无草稿"
      sub-text="编辑内容时会自动保存为草稿"
    ></empty-state>
    
    <confirm-modal
      :visible="showDeleteModal"
      title="删除草稿"
      :content="deleteModalContent"
      confirm-color="#ee6b6e"
      @confirm="confirmDelete"
      @cancel="showDeleteModal = false"
      @update:visible="(val) => showDeleteModal = val"
    ></confirm-modal>
  </view>
</template>

<script>
import EmptyState from '@/components/empty-state/empty-state.vue'
import ConfirmModal from '@/components/confirm-modal/confirm-modal.vue'
import db from '@/utils/db.js'
import { formatDate, showModal } from '@/utils/util.js'

export default {
  components: {
    EmptyState,
    ConfirmModal
  },
  data() {
    return {
      drafts: [],
      showDeleteModal: false,
      currentDraftId: null,
      deleteAll: false
    }
  },
  computed: {
    deleteModalContent() {
      if (this.deleteAll) {
        return '确定要清空所有草稿吗？此操作不可恢复。'
      }
      return '确定要删除这篇草稿吗？'
    }
  },
  onShow() {
    this.loadDrafts()
  },
  methods: {
    formatDate,
    
    async loadDrafts() {
      this.drafts = await db.getAllDrafts()
    },
    
    editDraft(id) {
      uni.navigateTo({
        url: `/pages/create/create?draftId=${id}`
      })
    },
    
    showDraftActions(item) {
      uni.showActionSheet({
        itemList: ['继续编辑', '删除草稿'],
        success: (res) => {
          if (res.tapIndex === 0) {
            this.editDraft(item.id)
          } else if (res.tapIndex === 1) {
            this.deleteSingleDraft(item.id)
          }
        }
      })
    },
    
    deleteSingleDraft(id) {
      this.currentDraftId = id
      this.deleteAll = false
      this.showDeleteModal = true
    },
    
    clearAllDrafts() {
      this.deleteAll = true
      this.currentDraftId = null
      this.showDeleteModal = true
    },
    
    async confirmDelete() {
      if (this.deleteAll) {
        // 清空全部
        for (const draft of this.drafts) {
          await db.deleteDraft(draft.id)
        }
        this.drafts = []
        showToast('已清空全部草稿', 'success')
      } else if (this.currentDraftId) {
        await db.deleteDraft(this.currentDraftId)
        this.loadDrafts()
        showToast('已删除', 'success')
      }
      this.showDeleteModal = false
      this.currentDraftId = null
      this.deleteAll = false
    }
  }
}
</script>

<style lang="scss" scoped>
.drafts-page {
  min-height: 100vh;
  background: #f9f9f9;
  padding: 20rpx 30rpx;
  padding-bottom: 60rpx;
}

.drafts-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 10rpx 20rpx;
  
  .drafts-count {
    font-size: 26rpx;
    color: #999;
    
    .count-num {
      color: #b8a696;
      font-weight: 600;
    }
  }
  
  .clear-btn {
    font-size: 26rpx;
    color: #ee6b6e;
    padding: 10rpx 20rpx;
  }
}

.draft-list {
  .draft-item {
    background: #ffffff;
    border-radius: 16rpx;
    padding: 24rpx;
    margin-bottom: 20rpx;
    
    .draft-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12rpx;
      
      .draft-title {
        font-size: 30rpx;
        font-weight: 500;
        color: #333;
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      
      .draft-time {
        font-size: 22rpx;
        color: #ccc;
        margin-left: 20rpx;
        flex-shrink: 0;
      }
    }
    
    .draft-preview {
      font-size: 26rpx;
      color: #999;
      line-height: 1.5;
      margin-bottom: 12rpx;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      overflow: hidden;
      
      &.empty-preview {
        color: #ccc;
        font-style: italic;
      }
    }
    
    .draft-meta {
      display: flex;
      gap: 16rpx;
      font-size: 22rpx;
      color: #b8a696;
      margin-bottom: 16rpx;
      
      .image-count,
      .unlock-time {
        background: #f5f0ec;
        padding: 4rpx 12rpx;
        border-radius: 6rpx;
        
        &.no-set {
          background: #f5f5f5;
          color: #ccc;
        }
      }
    }
    
    .draft-actions {
      display: flex;
      gap: 20rpx;
      padding-top: 16rpx;
      border-top: 1rpx solid #f5f5f5;
      
      .action-btn {
        flex: 1;
        text-align: center;
        padding: 12rpx 0;
        font-size: 26rpx;
        color: #666;
        background: #f9f9f9;
        border-radius: 10rpx;
        
        &.delete {
          color: #ee6b6e;
        }
        
        &:active {
          opacity: 0.7;
        }
      }
    }
  }
}
</style>
