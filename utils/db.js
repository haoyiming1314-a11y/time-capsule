/**
 * 数据库工具类
 * 封装本地数据持久化操作，App端使用SQLite，其他平台使用uni.storage
 * 数据包括：胶囊列表、草稿、设置等
 */

const DB_NAME = 'time_capsule_db'
const DB_VERSION = '1.0'

// 表名常量
const TABLE_CAPSULES = 'capsules'
const TABLE_DRAFTS = 'drafts'
const TABLE_SETTINGS = 'settings'

class DB {
  constructor() {
    this.db = null
    this.isSqliteAvailable = false
    this.storagePrefix = 'tc_'
  }

  /**
   * 初始化数据库
   * 所有平台统一使用 uni.storage，确保稳定兼容
   */
  initDB() {
    return new Promise((resolve) => {
      this.isSqliteAvailable = false
      this._initStorage().then(resolve)
    })
  }

  /**
   * 初始化storage模式
   */
  _initStorage() {
    return new Promise((resolve) => {
      // 胶囊表和草稿表初始化为数组
      const listKeys = [
        this.storagePrefix + TABLE_CAPSULES,
        this.storagePrefix + TABLE_DRAFTS
      ]
      listKeys.forEach(key => {
        const data = uni.getStorageSync(key)
        if (!data) {
          uni.setStorageSync(key, JSON.stringify([]))
        } else {
          // 校验数据格式是否正确
          try {
            const parsed = JSON.parse(data)
            if (!Array.isArray(parsed)) {
              uni.setStorageSync(key, JSON.stringify([]))
            }
          } catch (e) {
            uni.setStorageSync(key, JSON.stringify([]))
          }
        }
      })
      
      // 设置表初始化为对象
      const settingsKey = this.storagePrefix + TABLE_SETTINGS
      const settingsData = uni.getStorageSync(settingsKey)
      if (!settingsData) {
        uni.setStorageSync(settingsKey, JSON.stringify({}))
      } else {
        // 校验数据格式是否正确
        try {
          const parsed = JSON.parse(settingsData)
          if (Array.isArray(parsed) || typeof parsed !== 'object') {
            uni.setStorageSync(settingsKey, JSON.stringify({}))
          }
        } catch (e) {
          uni.setStorageSync(settingsKey, JSON.stringify({}))
        }
      }
      
      resolve()
    })
  }

  // ============ 胶囊相关操作 ============

  /**
   * 添加胶囊
   */
  addCapsule(capsule) {
    return new Promise((resolve, reject) => {
      const now = Date.now()
      const data = {
        title: capsule.title,
        content: capsule.content || '',
        images: JSON.stringify(capsule.images || []),
        unlock_time: capsule.unlockTime,
        create_time: now,
        is_unlocked: capsule.unlockTime <= now ? 1 : 0,
        notified: 0
      }

      if (this.isSqliteAvailable) {
        const sql = `INSERT INTO ${TABLE_CAPSULES} (title, content, images, unlock_time, create_time, is_unlocked, notified) VALUES (?, ?, ?, ?, ?, ?, ?)`
        this.db.executeSql({
          sql,
          args: [data.title, data.content, data.images, data.unlock_time, data.create_time, data.is_unlocked, data.notified],
          success: (res) => {
            resolve({ id: res.insertId, ...data, images: capsule.images || [] })
          },
          fail: reject
        })
      } else {
        const list = this._getStorageList(TABLE_CAPSULES)
        const id = list.length > 0 ? Math.max(...list.map(i => i.id)) + 1 : 1
        const item = { id, ...data, images: capsule.images || [] }
        list.push(item)
        this._setStorageList(TABLE_CAPSULES, list)
        resolve(item)
      }
    })
  }

  /**
   * 获取所有胶囊
   */
  getAllCapsules() {
    return new Promise((resolve) => {
      if (this.isSqliteAvailable) {
        const sql = `SELECT * FROM ${TABLE_CAPSULES} ORDER BY create_time DESC`
        this.db.executeSql({
          sql,
          success: (res) => {
            const list = res.rows.map(item => ({
              ...item,
              images: item.images ? JSON.parse(item.images) : []
            }))
            resolve(list)
          },
          fail: () => resolve([])
        })
      } else {
        const list = this._getStorageList(TABLE_CAPSULES)
        list.sort((a, b) => b.create_time - a.create_time)
        resolve(list)
      }
    })
  }

  /**
   * 根据ID获取胶囊
   */
  async getCapsuleById(id) {
    const allCapsules = await this.getAllCapsules()
    const item = allCapsules.find(i => String(i.id) === String(id))
    return item || null
  }

  /**
   * 更新胶囊解锁状态
   */
  updateCapsuleUnlocked(id, isUnlocked) {
    return new Promise((resolve, reject) => {
      if (this.isSqliteAvailable) {
        const sql = `UPDATE ${TABLE_CAPSULES} SET is_unlocked = ? WHERE id = ?`
        this.db.executeSql({
          sql,
          args: [isUnlocked ? 1 : 0, id],
          success: resolve,
          fail: reject
        })
      } else {
        const list = this._getStorageList(TABLE_CAPSULES)
        const index = list.findIndex(i => String(i.id) === String(id))
        if (index > -1) {
          list[index].is_unlocked = isUnlocked ? 1 : 0
          this._setStorageList(TABLE_CAPSULES, list)
        }
        resolve()
      }
    })
  }

  /**
   * 标记已通知
   */
  markCapsuleNotified(id) {
    return new Promise((resolve) => {
      if (this.isSqliteAvailable) {
        const sql = `UPDATE ${TABLE_CAPSULES} SET notified = 1 WHERE id = ?`
        this.db.executeSql({
          sql,
          args: [id],
          success: resolve,
          fail: () => resolve()
        })
      } else {
        const list = this._getStorageList(TABLE_CAPSULES)
        const index = list.findIndex(i => String(i.id) === String(id))
        if (index > -1) {
          list[index].notified = 1
          this._setStorageList(TABLE_CAPSULES, list)
        }
        resolve()
      }
    })
  }

  /**
   * 删除胶囊
   */
  deleteCapsule(id) {
    return new Promise((resolve, reject) => {
      if (this.isSqliteAvailable) {
        const sql = `DELETE FROM ${TABLE_CAPSULES} WHERE id = ?`
        this.db.executeSql({
          sql,
          args: [id],
          success: resolve,
          fail: reject
        })
      } else {
        let list = this._getStorageList(TABLE_CAPSULES)
        list = list.filter(i => String(i.id) !== String(id))
        this._setStorageList(TABLE_CAPSULES, list)
        resolve()
      }
    })
  }

  /**
   * 获取到期但未解锁的胶囊
   */
  getExpiredCapsules() {
    return new Promise((resolve) => {
      const now = Date.now()
      if (this.isSqliteAvailable) {
        const sql = `SELECT * FROM ${TABLE_CAPSULES} WHERE unlock_time <= ? AND is_unlocked = 0`
        this.db.executeSql({
          sql,
          args: [now],
          success: (res) => {
            const list = res.rows.map(item => ({
              ...item,
              images: item.images ? JSON.parse(item.images) : []
            }))
            resolve(list)
          },
          fail: () => resolve([])
        })
      } else {
        const list = this._getStorageList(TABLE_CAPSULES)
        resolve(list.filter(i => i.unlock_time <= now && i.is_unlocked === 0))
      }
    })
  }

  /**
   * 根据日期获取胶囊
   */
  getCapsulesByDate(timestamp) {
    return new Promise((resolve) => {
      const date = new Date(timestamp)
      const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
      const endOfDay = startOfDay + 24 * 60 * 60 * 1000 - 1

      if (this.isSqliteAvailable) {
        const sql = `SELECT * FROM ${TABLE_CAPSULES} WHERE create_time >= ? AND create_time <= ? ORDER BY create_time DESC`
        this.db.executeSql({
          sql,
          args: [startOfDay, endOfDay],
          success: (res) => {
            const list = res.rows.map(item => ({
              ...item,
              images: item.images ? JSON.parse(item.images) : []
            }))
            resolve(list)
          },
          fail: () => resolve([])
        })
      } else {
        const list = this._getStorageList(TABLE_CAPSULES)
        resolve(list.filter(i => i.create_time >= startOfDay && i.create_time <= endOfDay).sort((a, b) => b.create_time - a.create_time))
      }
    })
  }

  /**
   * 获取指定时间范围内的胶囊
   */
  getCapsulesByDateRange(startTime, endTime) {
    return new Promise((resolve) => {
      if (this.isSqliteAvailable) {
        const sql = `SELECT * FROM ${TABLE_CAPSULES} WHERE create_time >= ? AND create_time <= ? ORDER BY create_time DESC`
        this.db.executeSql({
          sql,
          args: [startTime, endTime],
          success: (res) => {
            const list = res.rows.map(item => ({
              ...item,
              images: item.images ? JSON.parse(item.images) : []
            }))
            resolve(list)
          },
          fail: () => resolve([])
        })
      } else {
        const list = this._getStorageList(TABLE_CAPSULES)
        resolve(list.filter(i => i.create_time >= startTime && i.create_time <= endTime).sort((a, b) => b.create_time - a.create_time))
      }
    })
  }

  /**
   * 获取某月有胶囊的日期
   */
  getCapsuleDaysInMonth(year, month) {
    return new Promise((resolve) => {
      const startOfMonth = new Date(year, month, 1).getTime()
      const endOfMonth = new Date(year, month + 1, 0, 23, 59, 59).getTime()

      if (this.isSqliteAvailable) {
        const sql = `SELECT DISTINCT create_time FROM ${TABLE_CAPSULES} WHERE create_time >= ? AND create_time <= ?`
        this.db.executeSql({
          sql,
          args: [startOfMonth, endOfMonth],
          success: (res) => {
            const days = new Set()
            res.rows.forEach(item => {
              const d = new Date(item.create_time)
              days.add(d.getDate())
            })
            resolve(Array.from(days))
          },
          fail: () => resolve([])
        })
      } else {
        const list = this._getStorageList(TABLE_CAPSULES)
        const days = new Set()
        list.forEach(item => {
          if (item.create_time >= startOfMonth && item.create_time <= endOfMonth) {
            const d = new Date(item.create_time)
            days.add(d.getDate())
          }
        })
        resolve(Array.from(days))
      }
    })
  }

  // ============ 草稿相关操作 ============

  /**
   * 添加或更新草稿
   */
  saveDraft(draft) {
    return new Promise((resolve, reject) => {
      const now = Date.now()
      const data = {
        title: draft.title || '',
        content: draft.content || '',
        images: JSON.stringify(draft.images || []),
        unlock_time: draft.unlockTime || 0,
        update_time: now
      }

      if (this.isSqliteAvailable) {
        if (draft.id) {
          const sql = `UPDATE ${TABLE_DRAFTS} SET title = ?, content = ?, images = ?, unlock_time = ?, update_time = ? WHERE id = ?`
          this.db.executeSql({
            sql,
            args: [data.title, data.content, data.images, data.unlock_time, data.update_time, draft.id],
            success: () => resolve({ id: draft.id, ...data, images: draft.images || [] }),
            fail: reject
          })
        } else {
          const sql = `INSERT INTO ${TABLE_DRAFTS} (title, content, images, unlock_time, update_time) VALUES (?, ?, ?, ?, ?)`
          this.db.executeSql({
            sql,
            args: [data.title, data.content, data.images, data.unlock_time, data.update_time],
            success: (res) => {
              resolve({ id: res.insertId, ...data, images: draft.images || [] })
            },
            fail: reject
          })
        }
      } else {
        const list = this._getStorageList(TABLE_DRAFTS)
        if (draft.id) {
          const index = list.findIndex(i => i.id === draft.id)
          if (index > -1) {
            list[index] = { ...list[index], ...data, images: draft.images || [] }
          }
          this._setStorageList(TABLE_DRAFTS, list)
          resolve(list[index])
        } else {
          const id = list.length > 0 ? Math.max(...list.map(i => i.id)) + 1 : 1
          const item = { id, ...data, images: draft.images || [] }
          list.push(item)
          this._setStorageList(TABLE_DRAFTS, list)
          resolve(item)
        }
      }
    })
  }

  /**
   * 获取所有草稿
   */
  getAllDrafts() {
    return new Promise((resolve) => {
      if (this.isSqliteAvailable) {
        const sql = `SELECT * FROM ${TABLE_DRAFTS} ORDER BY update_time DESC`
        this.db.executeSql({
          sql,
          success: (res) => {
            const list = res.rows.map(item => ({
              ...item,
              images: item.images ? JSON.parse(item.images) : []
            }))
            resolve(list)
          },
          fail: () => resolve([])
        })
      } else {
        const list = this._getStorageList(TABLE_DRAFTS)
        list.sort((a, b) => b.update_time - a.update_time)
        resolve(list)
      }
    })
  }

  /**
   * 根据ID获取草稿
   */
  getDraftById(id) {
    return new Promise((resolve) => {
      if (this.isSqliteAvailable) {
        const sql = `SELECT * FROM ${TABLE_DRAFTS} WHERE id = ?`
        this.db.executeSql({
          sql,
          args: [id],
          success: (res) => {
            if (res.rows && res.rows.length > 0) {
              const item = {
                ...res.rows[0],
                images: res.rows[0].images ? JSON.parse(res.rows[0].images) : []
              }
              resolve(item)
            } else {
              resolve(null)
            }
          },
          fail: () => resolve(null)
        })
      } else {
        const list = this._getStorageList(TABLE_DRAFTS)
        const item = list.find(i => i.id === parseInt(id))
        resolve(item || null)
      }
    })
  }

  /**
   * 删除草稿
   */
  deleteDraft(id) {
    return new Promise((resolve, reject) => {
      if (this.isSqliteAvailable) {
        const sql = `DELETE FROM ${TABLE_DRAFTS} WHERE id = ?`
        this.db.executeSql({
          sql,
          args: [id],
          success: resolve,
          fail: reject
        })
      } else {
        let list = this._getStorageList(TABLE_DRAFTS)
        list = list.filter(i => i.id !== parseInt(id))
        this._setStorageList(TABLE_DRAFTS, list)
        resolve()
      }
    })
  }

  // ============ 设置相关操作 ============

  /**
   * 获取设置
   */
  getSetting(key, defaultValue = null) {
    return new Promise((resolve) => {
      if (this.isSqliteAvailable) {
        const sql = `SELECT value FROM ${TABLE_SETTINGS} WHERE key = ?`
        this._executeSql(sql, [key]).then((res) => {
          if (res && res.length > 0) {
            resolve(res[0].value)
          } else {
            resolve(defaultValue)
          }
        }).catch(() => resolve(defaultValue))
      } else {
        const settings = this._getStorageObject(TABLE_SETTINGS)
        resolve(settings[key] !== undefined ? settings[key] : defaultValue)
      }
    })
  }

  /**
   * 设置配置
   */
  setSetting(key, value) {
    return new Promise((resolve, reject) => {
      if (this.isSqliteAvailable) {
        const sql = `INSERT OR REPLACE INTO ${TABLE_SETTINGS} (key, value) VALUES (?, ?)`
        this._executeSql(sql, [key, String(value)]).then(resolve).catch(reject)
      } else {
        const settings = this._getStorageObject(TABLE_SETTINGS)
        settings[key] = String(value)
        this._setStorageObject(TABLE_SETTINGS, settings)
        resolve()
      }
    })
  }

  /**
   * 清除所有数据
   */
  clearAllData() {
    return new Promise((resolve, reject) => {
      if (this.isSqliteAvailable) {
        const sqlList = [
          `DELETE FROM ${TABLE_CAPSULES}`,
          `DELETE FROM ${TABLE_DRAFTS}`,
          `DELETE FROM ${TABLE_SETTINGS}`
        ]
        let count = 0
        sqlList.forEach(sql => {
          this.db.executeSql({
            sql,
            success: () => {
              count++
              if (count === sqlList.length) resolve()
            },
            fail: reject
          })
        })
      } else {
        uni.removeStorageSync(this.storagePrefix + TABLE_CAPSULES)
        uni.removeStorageSync(this.storagePrefix + TABLE_DRAFTS)
        uni.removeStorageSync(this.storagePrefix + TABLE_SETTINGS)
        this._initStorage().then(resolve)
      }
    })
  }

  // ============ 私有方法 ============

  _getStorageList(table) {
    try {
      const data = uni.getStorageSync(this.storagePrefix + table)
      return data ? JSON.parse(data) : []
    } catch (e) {
      return []
    }
  }

  _setStorageList(table, list) {
    uni.setStorageSync(this.storagePrefix + table, JSON.stringify(list))
  }

  _getStorageObject(table) {
    try {
      const data = uni.getStorageSync(this.storagePrefix + table)
      return data ? JSON.parse(data) : {}
    } catch (e) {
      return {}
    }
  }

  _setStorageObject(table, obj) {
    uni.setStorageSync(this.storagePrefix + table, JSON.stringify(obj))
  }
}

const db = new DB()
export default db
