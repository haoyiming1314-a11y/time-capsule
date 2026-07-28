/**
 * 工具函数集合
 */

/**
 * 格式化日期
 * @param {Number} timestamp 时间戳
 * @param {String} format 格式化字符串 YYYY-MM-DD HH:mm:ss
 * @returns {String}
 */
export function formatDate(timestamp, format = 'YYYY-MM-DD') {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  const second = String(date.getSeconds()).padStart(2, '0')

  return format
    .replace('YYYY', year)
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hour)
    .replace('mm', minute)
    .replace('ss', second)
}

/**
 * 计算倒计时
 * @param {Number} targetTime 目标时间戳
 * @returns {Object} { days, hours, minutes, seconds, total }
 */
export function getCountdown(targetTime) {
  const now = Date.now()
  const diff = targetTime - now

  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, total: 0, isExpired: true }
  }

  const days = Math.floor(diff / (24 * 60 * 60 * 1000))
  const hours = Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000))
  const minutes = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000))
  const seconds = Math.floor((diff % (60 * 1000)) / 1000)

  return { days, hours, minutes, seconds, total: diff, isExpired: false }
}

/**
 * 格式化倒计时显示
 * @param {Object} countdown 倒计时对象
 * @returns {String}
 */
export function formatCountdown(countdown) {
  if (countdown.isExpired) {
    return '已到期'
  }
  if (countdown.days > 0) {
    return `距离解锁：${countdown.days}天${countdown.hours}时${countdown.minutes}分`
  } else if (countdown.hours > 0) {
    return `距离解锁：${countdown.hours}时${countdown.minutes}分${countdown.seconds}秒`
  } else {
    return `距离解锁：${countdown.minutes}分${countdown.seconds}秒`
  }
}

/**
 * 获取某月的天数
 */
export function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate()
}

/**
 * 获取某月第一天是星期几 (0-6)
 */
export function getFirstDayOfMonth(year, month) {
  return new Date(year, month, 1).getDay()
}

/**
 * 生成日历数据
 */
export function generateCalendar(year, month) {
  const daysInMonth = getDaysInMonth(year, month)
  const firstDay = getFirstDayOfMonth(year, month)
  const weeks = []
  let days = []

  // 填充月初空白
  for (let i = 0; i < firstDay; i++) {
    days.push(null)
  }

  // 填充日期
  for (let day = 1; day <= daysInMonth; day++) {
    days.push(day)
    if (days.length === 7) {
      weeks.push(days)
      days = []
    }
  }

  // 填充月末空白
  if (days.length > 0) {
    while (days.length < 7) {
      days.push(null)
    }
    weeks.push(days)
  }

  return weeks
}

/**
 * 判断是否是今天
 */
export function isToday(timestamp) {
  const today = new Date()
  const target = new Date(timestamp)
  return (
    today.getFullYear() === target.getFullYear() &&
    today.getMonth() === target.getMonth() &&
    today.getDate() === target.getDate()
  )
}

/**
 * 获取未来日期时间戳
 * @param {Number} days 天数
 * @returns {Number}
 */
export function getFutureDate(days) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

/**
 * 防抖函数
 */
export function debounce(fn, delay = 300) {
  let timer = null
  return function(...args) {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      fn.apply(this, args)
    }, delay)
  }
}

/**
 * 显示Toast
 */
export function showToast(title, icon = 'none', duration = 2000) {
  uni.showToast({
    title,
    icon,
    duration
  })
}

/**
 * 显示确认对话框
 */
export function showModal(title, content, options = {}) {
  return new Promise((resolve) => {
    uni.showModal({
      title,
      content,
      confirmColor: options.confirmColor || '#ee6b6e',
      cancelText: options.cancelText || '取消',
      confirmText: options.confirmText || '确定',
      success: (res) => {
        resolve(res.confirm)
      }
    })
  })
}

/**
 * 复制到剪贴板
 */
export function copyToClipboard(text) {
  uni.setClipboardData({
    data: text,
    success: () => {
      showToast('复制成功', 'success')
    }
  })
}

/**
 * 导出为TXT文件
 */
export function exportAsTxt(title, content, createTime, unlockTime, images = []) {
  return new Promise((resolve, reject) => {
    if (!title && !content) {
      showToast('胶囊内容为空，无法导出')
      reject(new Error('empty content'))
      return
    }
    
    const safeTitle = title || '未命名胶囊'
    const imageDesc = images && images.length > 0 ? `\n\n附件图片：${images.length}张\n（图片需在APP内查看）` : ''
    const txtContent = `【${safeTitle}】\n\n${content || '（无文字内容）'}${imageDesc}\n\n---\n创建时间：${formatDate(createTime, 'YYYY-MM-DD HH:mm:ss')}\n解封时间：${formatDate(unlockTime, 'YYYY-MM-DD HH:mm:ss')}\n导出时间：${formatDate(Date.now(), 'YYYY-MM-DD HH:mm:ss')}`

    // #ifdef H5
    const blob = new Blob([txtContent], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${safeTitle}_${formatDate(Date.now(), 'YYYYMMDD')}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 100)
    showToast('TXT文件已下载', 'success')
    resolve()
    // #endif

    // #ifdef APP-PLUS
    plus.io.requestFileSystem(plus.io.PUBLIC_DOCUMENTS, (fs) => {
      const fileName = `时间胶囊_${safeTitle}_${formatDate(Date.now(), 'YYYYMMDDHHmmss')}.txt`
      fs.root.getFile(fileName, { create: true }, (fileEntry) => {
        fileEntry.createWriter((writer) => {
          writer.onwrite = () => {
            showToast(`已保存到：${fileName}`, 'success')
            resolve(fileEntry.fullPath)
          }
          writer.onerror = (e) => {
            showToast('保存失败')
            reject(e)
          }
          writer.write(txtContent)
        }, (e) => {
          showToast('创建文件失败')
          reject(e)
        })
      }, (e) => {
        showToast('创建文件失败')
        reject(e)
      })
    }, (e) => {
      showToast('访问存储失败，请检查权限')
      reject(e)
    })
    // #endif

    // #ifdef MP
    uni.setClipboardData({
      data: txtContent,
      success: () => {
        showToast('内容已复制到剪贴板', 'success')
        resolve()
      },
      fail: (e) => {
        showToast('复制失败')
        reject(e)
      }
    })
    // #endif
  })
}

/**
 * 导出为PDF文件（简化版，实际项目可用pdf库）
 */
export function exportAsPdf(title, content, createTime, unlockTime, images = []) {
  return new Promise((resolve, reject) => {
    if (!title && !content) {
      showToast('胶囊内容为空，无法导出')
      reject(new Error('empty content'))
      return
    }
    
    const safeTitle = title || '未命名胶囊'
    const safeContent = (content || '（无文字内容）').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')
    const imageHtml = images && images.length > 0 
      ? `<div class="images"><h2>附件图片（${images.length}张）</h2><p>图片需在APP内查看</p></div>`
      : ''
    
    const htmlContent = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle} - 时间胶囊</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { 
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif; 
      padding: 60px 50px; 
      max-width: 800px; 
      margin: 0 auto;
      background: #fff;
      color: #333;
      line-height: 1.8;
    }
    h1 { 
      font-size: 28px;
      color: #333; 
      border-bottom: 3px solid #d9c7b8; 
      padding-bottom: 16px; 
      margin-bottom: 30px;
    }
    .content { 
      font-size: 16px;
      color: #555; 
      margin: 24px 0; 
      word-wrap: break-word;
    }
    .images { margin-top: 30px; }
    .images h2 { font-size: 18px; color: #666; margin-bottom: 12px; }
    .images p { color: #999; font-size: 14px; }
    .meta { 
      color: #999; 
      font-size: 13px; 
      margin-top: 50px; 
      border-top: 1px solid #eee; 
      padding-top: 20px; 
    }
    .meta p { margin: 6px 0; }
    .footer {
      text-align: center;
      margin-top: 40px;
      color: #ccc;
      font-size: 12px;
    }
    @media print {
      body { padding: 30px; }
    }
  </style>
</head>
<body>
  <h1>${safeTitle}</h1>
  <div class="content">${safeContent}</div>
  ${imageHtml}
  <div class="meta">
    <p>📅 创建时间：${formatDate(createTime, 'YYYY-MM-DD HH:mm:ss')}</p>
    <p>🔓 解封时间：${formatDate(unlockTime, 'YYYY-MM-DD HH:mm:ss')}</p>
    <p>📤 导出时间：${formatDate(Date.now(), 'YYYY-MM-DD HH:mm:ss')}</p>
  </div>
  <div class="footer">—— 时间胶囊 · 封存此刻，寄往未来 ——</div>
</body>
</html>`

    // #ifdef H5
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${safeTitle}_${formatDate(Date.now(), 'YYYYMMDD')}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 100)
    showToast('已导出（可用浏览器打印为PDF）', 'success', 2500)
    resolve()
    // #endif

    // #ifdef APP-PLUS
    plus.io.requestFileSystem(plus.io.PUBLIC_DOCUMENTS, (fs) => {
      const fileName = `时间胶囊_${safeTitle}_${formatDate(Date.now(), 'YYYYMMDDHHmmss')}.html`
      fs.root.getFile(fileName, { create: true }, (fileEntry) => {
        fileEntry.createWriter((writer) => {
          writer.onwrite = () => {
            showToast(`已保存：${fileName}`, 'success')
            resolve(fileEntry.fullPath)
          }
          writer.onerror = (e) => {
            showToast('保存失败')
            reject(e)
          }
          writer.write(htmlContent)
        }, (e) => {
          showToast('创建文件失败')
          reject(e)
        })
      }, (e) => {
        showToast('创建文件失败')
        reject(e)
      })
    }, (e) => {
      showToast('访问存储失败，请检查权限')
      reject(e)
    })
    // #endif

    // #ifdef MP
    exportAsTxt(title, content, createTime, unlockTime, images).then(resolve).catch(reject)
    // #endif
  })
}
