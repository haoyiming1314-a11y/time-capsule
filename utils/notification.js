/**
 * 本地通知工具
 * 处理胶囊到期通知
 */
import db from './db.js'
import { showToast } from './util.js'

/**
 * 检查并处理到期的胶囊
 */
export async function checkExpiredCapsules() {
  try {
    const expiredCapsules = await db.getExpiredCapsules()
    
    for (const capsule of expiredCapsules) {
      // 更新为已解锁
      await db.updateCapsuleUnlocked(capsule.id, 1)
      
      // 发送通知（仅App端）
      if (capsule.notified === 0) {
        sendLocalNotification(
          '胶囊解封啦！',
          `「${capsule.title}」已到了解封时间，快去查看吧~`
        )
        await db.markCapsuleNotified(capsule.id)
      }
    }
    
    return expiredCapsules.length
  } catch (e) {
    console.error('检查到期胶囊失败:', e)
    return 0
  }
}

/**
 * 发送本地通知
 */
export function sendLocalNotification(title, content) {
  // #ifdef APP-PLUS
  try {
    if (plus.os.name === 'Android') {
      // Android 通知
      const main = plus.android.runtimeMainActivity()
      const NotificationManager = plus.android.importClass('android.app.NotificationManager')
      const Notification = plus.android.importClass('android.app.Notification')
      const NotificationCompat = plus.android.importClass('androidx.core.app.NotificationCompat')
      const Intent = plus.android.importClass('android.content.Intent')
      const PendingIntent = plus.android.importClass('android.app.PendingIntent')
      
      const nm = main.getSystemService(main.NOTIFICATION_SERVICE)
      const intent = new Intent(main, main.getClass())
      intent.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP)
      const pendingIntent = PendingIntent.getActivity(main, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT)
      
      const builder = new NotificationCompat.Builder(main, 'time_capsule_channel')
      builder.setContentTitle(title)
        .setContentText(content)
        .setSmallIcon(main.getApplicationInfo().icon)
        .setContentIntent(pendingIntent)
        .setAutoCancel(true)
        .setPriority(NotificationCompat.PRIORITY_HIGH)
        .setDefaults(Notification.DEFAULT_ALL)
      
      // 创建通知渠道（Android 8.0+）
      if (plus.android.sdkBuild >= 26) {
        const NotificationChannel = plus.android.importClass('android.app.NotificationChannel')
        const channel = new NotificationChannel('time_capsule_channel', '时间胶囊通知', NotificationManager.IMPORTANCE_HIGH)
        channel.enableLights(true)
        channel.enableVibration(true)
        nm.createNotificationChannel(channel)
      }
      
      const notificationId = Date.now()
      nm.notify(notificationId, builder.build())
    } else if (plus.os.name === 'iOS') {
      // iOS 通知
      const UIApplication = plus.ios.import('UIApplication')
      const app = UIApplication.sharedApplication()
      const settings = app.currentUserNotificationSettings()
      const types = plus.ios.invoke(settings, 'types')
      
      if (types !== 0) {
        const UILocalNotification = plus.ios.import('UILocalNotification')
        const noti = UILocalNotification.alloc().init()
        noti.setFireDate(plus.ios.invoke(null, 'date'))
        noti.setAlertBody(content)
        noti.setAlertTitle(title)
        noti.setSoundName('UILocalNotificationDefaultSoundName')
        app.presentLocalNotificationNow(noti)
        plus.ios.deleteObject(noti)
      }
      plus.ios.deleteObject(app)
      plus.ios.deleteObject(settings)
    }
  } catch (e) {
    console.error('发送通知失败:', e)
  }
  // #endif
  
  // #ifdef H5
  // H5端使用浏览器通知
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, { body: content })
  }
  // #endif
}

/**
 * 请求通知权限
 */
export function requestNotificationPermission() {
  return new Promise((resolve) => {
    // #ifdef APP-PLUS
    try {
      if (plus.os.name === 'Android') {
        const main = plus.android.runtimeMainActivity()
        const NotificationManagerCompat = plus.android.importClass('androidx.core.app.NotificationManagerCompat')
        const enabled = NotificationManagerCompat.from(main).areNotificationsEnabled()
        resolve(enabled)
      } else if (plus.os.name === 'iOS') {
        const UIApplication = plus.ios.import('UIApplication')
        const app = UIApplication.sharedApplication()
        const settings = app.currentUserNotificationSettings()
        const types = plus.ios.invoke(settings, 'types')
        plus.ios.deleteObject(app)
        plus.ios.deleteObject(settings)
        resolve(types !== 0)
      }
    } catch (e) {
      resolve(false)
    }
    // #endif
    
    // #ifdef H5
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        resolve(true)
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then(permission => {
          resolve(permission === 'granted')
        })
      } else {
        resolve(false)
      }
    } else {
      resolve(false)
    }
    // #endif
    
    // #ifdef MP-WEIXIN
    resolve(false)
    // #endif
  })
}
