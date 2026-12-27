# 余晖 · 四季漫步

在像素湖岸走一段，听一首歌，或坐在长椅上等小猫过来。电脑、手机都能打开。

[免费站](https://afterglow-four-seasons-cn.deed.page/)　·　[GPT 站](https://afterglow-four-seasons-9c72.lin-yue.chatgpt.site)　·　[下载完整工程与图文报告](https://github.com/linyin12138/afterglow-four-seasons/releases/latest)　·　[看 PDF](图文指南/余晖-项目图文解说.pdf)　·　[下载 Word](图文指南/余晖-项目图文解说.docx)

![夕阳下的长椅和一束气球](图文指南/images/cover.png)

## 第一次来，可以这样玩

- **走到湖边。** 电脑按方向键或 A、D，手机按住左右箭头。点「坐一会」坐上长椅，按方向键起身。轻点湖面，看看水纹。
- **遇见小猫。** 走近停在地上的橘猫，停下脚步，出现「摸摸小猫」后再点。猫会跳上膝头，女孩会摸摸它，也会把它抱起来。
- **听四季。** 上方的三角按钮让音乐从春天带你走到冬天。想单曲循环，点「人物细节」里女孩的「播放歌曲」。四季同屏时播放秋天的钢琴曲。
- **找一位伙伴。** 点人物卡片，伙伴会坐到右边。歌手有偶尔出现的歌词气泡。选最后的剪影，再坐下来，看看两人会有什么小动作。
- **把日落留下。** 点击右上角的「…」，可以自动漫步、保存画面、全屏、悬浮展示，也可以下载 Windows 动态壁纸。

![花开时路边的蝴蝶](图文指南/images/春日花海-路边近景.png)

## 下载后先打开什么

| 想做什么 | 打开的位置 |
| --- | --- |
| 看图认识项目 | [图文指南](图文指南)，内有 Word、PDF 和可单独查看的图片 |
| 不联网直接玩 | 解压后双击 `正式版/余晖-离线预览.html` |
| 手动试彩蛋 | 双击 `本地测试/点我打开-余晖本地后台测试版.html`，点「…」里的滑杆图标 |
| 装到 Windows 桌面 | 下载 [壁纸包](https://github.com/linyin12138/afterglow-four-seasons/releases/download/v2026.12.27/afterglow-wallpaper-x64.zip)，完整解压后打开「启动余晖壁纸.exe」。需要 64 位 Windows 10 或 11 和 WebView2 |
| 看源代码和画稿 | [本地测试/工程](本地测试/工程)，包含主程序、原始画稿、素材处理、桌面源码和检查脚本 |
| 部署网站 | 仅使用正式版的静态文件。测试面板和桌面启动器留在本机 |

## 继续开发

建议用 Node.js 24。在 `本地测试/工程` 下打开终端。项目的 npm 配置禁止误发到 npm，GitHub 仓库公开。

```sh
npm ci
npm test
npm start
```

本地预览默认使用 http://127.0.0.1:4173/ 。`npm run build` 生成本地测试版的离线页面。浏览器专项检查另需 Playwright 的 Chromium 或指定 `BROWSER_EXECUTABLE`。部分历史对照脚本需要对应时期的基准文件。

### 生成正式网页

```sh
node scripts/build-public.mjs
node scripts/build-web-only.mjs
```

第一个命令从工程生成 `public-site/dist` 和正式离线页。第二个命令生成 `public-web/dist`，适合仅接收网页资源的托管平台，壁纸通过 GitHub Releases 单独下载。再次生成前请先移走旧的 `public-web`。仓库顶层的 `正式版` 是已经打包的交付快照。

- `dist` 中的程序按 `scripts/build-bundle.mjs` 的顺序合并。正式包切换到自然发生的事件，并去掉手动测试面板。
- 五份音频对应四季单曲和季节连播。正式站按需复用音频还原壁纸下载包。替换音乐或桌面内容后，需先在 Windows 上执行 `scripts/pack-wallpaper.ps1` 重建壁纸包，再构建正式网页。更新免费站时还要同步更新 GitHub 壁纸附件和脚本内的版本链接。
- `source-assets` 和 `artrefs` 保存画稿、角色动作和创作说明。`desktop` 包含 Windows 程序源码、WebView2 依赖与随附声明。`tests` 和 `scripts` 保存行为检查、属性测试和构建工具。

## 素材说明

本仓库包含项目使用的音频、图像和第三方运行组件。各项素材的权利归相应权利人，项目没有为第三方素材另行授予许可。公开包不含登录凭据、部署密钥、私人目录、未被程序引用的人像原始参考照或本机检查缓存。
