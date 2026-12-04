# BEIJING LIFE · 北京生活

[中文版](https://ynot-labs.github.io/beijing-life/) · [English edition](https://ynot-labs.github.io/beijing-life/en/)

七个可以游玩的北京日常。采用固定 30° 正交像素视角，每个场景可独立分享。桌面可用键盘或鼠标，手机可触摸画面或下方按钮。声音默认关闭，可在任一场景开启。R 重来，F 在受支持的浏览器切换全屏。

| 场景 | 玩法 |
| --- | --- |
| [01 什刹海冰车](01-shichahai/) | ← / → 交替撑冰。惯性滑行，依次滑过三处冰纹。 |
| [02 胡同鸽哨](02-hutong/) | 空格放飞。拖动画面或按方向键，把鸽群引向屋脊。 |
| [03 鼓楼踢毽子](03-drum-tower/) | 圆环变金时按空格。连续接住可花式传踢。 |
| [04 北海划船](04-beihai/) | ← / → 分别划左右桨。绕过三朵金边荷花。 |
| [05 国贸下班](05-guomao/) | 空格切换信号，给行人和车辆轮流放行。 |
| [06 天坛晨练](06-temple/) | 空格抖绳，↑ 抛起或接住空竹。接球窗口会亮金环。 |
| [07 北京烤鸭](07-peking-duck/) | 空格挂炉。烤至金红时翻面，两面烤好后按同一个键出炉。 |

## 运行

无需安装项目依赖。用任意静态服务从本目录启动，例如 `python3 -m http.server 8000`，再打开 [本地预览](http://localhost:8000/)。

可以用 Node.js 运行 `node scripts/build-pages.mjs`，同步生成中英文静态页面。

GitHub Pages 可直接从 `main` 分支根目录发布。页面和资源使用相对路径，支持项目网址子目录。

## 制作与参考

- 项目署名 [@yazure](https://x.com/yazure)。
- 微缩像素表现参考 [Pixel Plays](https://github.com/amirmushichge/pixel-plays)，并查看了其 [Balote](https://github.com/amirmushichge/pixel-plays/tree/main/balote)、[Stari Most](https://github.com/amirmushichge/pixel-plays/tree/main/stari-most) 和 [Tie-Break](https://github.com/amirmushichge/pixel-plays/tree/main/tie-break) 的实际示例。
- 上游代码采用 [MIT 许可](https://github.com/amirmushichge/pixel-plays/blob/main/LICENSE)，音乐遵循 [独立条款](https://github.com/amirmushichge/pixel-plays/blob/main/MUSIC.md)。本项目独立实现代码与图像，全部音效由 Web Audio 实时合成。
- 地标轮廓参考 [天坛公园](https://www.tiantanpark.cn/en/Scenic/detail/1396.html)、[北京中轴线地标介绍](https://english.beijing.gov.cn/specials/centralaxis/landmarksalongthecentralaxis/)、[北京市北海公园导览](https://english.beijing.gov.cn/specials/parktours/guidevisitors/beihaipark/index.html)、[KPF 中信大厦](https://www.kpf.com/project/citic-tower-china-zun) 和 [OMA 央视总部](https://www.oma.com/projects/cctv-headquarters)。场景动线、景观距离和人流按小游戏需要缩编。
- 烤鸭场景的挂炉、果木火和移鸭转色参考[北京市的京菜介绍](https://english.beijing.gov.cn/beijinginfo/culture/202005/t20200525_1908295.html)，片中的火候和时间为游戏设定。
