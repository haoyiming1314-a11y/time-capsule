<script>
import db from '@/utils/db.js'
import { checkExpiredCapsules } from '@/utils/notification.js'
import { hasPassword } from '@/utils/password.js'

export default {
  onLaunch: async function() {
    console.log('App Launch')
    
    // 初始化数据库
    await db.initDB()
    
    // 检查是否设置了密码
    const hasPwd = await hasPassword()
    if (hasPwd) {
      // 有密码，重定向到密码锁页面
      setTimeout(() => {
        uni.redirectTo({
          url: '/pages/lock/lock'
        })
      }, 100)
    }
    
    // 检查过期胶囊
    checkExpiredCapsules()
  },
  onShow: function() {
    console.log('App Show')
    checkExpiredCapsules()
  },
  onHide: function() {
    console.log('App Hide')
  },
  globalData: {}
}
</script>

<style lang="scss">
page {
  background-color: #f9f9f9;
  color: #333333;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  font-size: 28rpx;
}

/* 通用工具类 */
.flex {
  display: flex;
}
.flex-center {
  display: flex;
  align-items: center;
  justify-content: center;
}
.flex-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.flex-column {
  display: flex;
  flex-direction: column;
}
.text-center {
  text-align: center;
}
.text-primary {
  color: #d9c7b8;
}
.text-secondary {
  color: #999999;
}
.text-danger {
  color: #ee6b6e;
}
.mt-20 {
  margin-top: 20rpx;
}
.mt-30 {
  margin-top: 30rpx;
}
.mb-20 {
  margin-bottom: 20rpx;
}
.p-30 {
  padding: 30rpx;
}
</style>
