# 余晖 · 四季漫步

沿湖岸走到长椅旁，坐下等一会儿。也许小猫会跳上膝头，也许身边会有人陪你看完这场日落。

**[国内站](https://afterglow-four-seasons-cn.deed.page/)**　·　**[GPT 站](https://afterglow-four-seasons-9c72.lin-yue.chatgpt.site/)**　·　[离线游玩](https://github.com/linyin12138/afterglow-four-seasons/releases/download/v2027.01.02/afterglow-offline.zip)　·　[八章图文指南](图文指南/README.md)　·　[全部下载与版本记录](https://github.com/linyin12138/afterglow-four-seasons/releases)

![落日下的湖岸、长椅和一束气球](图文指南/images/cover.png)

## 先走一段

| 想做什么 | 在湖边怎么操作 |
| --- | --- |
| 散步和落座 | 电脑按住 ← / → 或 A / D，手机按住屏幕两侧的方向键。靠近长椅后点「坐一会」，再按方向键起身。 |
| 和小猫打招呼 | 在橘猫身边停下，等「摸摸小猫」出现。坐下后，留意它什么时候跳上来。 |
| 听四季 | 点上方的播放键从春天走到冬天。想留在某个季节，点季节名称，再到「人物细节」里选女孩的「播放歌曲」。 |
| 一起看夕阳 | 在人物卡里选一位伙伴。试试最后的剪影，再回长椅坐下。 |
| 留住此刻 | 点右上角「…」保存画面。也可以切换到四季同屏，看同一朵云下的四种湖面。 |

## 湖畔烟花 · 2027 年 1 月 2 日

点右上角 **「…」→「播放湖畔烟花」**。手机横屏看得更完整。演出有闪光和爆响，可以单独关闭烟花声，也可以随时选「停止湖畔烟花」。

![彩虹尾焰还在向外舒展，第二层烟花从中间亮起，湖面泛出细碎的光](图文指南/实景/duet.jpg)

[看最后 15 秒，有声 MP4](https://github.com/linyin12138/afterglow-four-seasons/releases/download/v2027.01.02/afterglow-crown.mp4)　·　[看这次改了什么](更新记录.md)

全场 **76 秒，109 发**。第 28 秒，湖面会先安静下来。第 32 秒，几颗闪点升空，短暂消失后在第 36.5 秒重新亮起。

第 **56–60.75 秒** 是整场最密集的一轮。新版把星点和光照计算分给浏览器的后台线程，给湖面的倒影、近处的人物和触控操作留出更多时间。烟花的数量、声场和演出节奏都保留了下来。[查看帧率对照和测试条件](更新记录.md)

倒数第二颗在第 **62.12 秒** 炸开。七种颜色沿着成簇的尾丝散开，34 粒碎火从中偏飞。主花还亮着，内部已经陆续绽开 29 处小烟花。第 **68.60 秒**，最后一颗蜜金垂柳向两侧垂落，冰蓝色的亮点从柳丝间慢慢消退。

看烟花时可以把视线移到近处，看看岸边芦苇、气球和细绳是怎么随着火光明暗变化的。

## 下载哪一个

| 用途 | 下载 | 打开方式 |
| --- | --- | --- |
| 在电脑上离线看 | [单页离线版](https://github.com/linyin12138/afterglow-four-seasons/releases/download/v2027.01.02/afterglow-offline.zip) | 解压后用浏览器打开 `余晖-离线预览.html`。 |
| 设为 Windows 动态壁纸 | [Windows x64](https://github.com/linyin12138/afterglow-four-seasons/releases/download/v2027.01.02/afterglow-wallpaper-x64.zip) | 完整解压后运行「启动余晖壁纸.exe」。适用 Windows 10 / 11 x64，需要 WebView2，程序未签名。 |
| 看图了解玩法和制作 | [PDF](https://github.com/linyin12138/afterglow-four-seasons/releases/download/v2027.01.02/afterglow-guide.pdf) · [Word](https://github.com/linyin12138/afterglow-four-seasons/releases/download/v2027.01.02/afterglow-guide.docx) · [全部配图和文档](https://github.com/linyin12138/afterglow-four-seasons/releases/download/v2027.01.02/afterglow-guide.zip) | 在手机上可直接阅读[网页版图文指南](图文指南/README.md)。 |
| 查看原画、代码或手动触发彩蛋 | [完整工程](https://github.com/linyin12138/afterglow-four-seasons/releases/download/v2027.01.02/afterglow-complete.zip) | 包含正式版、本地测试版、图文指南、源素材与构建工具。 |
| 自己托管网页 | [站内下载版](https://github.com/linyin12138/afterglow-four-seasons/releases/download/v2027.01.02/afterglow-public.zip) · [轻量网页版](https://github.com/linyin12138/afterglow-four-seasons/releases/download/v2027.01.02/afterglow-web.zip) | 解压后从 `index.html` 所在层部署。两种包的区别见[部署说明](开发与部署.md#部署静态网站)。 |

## 手机上遇到问题

- **点了烟花没反应**　先刷新页面。若在 Discord 等应用内打开，可用系统浏览器打开同一个链接。浏览器没有授予全屏或音频权限时，页面会尝试继续播放画面。
- **没有声音**　确认浏览器允许播放声音，打开演出中的「开启烟花声」。播放歌曲时，烟花声会自动减轻。
- **齐放时卡顿**　请记下设备、浏览器、横竖屏和卡顿出现的大致时间。[反馈问题](https://github.com/linyin12138/afterglow-four-seasons/issues/new)时附上这些信息，有助于区分加载、音频和绘制问题。

## 从源码开始

网页使用原生 Canvas 2D 和 Web Audio。[开发与部署](开发与部署.md)介绍了源码入口、画稿目录、调试版与正式版的差异，以及如何构建和校验发布包。

仓库中的图像、音乐、音效和第三方组件保留各自的权利归属。公开提供项目文件并不授予第三方素材的再许可。
