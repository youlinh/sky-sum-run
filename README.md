# 云端数字跑酷

`dist` 是静态网页目录。使用支持 ES 模块的静态服务器即可运行。运行时不需要外部资源。

## 运行

- 在线游玩 [GitHub Pages](https://youlinh.github.io/sky-sum-run/)。
- 在项目目录执行 `python -m http.server 4173 --bind 127.0.0.1 --directory dist`，然后打开 [本地游戏](http://127.0.0.1:4173/)。在终端按 `Ctrl+C` 停止服务。
- 本地与线上地址各自保存游戏进度。

## 玩法

- 左右滑动或点击两侧按钮变道，键盘支持方向键、A 和 D。空格或 Esc 暂停。
- 普通关共 300 关，跑到终点过关，严格超过所有对手时立即获胜，首次夺冠解锁冲锋关。第 300 关结束后普通关重生。若此前还未解锁，发放钥匙并自动进入冲锋关。
- 冲锋关共 150 关。初始力量 10，对手初始 15，后续对手会成长。每 25 关增加一名目标对手。普通关升级不影响冲锋关初始值。
- 成绩存于当前浏览器的 localStorage，使用十进制字符串保存大整数。

## 测试

使用 Node.js 运行 `node --test tests/game.test.mjs`。测试包含两种解锁路线、多组随机种子、普通关重生、冲锋关完赛、升级价格和数字碰撞。

## 美术资源

菜单和云海使用随项目提供的原创画面。角色为 Blender 建模的 24 帧跑步循环。可在带有 sunrise.exr 的 Blender 4.3 环境中执行以下命令重新生成角色图集。

```sh
mkdir -p /tmp/sky-sum-frames
blender -b --factory-startup -P art/sprinter.py -- /tmp/sky-sum-frames
montage /tmp/sky-sum-frames/p*.png -background none -tile 6x4 -geometry +0+0 -quality 91 dist/assets/sprint.webp
```

标题使用 Noto Sans CJK SC Bold 字形生成，脚本为 `art/wordmark.py`。数字字体 Montserrat 的授权见 `dist/assets/License.txt`。
