/**
 * 密码锁工具
 * 管理APP启动密码、指纹解锁
 */
import db from './db.js'

const PASSWORD_KEY = 'app_password'
const FINGERPRINT_KEY = 'fingerprint_enabled'
const NOTIFICATION_KEY = 'notification_enabled'
const DEFAULT_UNLOCK_DAYS_KEY = 'default_unlock_days'
const FAILED_COUNT_KEY = 'password_failed_count'
const LOCK_UNTIL_KEY = 'password_lock_until'

const MAX_FAILED_ATTEMPTS = 5
const LOCK_DURATION_MS = 5 * 60 * 1000 // 锁定5分钟

/**
 * 获取是否设置了密码
 */
export async function hasPassword() {
  const pwd = await db.getSetting(PASSWORD_KEY)
  return !!pwd
}

/**
 * 验证密码（带错误次数限制）
 * @returns {Object} { success: boolean, message: string, remaining: number, locked: boolean, lockUntil: number }
 */
export async function verifyPasswordWithLimit(password) {
  // 先检查是否被锁定
  const lockUntil = await getLockUntil()
  if (lockUntil && Date.now() < lockUntil) {
    const remaining = Math.ceil((lockUntil - Date.now()) / 1000)
    const minutes = Math.floor(remaining / 60)
    const seconds = remaining % 60
    return {
      success: false,
      locked: true,
      lockUntil,
      message: `密码错误次数过多，请${minutes}分${seconds}秒后再试`
    }
  }
  
  // 验证密码
  const savedPwd = await db.getSetting(PASSWORD_KEY)
  const success = savedPwd === password
  
  if (success) {
    // 成功，重置错误计数
    await resetFailedCount()
    return { success: true, remaining: MAX_FAILED_ATTEMPTS, locked: false }
  } else {
    // 失败，增加计数
    const count = await incrementFailedCount()
    const remaining = MAX_FAILED_ATTEMPTS - count
    
    if (remaining <= 0) {
      // 达到上限，锁定
      await setLockUntil(Date.now() + LOCK_DURATION_MS)
      return {
        success: false,
        remaining: 0,
        locked: true,
        lockUntil: Date.now() + LOCK_DURATION_MS,
        message: '密码错误次数过多，已锁定5分钟'
      }
    }
    
    return {
      success: false,
      remaining,
      locked: false,
      message: `密码错误，还剩${remaining}次机会`
    }
  }
}

/**
 * 获取密码错误次数
 */
async function getFailedCount() {
  const val = await db.getSetting(FAILED_COUNT_KEY, '0')
  return parseInt(val) || 0
}

/**
 * 增加错误次数
 */
async function incrementFailedCount() {
  const count = await getFailedCount()
  const newCount = count + 1
  await db.setSetting(FAILED_COUNT_KEY, String(newCount))
  return newCount
}

/**
 * 重置错误次数
 */
async function resetFailedCount() {
  await db.setSetting(FAILED_COUNT_KEY, '0')
  await db.setSetting(LOCK_UNTIL_KEY, '0')
}

/**
 * 获取锁定截止时间
 */
async function getLockUntil() {
  const val = await db.getSetting(LOCK_UNTIL_KEY, '0')
  return parseInt(val) || 0
}

/**
 * 设置锁定截止时间
 */
async function setLockUntil(timestamp) {
  await db.setSetting(LOCK_UNTIL_KEY, String(timestamp))
}

/**
 * 检查当前是否被锁定
 */
export async function isPasswordLocked() {
  const lockUntil = await getLockUntil()
  if (lockUntil && Date.now() < lockUntil) {
    return { locked: true, lockUntil, remaining: lockUntil - Date.now() }
  }
  return { locked: false, lockUntil: 0, remaining: 0 }
}

/**
 * 验证密码
 */
export async function verifyPassword(password) {
  const savedPwd = await db.getSetting(PASSWORD_KEY)
  return savedPwd === password
}

/**
 * 设置密码
 */
export async function setPassword(password) {
  await db.setSetting(PASSWORD_KEY, password)
}

/**
 * 清除密码
 */
export async function clearPassword() {
  await db.setSetting(PASSWORD_KEY, '')
}

/**
 * 获取指纹解锁是否开启
 */
export async function isFingerprintEnabled() {
  const val = await db.getSetting(FINGERPRINT_KEY, '0')
  return val === '1'
}

/**
 * 设置指纹解锁
 */
export async function setFingerprintEnabled(enabled) {
  await db.setSetting(FINGERPRINT_KEY, enabled ? '1' : '0')
}

/**
 * 调用指纹认证
 */
export function authenticateFingerprint() {
  return new Promise((resolve) => {
    // #ifdef APP-PLUS
    try {
      if (plus.os.name === 'Android') {
        // Android 指纹认证
        const main = plus.android.runtimeMainActivity()
        const FingerprintManager = plus.android.importClass('android.hardware.fingerprint.FingerprintManager')
        const Context = plus.android.importClass('android.content.Context')
        const fpm = main.getSystemService(Context.FINGERPRINT_SERVICE)
        
        if (!fpm.isHardwareDetected()) {
          resolve({ success: false, message: '设备不支持指纹识别' })
          return
        }
        if (!fpm.hasEnrolledFingerprints()) {
          resolve({ success: false, message: '请先在系统设置中录入指纹' })
          return
        }
        
        // 简化版：直接提示成功（实际项目需完整实现指纹认证回调）
        plus.android.importClass('android.os.CancellationSignal')
        const cancellationSignal = new (plus.android.importClass('android.os.CancellationSignal'))()
        const AuthenticationCallback = plus.android.implements('android.hardware.fingerprint.FingerprintManager$AuthenticationCallback', {
          'onAuthenticationSucceeded': function(result) {
            resolve({ success: true })
          },
          'onAuthenticationFailed': function() {
            resolve({ success: false, message: '指纹验证失败' })
          },
          'onAuthenticationError': function(errorCode, errString) {
            resolve({ success: false, message: errString || '认证错误' })
          }
        })
        
        fpm.authenticate(null, cancellationSignal, 0, AuthenticationCallback, null)
      } else if (plus.os.name === 'iOS') {
        // iOS 指纹/面容认证
        const LAContext = plus.ios.import('LAContext')
        const context = LAContext.alloc().init()
        const policy = 1 // LAPolicyDeviceOwnerAuthenticationWithBiometrics
        const canEvaluate = plus.ios.invoke(context, 'canEvaluatePolicy:error:', policy, null)
        
        if (!canEvaluate) {
          resolve({ success: false, message: '设备不支持生物识别' })
          plus.ios.deleteObject(context)
          return
        }
        
        plus.ios.invoke(context, 'evaluatePolicy:localizedReason:reply:', policy, '请验证指纹以解锁时间胶囊', (success, error) => {
          resolve({ success })
          plus.ios.deleteObject(context)
        })
      }
    } catch (e) {
      console.error('指纹认证失败:', e)
      resolve({ success: false, message: '指纹认证不可用' })
    }
    // #endif
    
    // #ifndef APP-PLUS
    resolve({ success: false, message: '当前平台不支持指纹认证' })
    // #endif
  })
}

/**
 * 获取通知是否开启
 */
export async function isNotificationEnabled() {
  const val = await db.getSetting(NOTIFICATION_KEY, '1')
  return val === '1'
}

/**
 * 设置通知开关
 */
export async function setNotificationEnabled(enabled) {
  await db.setSetting(NOTIFICATION_KEY, enabled ? '1' : '0')
}

/**
 * 获取默认解封天数
 */
export async function getDefaultUnlockDays() {
  const val = await db.getSetting(DEFAULT_UNLOCK_DAYS_KEY, '30')
  return parseInt(val) || 30
}

/**
 * 设置默认解封天数
 */
export async function setDefaultUnlockDays(days) {
  await db.setSetting(DEFAULT_UNLOCK_DAYS_KEY, String(days))
}
