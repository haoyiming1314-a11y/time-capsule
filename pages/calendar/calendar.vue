<template>
  <view class="calendar-page">
    <view class="calendar-header">
      <view class="month-nav">
        <view class="nav-btn" @click="prevYear">
          <text class="nav-icon">«</text>
        </view>
        <view class="nav-btn" @click="prevMonth">
          <text class="nav-icon">‹</text>
        </view>
        <view class="month-text" @click="showYearPicker">
          {{ currentYear }}年 {{ currentMonth + 1 }}月
          <text class="year-arrow">▾</text>
        </view>
        <view class="nav-btn" @click="nextMonth">
          <text class="nav-icon">›</text>
        </view>
        <view class="nav-btn" @click="nextYear">
          <text class="nav-icon">»</text>
        </view>
      </view>
      
      <view class="month-stats">
        <view class="stat-item">
          <text class="stat-num">{{ monthStats.total }}</text>
          <text class="stat-label">总胶囊</text>
        </view>
        <view class="stat-divider"></view>
        <view class="stat-item">
          <text class="stat-num unlocked">{{ monthStats.unlocked }}</text>
          <text class="stat-label">已解封</text>
        </view>
        <view class="stat-divider"></view>
        <view class="stat-item">
          <text class="stat-num locked">{{ monthStats.locked }}</text>
          <text class="stat-label">未解封</text>
        </view>
      </view>
    </view>
    
    <!-- 图例 -->
    <view class="legend">
      <view class="legend-item">
        <view class="legend-dot unlocked"></view>
        <text class="legend-text">已解封</text>
      </view>
      <view class="legend-item">
        <view class="legend-dot locked"></view>
        <text class="legend-text">未解封</text>
      </view>
      <view class="legend-item">
        <view class="legend-dot both"></view>
        <text class="legend-text">均有</text>
      </view>
    </view>
    
    <!-- 星期标题 -->
    <view class="weekdays">
      <view 
        class="weekday-item" 
        v-for="(day, index) in weekdays" 
        :key="index"
        :class="{ weekend: index === 0 || index === 6 }"
      >
        {{ day }}
      </view>
    </view>
    
    <!-- 日历网格 -->
    <view class="calendar-grid">
      <view class="calendar-week" v-for="(week, weekIndex) in calendarWeeks" :key="weekIndex">
        <view 
          class="calendar-day" 
          v-for="(day, dayIndex) in week" 
          :key="dayIndex"
          :class="{
            'other-month': !day,
            'today': day === today && currentMonth === todayMonth && currentYear === todayYear,
            'has-unlocked': day && unlockedDays.includes(day) && !lockedDays.includes(day),
            'has-locked': day && lockedDays.includes(day) && !unlockedDays.includes(day),
            'has-both': day && unlockedDays.includes(day) && lockedDays.includes(day),
            'selected': day === selectedDay
          }"
          @click="day && selectDay(day)"
        >
          <text v-if="day" class="day-text">{{ day }}</text>
          <view 
            v-if="day && (unlockedDays.includes(day) || lockedDays.includes(day))" 
            class="dot"
            :class="{
              'unlocked': unlockedDays.includes(day) && !lockedDays.includes(day),
              'locked': lockedDays.includes(day) && !unlockedDays.includes(day),
              'both': unlockedDays.includes(day) && lockedDays.includes(day)
            }"
          ></view>
        </view>
      </view>
    </view>
    
    <!-- 当天胶囊列表 -->
    <view class="day-capsules" v-if="selectedDay">
      <view class="day-title">
        {{ currentYear }}年{{ currentMonth + 1 }}月{{ selectedDay }}日 
        <text class="capsule-count"> 共有 {{ dayCapsules.length }} 颗胶囊</text>
        <text v-if="dayCapsules.length > 0" class="back-today" @click="goBackToday">回到今天</text>
      </view>
      
      <view v-if="dayCapsules.length > 0" class="capsule-list">
        <view 
          class="capsule-item" 
          v-for="item in dayCapsules" 
          :key="item.id"
          @click="goToDetail(item.id)"
        >
          <view class="item-icon" :class="{ unlocked: item.is_unlocked === 1 }">
            {{ item.is_unlocked === 1 ? '📦' : '🔒' }}
          </view>
          <view class="item-content">
            <view class="item-title" :class="{ blur: item.is_unlocked !== 1 }">
              {{ item.title || '（无标题）' }}
            </view>
            <view class="item-meta">
              创建于 {{ formatDate(item.create_time, 'HH:mm') }}
              <text v-if="item.is_unlocked === 1" class="status unlocked"> · 已解封</text>
              <text v-else class="status locked"> · 未解封</text>
            </view>
          </view>
          <view class="item-arrow">›</view>
        </view>
      </view>
      
      <empty-state
        v-else
        icon="📅"
        text="这一天没有胶囊"
      ></empty-state>
    </view>
    
    <!-- 年份选择器 -->
    <view v-if="showYearModal" class="year-picker-mask" @click="showYearModal = false">
      <view class="year-picker" @click.stop>
        <view class="picker-header">
          <text class="picker-title">选择年份</text>
          <view class="picker-close" @click="showYearModal = false">✕</view>
        </view>
        <scroll-view class="year-list" scroll-y>
          <view 
            v-for="year in yearOptions" 
            :key="year"
            class="year-item"
            :class="{ active: year === currentYear }"
            @click="selectYear(year)"
          >
            {{ year }}年
          </view>
        </scroll-view>
      </view>
    </view>
  </view>
</template>

<script>
import EmptyState from '@/components/empty-state/empty-state.vue'
import db from '@/utils/db.js'
import { formatDate, generateCalendar, isToday } from '@/utils/util.js'

export default {
  components: {
    EmptyState
  },
  data() {
    const now = new Date()
    const currentYear = now.getFullYear()
    return {
      weekdays: ['日', '一', '二', '三', '四', '五', '六'],
      currentYear: currentYear,
      currentMonth: now.getMonth(),
      today: now.getDate(),
      todayMonth: now.getMonth(),
      todayYear: currentYear,
      selectedDay: now.getDate(),
      calendarWeeks: [],
      capsuleDays: [],
      unlockedDays: [],
      lockedDays: [],
      dayCapsules: [],
      monthStats: {
        total: 0,
        unlocked: 0,
        locked: 0
      },
      showYearModal: false,
      yearOptions: []
    }
  },
  onLoad() {
    this.initYearOptions()
  },
  onShow() {
    this.initCalendar()
    this.loadCapsuleDays()
    this.loadDayCapsules()
  },
  methods: {
    formatDate,
    
    initYearOptions() {
      const years = []
      const currentYear = new Date().getFullYear()
      // 从当前年份往前推10年，往后推10年
      for (let y = currentYear - 10; y <= currentYear + 10; y++) {
        years.push(y)
      }
      this.yearOptions = years
    },
    
    initCalendar() {
      this.calendarWeeks = generateCalendar(this.currentYear, this.currentMonth)
    },
    
    async loadCapsuleDays() {
      const startOfMonth = new Date(this.currentYear, this.currentMonth, 1).getTime()
      const endOfMonth = new Date(this.currentYear, this.currentMonth + 1, 0, 23, 59, 59).getTime()
      
      // 获取当月所有胶囊
      const capsules = await db.getCapsulesByDateRange(startOfMonth, endOfMonth)
      
      const unlockedSet = new Set()
      const lockedSet = new Set()
      const allSet = new Set()
      
      let unlockedCount = 0
      let lockedCount = 0
      
      capsules.forEach(item => {
        const d = new Date(item.create_time)
        const day = d.getDate()
        allSet.add(day)
        
        if (item.is_unlocked === 1) {
          unlockedSet.add(day)
          unlockedCount++
        } else {
          lockedSet.add(day)
          lockedCount++
        }
      })
      
      this.capsuleDays = Array.from(allSet)
      this.unlockedDays = Array.from(unlockedSet)
      this.lockedDays = Array.from(lockedSet)
      this.monthStats = {
        total: capsules.length,
        unlocked: unlockedCount,
        locked: lockedCount
      }
    },
    
    async loadDayCapsules() {
      if (!this.selectedDay) return
      
      const timestamp = new Date(this.currentYear, this.currentMonth, this.selectedDay).getTime()
      this.dayCapsules = await db.getCapsulesByDate(timestamp)
    },
    
    prevMonth() {
      if (this.currentMonth === 0) {
        this.currentYear--
        this.currentMonth = 11
      } else {
        this.currentMonth--
      }
      this.selectedDay = null
      this.initCalendar()
      this.loadCapsuleDays()
      this.dayCapsules = []
    },
    
    nextMonth() {
      if (this.currentMonth === 11) {
        this.currentYear++
        this.currentMonth = 0
      } else {
        this.currentMonth++
      }
      this.selectedDay = null
      this.initCalendar()
      this.loadCapsuleDays()
      this.dayCapsules = []
    },
    
    prevYear() {
      this.currentYear--
      this.selectedDay = null
      this.initCalendar()
      this.loadCapsuleDays()
      this.dayCapsules = []
    },
    
    nextYear() {
      this.currentYear++
      this.selectedDay = null
      this.initCalendar()
      this.loadCapsuleDays()
      this.dayCapsules = []
    },
    
    showYearPicker() {
      this.showYearModal = true
    },
    
    selectYear(year) {
      this.currentYear = year
      this.selectedDay = null
      this.showYearModal = false
      this.initCalendar()
      this.loadCapsuleDays()
      this.dayCapsules = []
    },
    
    selectDay(day) {
      this.selectedDay = day
      this.loadDayCapsules()
    },
    
    goBackToday() {
      this.currentYear = this.todayYear
      this.currentMonth = this.todayMonth
      this.selectedDay = this.today
      this.initCalendar()
      this.loadCapsuleDays()
      this.loadDayCapsules()
    },
    
    goToDetail(id) {
      uni.navigateTo({
        url: `/pages/detail/detail?id=${id}`
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.calendar-page {
  min-height: 100vh;
  background: #f9f9f9;
}

.calendar-header {
  background: #ffffff;
  padding: 30rpx 30rpx 20rpx;
  
  .month-nav {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 20rpx;
    margin-bottom: 24rpx;
    
    .nav-btn {
      width: 60rpx;
      height: 60rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      
      .nav-icon {
        font-size: 36rpx;
        color: #666;
        line-height: 1;
      }
      
      &:active {
        opacity: 0.5;
      }
    }
    
    .month-text {
      font-size: 36rpx;
      font-weight: 600;
      color: #333;
      min-width: 240rpx;
      text-align: center;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8rpx;
      
      .year-arrow {
        font-size: 20rpx;
        color: #999;
      }
    }
  }
  
  .month-stats {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16rpx 0;
    background: #fafafa;
    border-radius: 12rpx;
    
    .stat-item {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      
      .stat-num {
        font-size: 32rpx;
        font-weight: 600;
        color: #333;
        margin-bottom: 4rpx;
        
        &.unlocked {
          color: #7bc67b;
        }
        
        &.locked {
          color: #b8a696;
        }
      }
      
      .stat-label {
        font-size: 22rpx;
        color: #999;
      }
    }
    
    .stat-divider {
      width: 1rpx;
      height: 40rpx;
      background: #e8e8e8;
    }
  }
}

.legend {
  display: flex;
  justify-content: center;
  gap: 30rpx;
  padding: 16rpx 0;
  background: #ffffff;
  border-top: 1rpx solid #f5f5f5;
  
  .legend-item {
    display: flex;
    align-items: center;
    gap: 8rpx;
    
    .legend-dot {
      width: 12rpx;
      height: 12rpx;
      border-radius: 50%;
      
      &.unlocked {
        background: #7bc67b;
      }
      
      &.locked {
        background: #d9c7b8;
      }
      
      &.both {
        background: linear-gradient(135deg, #7bc67b 50%, #d9c7b8 50%);
      }
    }
    
    .legend-text {
      font-size: 22rpx;
      color: #999;
    }
  }
}

.weekdays {
  display: flex;
  background: #ffffff;
  padding: 10rpx 20rpx 16rpx;
  
  .weekday-item {
    flex: 1;
    text-align: center;
    font-size: 26rpx;
    color: #999;
    
    &.weekend {
      color: #ee6b6e;
    }
  }
}

.calendar-grid {
  background: #ffffff;
  padding: 0 20rpx 30rpx;
  border-radius: 0 0 20rpx 20rpx;
  margin-bottom: 20rpx;
  
  .calendar-week {
    display: flex;
  }
  
  .calendar-day {
    flex: 1;
    height: 80rpx;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    position: relative;
    
    &.other-month {
      opacity: 0;
    }
    
    .day-text {
      font-size: 28rpx;
      color: #333;
    }
    
    &.today {
      .day-text {
        color: #d9c7b8;
        font-weight: 600;
      }
    }
    
    &.selected {
      .day-text {
        width: 60rpx;
        height: 60rpx;
        line-height: 60rpx;
        text-align: center;
        background: #d9c7b8;
        color: #ffffff;
        border-radius: 50%;
      }
    }
    
    .dot {
      position: absolute;
      bottom: 8rpx;
      width: 10rpx;
      height: 10rpx;
      border-radius: 50%;
      
      &.unlocked {
        background: #7bc67b;
      }
      
      &.locked {
        background: #d9c7b8;
      }
      
      &.both {
        background: linear-gradient(135deg, #7bc67b 50%, #d9c7b8 50%);
      }
    }
    
    &.selected .dot {
      background: #ffffff !important;
    }
  }
}

.day-capsules {
  padding: 0 30rpx 40rpx;
  
  .day-title {
    font-size: 26rpx;
    color: #999;
    margin-bottom: 20rpx;
    display: flex;
    align-items: center;
    
    .capsule-count {
      color: #b8a696;
    }
    
    .back-today {
      margin-left: auto;
      color: #d9c7b8;
      font-size: 24rpx;
    }
  }
  
  .capsule-list {
    .capsule-item {
      display: flex;
      align-items: center;
      background: #ffffff;
      padding: 24rpx;
      border-radius: 16rpx;
      margin-bottom: 16rpx;
      
      .item-icon {
        width: 80rpx;
        height: 80rpx;
        background: #f5f0ec;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 40rpx;
        margin-right: 20rpx;
        
        &.unlocked {
          background: #eaf6ea;
        }
      }
      
      .item-content {
        flex: 1;
        
        .item-title {
          font-size: 30rpx;
          font-weight: 500;
          color: #333;
          margin-bottom: 8rpx;
          
          &.blur {
            filter: blur(6rpx);
            user-select: none;
          }
        }
        
        .item-meta {
          font-size: 24rpx;
          color: #999;
          
          .status {
            &.unlocked {
              color: #7bc67b;
            }
            &.locked {
              color: #999;
            }
          }
        }
      }
      
      .item-arrow {
        font-size: 36rpx;
        color: #ccc;
      }
    }
  }
}

.year-picker-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  
  .year-picker {
    width: 500rpx;
    max-height: 600rpx;
    background: #ffffff;
    border-radius: 20rpx;
    overflow: hidden;
    
    .picker-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 30rpx;
      border-bottom: 1rpx solid #f5f5f5;
      
      .picker-title {
        font-size: 32rpx;
        font-weight: 600;
        color: #333;
      }
      
      .picker-close {
        font-size: 32rpx;
        color: #999;
        padding: 10rpx;
      }
    }
    
    .year-list {
      max-height: 480rpx;
      
      .year-item {
        padding: 28rpx 30rpx;
        font-size: 30rpx;
        color: #333;
        text-align: center;
        border-bottom: 1rpx solid #f9f9f9;
        
        &.active {
          color: #d9c7b8;
          font-weight: 600;
          background: #faf7f5;
        }
        
        &:last-child {
          border-bottom: none;
        }
        
        &:active {
          background: #f5f5f5;
        }
      }
    }
  }
}
</style>
