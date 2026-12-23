# 妮薇娅 · 王立大图书馆 · 午后

**Nivea · An Afternoon at the Royal Library**  ·  Wallpaper Engine  ·  2560 × 1600  ·  16∶10

[Steam 创意工坊订阅](https://steamcommunity.com/sharedfiles/filedetails/?id=3861697863)　·　[下载 V0.2.1 壁纸](https://github.com/yapengfan/Nivea-RoyalLibrary/releases/download/v0.2.1/Nivea-RoyalLibrary-V0.2-Rose-HD-Slow.zip)　·　[20 秒全景](https://github.com/yapengfan/Nivea-RoyalLibrary/releases/download/v0.2.1/RoyalLibrary-20s.webm)　·　[25 秒人物近景](https://github.com/yapengfan/Nivea-RoyalLibrary/releases/download/v0.2.1/Nivea-25s.webm)

![银发的妮薇娅坐在图书馆二楼的书桌旁，圆形彩窗投下的光落在楼梯与书页之间](docs/afternoon.jpg)

午后的光从圆形彩窗斜照进来。妮薇娅低头读书，杯口的热气卷过羽毛笔。移动鼠标时，远处的窗和近处的光束会向相反方向轻轻移动。

## 使用

需要 Windows 版 [Wallpaper Engine](https://store.steampowered.com/app/431960/Wallpaper_Engine/)。

1. 从上方下载壁纸 ZIP，将内容完整解压到一个单独的文件夹。保留 `project.json` 和 `scene.json` 旁边的所有子目录。
2. 将整个文件夹放到 Wallpaper Engine 安装目录的 `projects/myprojects/` 下。启动 Wallpaper Engine，在「已安装」中打开这张壁纸。
3. 在右侧属性里调节光线、浮尘、茶气和人物动作。画面按 16∶10 构图，其他比例的屏幕可按需调整对齐方式。

## V0.2.1 · 慢动作增强版

| 动作 | 默认表现 |
| --- | --- |
| 眨眼 | 平均 15 秒一次，间隔约 12–18 秒。每次 1.8 秒，缓慢合眼后再睁开 |
| 呼吸与发丝 | 肩线随呼吸起伏，长发和碎发错开摆动。可分别关闭或调节幅度 |
| 光与浮尘 | 一束动态光从圆窗中心投射，浮尘散布全馆 |
| 红茶 | 热气从杯口向上翻卷，大小和浓度均为 150% |

预览图和视频由场景的离线预览器渲染。人物按实际时间播放，光束和粒子以 Wallpaper Engine 内的实时效果为准。

## 工程

[wallpaper/](wallpaper/) 是可编辑的原生场景。下载仓库后直接使用这个目录即可。要修改场景，请先复制一份工程，再从壁纸编辑器打开。V0.2.1 让编辑器保存时保留全部四张自定义贴图，画面和动作与 V0.2 一致。

- [场景图层与属性绑定](wallpaper/scene.json) · [用户设置](wallpaper/project.json)
- [眼睑、头发、呼吸与环境光](wallpaper/shaders/effects/niveaafternoon.frag) · [圆窗光束](wallpaper/shaders/effects/lightshafts.vert) · [茶气](wallpaper/shaders/effects/niveavapor.frag)

插画制作使用了 AI 生成与局部重绘。场景使用了 Wallpaper Engine 的 Depth Parallax、Light Shafts 和 Dust Motes 效果及相应修改，运行时依赖引擎。相关组件归各自权利人所有。

## English

Download the [wallpaper ZIP](https://github.com/yapengfan/Nivea-RoyalLibrary/releases/download/v0.2.1/Nivea-RoyalLibrary-V0.2-Rose-HD-Slow.zip), extract it into a separate folder and open `project.json` in Wallpaper Engine for Windows. If you cloned this repository, open `wallpaper/project.json`. The scene includes mouse parallax, light from the rose window, floating dust, tea steam and adjustable character motion. The illustration uses AI-assisted generation and retouching.

