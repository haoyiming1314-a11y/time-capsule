# 💊 时光胶囊

> 封存此刻，寄往未来

一款基于 uni-app 开发的跨平台时光胶囊应用，支持 Android、iOS、H5、小程序。写下此刻的心情，选择未来的某天封存，待到约定之日自动解锁，与过去的自己温柔重逢。

## ✨ 功能特色

| 功能 | 说明 |
|------|------|
| 🔐 **隐私保护** | 所有数据本地存储，不联网不上传。支持密码锁和指纹解锁 |
| ⏰ **定时解锁** | 30天、90天、半年或自定义日期，选择你想要的解封时间 |
| 📝 **草稿箱** | 自动保存草稿，最多保留20篇，灵感随时记录 |
| 📅 **日历回顾** | 日历视图一目了然，颜色标记清晰区分 |
| 📤 **导出存档** | 支持导出为 TXT 或 PDF 文件，永久保存珍贵记忆 |
| 📷 **图文记录** | 支持文字和图片，最多9张照片，完整记录此刻温度 |

## 🛠 技术栈

- **框架**: uni-app (Vue 3)
- **存储**: SQLite (App) / uni.storage (H5/小程序)
- **样式**: SCSS
- **打包**: HBuilderX 云打包

## 📱 运行方式

### 开发环境

1. 下载安装 [HBuilderX](https://www.dcloud.io/hbuilderx.html)
2. 导入项目：文件 → 导入 → 从本地目录导入
3. 选择运行平台：
   - **App**: 运行 → 运行到手机或模拟器
   - **H5**: 运行 → 运行到浏览器
   - **小程序**: 运行 → 运行到小程序模拟器

### 打包发布

使用 HBuilderX 云打包：
- 发行 → 原生App-云打包
- 发行 → 网站-PC Web或手机H5

## 📂 项目结构

```
time-capsule/
├── pages/                  # 页面
│   ├── index/             # 首页 - 胶囊列表
│   ├── create/            # 创建胶囊
│   ├── detail/            # 胶囊详情
│   ├── calendar/          # 日历回顾
│   ├── drafts/            # 草稿箱
│   └── settings/        # 设置
├── components/             # 组件
│   └── capsule-card/    # 胶囊卡片
├── utils/                  # 工具函数
│   ├── db.js               # 数据存储
│   ├── password.js         # 密码锁
│   ├── notification.js     # 通知
│   └── util.js           # 工具函数
├── website/                # 官方网站
│   ├── index.html
│   ├── css/
│   └── js/
├── static/                 # 静态资源
├── App.vue
├── main.js
├── manifest.json
├── pages.json
└── uni.scss
```

## 🌐 官方网站

项目自带官网位于 `website/` 目录，使用纯 HTML/CSS/JS 开发，可以直接部署到 GitHub Pages 或任何静态托管服务。

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

---

**封存此刻，寄往未来 ✨**
