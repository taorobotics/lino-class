<p align="center">
  <a href="https://class.quizwink.com/?lang=zh"><img src=".github/readme/zh/cover.svg" width="1200" alt="Lino Class · 开源互动白板"></a>
</p>

<p align="center"><strong>简体中文</strong> &ensp;·&ensp; <a href="i18n/README.zh-Hant.md" lang="zh-Hant">繁體中文</a> &ensp;·&ensp; <a href="i18n/README.en.md" lang="en">English</a> &ensp;·&ensp; <a href="i18n/README.ja.md" lang="ja">日本語</a></p>

<p align="center"><strong>拖动图形讲清一个概念，挑选练习，打印学生带得走的练习单。</strong></p>

<p align="center"><a href="https://class.quizwink.com/?lang=zh"><strong>打开在线白板</strong></a> &ensp;·&ensp; <a href="docs/GUIDE.md">教师使用指南</a> &ensp;·&ensp; <a href="https://quizwink.com/?lang=zh-CN">开源工具箱</a> &ensp;·&ensp; <a href="#sponsor">赞助商</a> &ensp;·&ensp; <a href="LICENSE">MIT 开源协议</a></p>

第一次打开就能试讲勾股定理。拖动三角形的顶点，三块正方形和右侧练习一起变化。等学生猜完答案，再揭示面积关系。下课前，把选好的题打印成练习单。

无需注册。白板、互动模型、本地题库和打印免费使用。想围绕一段手写板书出新题时，可以接入自己的模型。

点顶部的地球图标，在简体中文、繁體中文、English 和日本語之间切换。浏览器会记住选择。示范课和本地题库跟随界面语言，AI 也按当前语言出题。你写的内容和已核对加入的题卡会保留原文。

![Lino Class 实际操作，拖动图形、选择练习、核对题卡并授课](docs/demo.gif)

## 目录

- [试讲一节课](#trial)
- [准备自己的课件](#prepare)
- [赞助商 · LinoRoute](#sponsor)
- [用自己的 API 出题](#ai)
- [保存与分享](#share)
- [本地运行与部署](#deploy)
- [参与开发](#contribute)
- [设计参考与许可](#credits)

<a name="trial"></a>

## 试讲一节课

1. [打开示范课](https://class.quizwink.com/?lang=zh)，点「隐藏结论」。拖住蓝点把直角边 a 从 3 拉到 6，保持 b 为 4。手机竖屏也能用边长旁的加减按钮。
2. 问学生「橙色正方形的面积是多少？」点「揭示结论」，核对 36 + 16 = 52。再问「斜边长也是整数吗？」
3. 右边选「挑战」，检查答案与解析。点「核对并加入课堂」，改好题干、亲自验算后再勾选确认。题卡会插到当前页之后。
4. 点「开始授课」。用左右方向键翻页，用空格揭示答案。课堂中的批注和改动会在结束授课后丢弃，备课内容保留。

![课堂投屏时逐步呈现梯子问题的答案和解析](docs/teaching.png)

<a name="prepare"></a>

## 准备自己的课件

| 想做什么 | 从哪里开始 |
| --- | --- |
| 讲自己的例题 | 点课件名称新建课件。在空白板书上输入文字，粘贴或上传 PNG、JPEG、WebP，再用画笔或荧光笔批注 |
| 让学生先猜再验证 | 点「添加页面」，选择「互动探究 · 勾股定理」。两边均可取 2 到 8 的整数，提供基础、变式和挑战共 15 种本地题型 |
| 调整讲课顺序 | 在「课堂流程」的缩略图旁点「…」，复制、移动、编辑或删除页面 |
| 给其他学科出题 | 选择「自己写一道题」，或用 AI 根据文字或框选图片生成可编辑题卡 |

互动模型和本地题库目前聚焦勾股定理。其他学科也能用白板、图片和手动题卡备课。更详细的示例见[教师使用指南](docs/GUIDE.md)。

<a name="sponsor"></a>

## 赞助商 · LinoRoute

Lino Class 的作者运营以下两项服务。点击白板左侧「课堂流程」底部的 LinoRoute，也能找到这两个入口。

<p align="center">
  <a href="https://linoroute.com/"><img src=".github/readme/zh/linoroute-api.svg" width="49%" alt="LinoRoute · AI API 中转站"></a>
  <a href="https://shop.linoroute.com/"><img src=".github/readme/zh/linoroute-shop.svg" width="49%" alt="LinoRoute · AI 会员代充"></a>
</p>

- **[AI API 中转站](https://linoroute.com/)**　用一把密钥切换多个模型。在白板的 API 设置中选择「LinoRoute」，填写密钥和账号可用的模型 ID，即可用 AI 出题。
- **[AI 会员代充](https://shop.linoroute.com/)**　用于开通或续费 ChatGPT、Claude、Gemini 等会员。会员订阅与 API 用量分开计费。

你也可以接入其他服务商。使用白板、本地题库和打印功能无需购买任何服务。

<a name="ai"></a>

## 用自己的 API 出题

点顶部钥匙图标，选择服务商，填写对应的 API Key 和账号可用的模型 ID。点击「本页使用」仅在当前页面启用设置。**在预览中点「发送并出题」才会发出请求。**

- 内置 DeepSeek、OpenAI、Gemini、阿里云百炼、硅基流动和 OpenRouter 等连接预设。模型 ID 可改，实际可用性取决于服务商、模型权限和余额。
- 自定义服务填写 HTTPS 基础地址。应用会追加 `/chat/completions`，使用 Bearer 密钥和 JSON 对象格式。服务需要允许浏览器跨域请求，图片模式还需要模型支持视觉输入。

未框选时，勾股页提供主题与边长，其他页提供标题与正文。框选后只附上选区的 PNG，不附整份课件。难度和出题要求会随请求发送。**先检查选区是否包含学生姓名、成绩或已揭示的答案。** 模型生成的内容可能有误，请逐题核对。

浏览器直接请求你选的服务商，费用由服务商按用量收取。密钥只在当前页内存中使用，刷新即清除，不写入课件。请只在可信的部署上输入独立密钥。

<a name="share"></a>

## 保存与分享

课件按网站域名保存在当前浏览器的 IndexedDB 中，自动保存一份。换设备、换域名或清理浏览器前，请在「导出」中下载课件源文件。

| 导出项 | 适用场景 |
| --- | --- |
| 学生练习单 | 只含题干和作答区。在打印窗口中可以另存为 PDF |
| 教师解析单 | 包括参考答案和解析，方便批改 |
| 当前板书图片 | PNG 会保留当前可见的答案和批注 |
| 课件源文件 | 重新导入继续编辑。JSON 包含教师答案，请勿直接分发给学生 |

打印只收录练习页的文字。插图和手写笔迹可单独导出 PNG。课件最多 150 页，导入 JSON 上限为 64 MB，单张上传图片上限为 12 MB。

<a name="deploy"></a>

## 本地运行与部署

推荐 Node.js 24 和 npm。无需后端或环境变量。

```sh
git clone https://github.com/taorobotics/lino-class.git
cd lino-class
npm ci
npm run dev -- --port 5196
```

打开 [http://127.0.0.1:5196/](http://127.0.0.1:5196/)。运行 `npm run build` 后，将 `dist/` 部署到 HTTPS 静态站点。GitHub Pages 可在仓库设置的 Pages 页面选择 GitHub Actions，由 [发布工作流](.github/workflows/pages.yml) 在 main 分支更新后测试、构建和部署。

<a name="contribute"></a>

## 参与开发

```sh
npm test
npm run build
```

如需测试 API 交互，先启动本地网站，准备好 Python 和 Chrome，再执行以下命令。Playwright 在浏览器中拦截并模拟模型请求，检查选区边界、人工核对、刷新恢复和密钥清除。测试无需真实密钥。

```sh
python -m pip install "playwright>=1.51"
python tests/browser.py http://127.0.0.1:5196/
```

- [勾股互动模型](src/Proof.tsx) 和 [白板渲染](src/Board.tsx) 使用 SVG。画笔、擦除和框选见 [Ink.tsx](src/Ink.tsx)。
- [题库与模型请求](src/questions.ts) 共用题卡格式。添加新题型时请补充[独立计算校验](tests/questions.test.mjs)。
- [课件存取](src/lesson.ts) 和 [练习单排版](src/handout.ts) 分开处理。请保持学生练习单不读取教师答案。

欢迎通过 [Issues](https://github.com/taorobotics/lino-class/issues) 提交课堂场景和复现步骤。请先移除个人信息和密钥。

<a name="credits"></a>

## 设计参考与许可

感谢 [WeduBoard 官网](https://weduboard.com/) 和 [开源项目](https://github.com/wy51ai/weduboard) 展示的板书选区、出题与教师审核流程。Lino Class 独立设计并编写，围绕可拖动的数学模型、分步授课和本地题库展开，未复用参考项目的代码或素材。

本项目按 [MIT](LICENSE) 协议开源。随网站分发的依赖许可见[第三方许可说明](public/third-party-notices.txt)。

封面和界面采用 Manrope 与 Noto Sans 字体。LinoRoute 赞助卡片沿用 [Quizwink 开源工具箱](https://github.com/taorobotics/quizwink-home) 的插画，商标归各自权利人所有。
