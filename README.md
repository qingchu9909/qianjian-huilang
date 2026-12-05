# 千间回廊

拨一下弦，整座楼阁就重新排列。

四千五百多间和风木屋围着一口没有底的竖井层层叠叠：纸拉门透出暖光，朱红的桥和楼梯横穿过去，有的楼侧着长、有的倒挂。每一扇纸门、每一道木纹的光影都在浏览器里现场算出来，没有视频、没有预渲染。

**在线观看：** https://qianjian.ovoe.cc.cd/

![千间回廊](og.jpg)

## 怎么玩

- **点画面 / 空格 / 「拨弦」按钮**：拨一下弦，楼阁错动、纸门开合、光从中心荡开
- **拖动**：环顾四周
- **← →**，或点右下角的镜头名：换镜头（一共七个）
- **开启声音**：拨弦、木楼滑动的闷响和纸门声，全部现场合成

需要支持 WebGL2 的浏览器（新版 Chrome、Edge、Safari、Firefox 都可以）。手机上会自动降低细节，也不开景深。

## 怎么做的

- [three.js](https://threejs.org/) r170 只负责最底层的绘制；房间、栏杆、屋顶、桥、楼梯、筝都是代码一块块拼出来的
- 一间屋子的光照在打开页面时用 GPU 烘焙一次，之后几千间屋子共用，每间再按自己的门开多少、灯多亮现场混合
- 远处的楼用四面拍好的「替身」，越远越省
- 打开时先下一套 512 像素的 WebP 小贴图（九十来 KB）把楼搭起来，1024 像素的高清贴图在后台接着下，到了再换上；不支持 WebP 的浏览器照旧下 JPG
- 每座楼有自己的脾气：有的灯火通明，有的整层熄着，偶尔一座偏冷白；障壁画有青松、墨竹、红枫三幅，每间屋各挂一幅
- 后期：景深（每个镜头有自己的焦点和光圈，拖动视角时自动对焦）、薄雾里的灯晕、泛光、ACES 色调映射、暗角、胶片颗粒

## 本地运行

```bash
python3 build.py              # 把 src/ 拼成 index.html
python3 -m http.server 8000   # 然后打开 http://localhost:8000
```

要改画面就改 `src/` 里的文件再跑一次 `build.py`；`index.html` 是生成出来的。换了 `tex/` 里的 JPG，先跑 `python3 tex_webp.py` 重新生成 WebP，再跑 `build.py`。

网站部署在 Cloudflare Pages（项目名 `qianjian-huilang`），`_headers` 是那边的缓存规则。改完跑 `sh deploy.sh` 就会重新生成并发布；GitHub Pages 上的旧地址 https://qingchu9909.github.io/qianjian-huilang/ 也照常能打开。

## 素材

- 木纹、地板、杉木、榻榻米、灰泥、漆面贴图：[Poly Haven](https://polyhaven.com/)，CC0
- 标题字体：[Noto Serif SC](https://fonts.google.com/noto/specimen/Noto+Serif+SC)，只截取了页面用到的字，SIL Open Font License 1.1（见 `fonts/OFL.txt`）
- three.js r170：MIT License（见 `vendor/LICENSE`）
- 纸、金箔障壁画、挂轴、屏风、瓦片、布纹：代码现场画的

## 版权

© 2026 qingchu9909，保留所有权利。

欢迎打开来玩、把链接分享给别人。本仓库没有采用开源许可证：除上面「素材」里列出的第三方内容按各自的许可证使用外，这里的代码、画面和文字未经许可不得复制、修改、再发布或用于商业用途。想用的话请先开一个 issue 联系我。
