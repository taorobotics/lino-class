<p align="center">
  <a href="https://class.quizwink.com/?lang=en"><img src="../.github/readme/en/cover.svg" width="1200" alt="Lino Class · Open-source interactive whiteboard"></a>
</p>

<p align="center"><a href="../README.md" lang="zh">简体中文</a> &ensp;·&ensp; <a href="README.zh-Hant.md" lang="zh-Hant">繁體中文</a> &ensp;·&ensp; <strong>English</strong> &ensp;·&ensp; <a href="README.ja.md" lang="ja">日本語</a></p>

<p align="center"><strong>Teach with a diagram students can change, then turn your questions into a printable worksheet.</strong></p>

<p align="center"><a href="https://class.quizwink.com/?lang=en"><strong>Open the whiteboard</strong></a> &ensp;·&ensp; <a href="../docs/GUIDE.en.md">Teacher’s guide</a> &ensp;·&ensp; <a href="https://quizwink.com/?lang=en">Open-source tools</a> &ensp;·&ensp; <a href="#sponsor">Sponsor</a> &ensp;·&ensp; <a href="../LICENSE">MIT license</a></p>

Open Lino Class and try a lesson on the Pythagorean theorem. Drag a vertex to change the squares on all three sides of the triangle. The practice question updates too. Ask students to predict the area of the orange square, reveal the result, then print a worksheet from the questions you chose.

No account is required. The whiteboard, interactive diagram, built-in questions and printing are free. To make a new question from handwritten notes, you can connect your own AI provider.

Use the globe at the top to switch between Simplified Chinese, Traditional Chinese, English and Japanese. Your browser remembers the setting. The sample lesson and built-in question bank follow the selected language. AI questions use it too. Your own writing and questions you have reviewed and added stay in their original language.

![Dragging the diagram, choosing a question, checking the answer and starting a lesson in Lino Class](../docs/demo.en.gif)

## Contents

- [Try a lesson](#trial)
- [Prepare your own materials](#prepare)
- [Sponsor · LinoRoute](#sponsor)
- [Connect your own API](#ai)
- [Save and share](#share)
- [Run locally and deploy](#deploy)
- [Contribute](#contribute)
- [Design references and licensing](#credits)

<a name="trial"></a>

## Try a lesson

1. [Open the sample lesson](https://class.quizwink.com/?lang=en) and select **Hide result**. Drag the blue point to change leg a from 3 to 6. Keep b at 4. On a phone in portrait orientation, use the plus and minus buttons beside the lengths.
2. Ask, “What’s the area of the orange square?” Choose **Show result** to check 36 + 16 = 52. Then ask, “Is the length of the hypotenuse a whole number too?”
3. Choose **Challenge** on the right and check the solution. Select **Review & add**, edit the question if needed, work it out yourself and tick the confirmation box. Add it to the lesson to insert it after the current page.
4. Select **Start lesson**. Use the left and right arrow keys to change pages and the space bar to reveal an answer. Ending the lesson discards in-class notes and changes and restores the lesson you prepared.

![Showing the answer and reasoning for the ladder problem on the classroom screen](../docs/teaching.en.png)

<a name="prepare"></a>

## Prepare your own materials

| Goal | How to do it |
| --- | --- |
| Work through your own example | Click the lesson title to create a lesson. Enter text on the blank board, paste or upload a PNG, JPEG or WebP image and annotate it with the pen or highlighter. |
| Invite a prediction | Choose **Add page**, then **Explore the Pythagorean theorem**. Each leg takes whole numbers from 2 to 8. Choose from 15 question types across Basic, Variation and Challenge. |
| Change the order | In **Lesson plan**, click the **…** beside a thumbnail to duplicate, move, edit or delete a page. |
| Teach another subject | Write your own question or ask AI to draft one from text or a selected area of the board. Review and edit it before adding it. |

The interactive diagram and local question bank currently cover the Pythagorean theorem. You can use the whiteboard, images and custom questions for any subject. The [teacher’s guide](../docs/GUIDE.en.md) walks through a complete lesson.

<a name="sponsor"></a>

## Sponsor · LinoRoute

The creator of Lino Class runs both services. You can also open them from **LinoRoute** at the bottom of the **Lesson plan** panel.

<p align="center">
  <a href="https://linoroute.com/"><img src="../.github/readme/en/linoroute-api.svg" width="49%" alt="LinoRoute · AI API Gateway"></a>
  <a href="https://shop.linoroute.com/"><img src="../.github/readme/en/linoroute-shop.svg" width="49%" alt="LinoRoute · AI Memberships"></a>
</p>

- The **[AI API Gateway](https://linoroute.com/)** lets you switch between models with a single key. For AI questions, choose **LinoRoute** in the API settings and enter your key and a model ID available to your account.
- Visit **[AI Memberships](https://shop.linoroute.com/)** to start or renew a ChatGPT, Claude or Gemini subscription. Subscriptions and API usage are billed separately.

You can also connect another provider. The whiteboard, built-in questions and printing are free.

<a name="ai"></a>

## Connect your own API

Select the key icon at the top, choose a provider and enter its API key and a model ID you have access to. **Use in this tab** applies the settings until you reload the page. **A model request is sent only when you select Send & generate in the preview.**

- Presets include DeepSeek, OpenAI, Gemini, Alibaba Cloud Model Studio, SiliconFlow and OpenRouter. You can edit the model ID. Access depends on the provider, account permissions and available credit.
- For a custom service, enter its HTTPS base URL. The app appends `/chat/completions` and uses Bearer authentication and JSON object responses. The provider must allow cross-origin browser requests. To use an image, choose a model that supports image input.

Without a selection, the activity sends the topic and the two leg lengths. Other pages send the title and the page text or question. If you select an area, the only classroom material attached is a PNG of that area. Each request includes the difficulty and your instructions. **Check for student names, grades and visible answers before sending.** Verify each generated question and its solution.

Your browser contacts the selected provider directly. The provider may charge for usage. The key is held in page memory, cleared on refresh and excluded from lesson files. Use a dedicated key on a site you trust.

<a name="share"></a>

## Save and share

Lino Class autosaves one lesson in this browser’s IndexedDB for the current site. Before changing devices, moving to a different site or clearing browser data, use **Export** to download the lesson file.

| Export | What you get |
| --- | --- |
| Student worksheet | Questions with space for students to show their work. You can save a PDF from the print dialog. |
| Teacher answer key | Answers and worked solutions for marking. |
| Board image | A PNG that includes any answers and annotations currently visible. |
| Lesson file | Editable JSON you can open again. It contains teacher answers, so keep it out of student handouts. |

Printing includes text from exercise pages only. Export illustrations and handwriting separately as a PNG. Each lesson supports up to 150 pages. Imported JSON files can be up to 64 MB and individual images up to 12 MB.

<a name="deploy"></a>

## Run locally and deploy

We recommend Node.js 24 and npm. The site runs without a backend or environment variables.

```sh
git clone https://github.com/taorobotics/lino-class.git
cd lino-class
npm ci
npm run dev -- --port 5196
```

Open [http://127.0.0.1:5196/](http://127.0.0.1:5196/). Run `npm run build` and publish `dist/` to a static host with HTTPS. To use GitHub Pages, select GitHub Actions as the source in your repository’s Pages settings. The [Pages workflow](../.github/workflows/pages.yml) tests, builds and deploys changes pushed to main.

<a name="contribute"></a>

## Contribute

```sh
npm test
npm run build
```

To test the API flow, start the local site first. With Python and Chrome installed, run the following commands. Playwright intercepts and simulates model requests in the browser. The tests cover selection boundaries, teacher review, restoring a lesson after refresh and clearing the key. They use a dummy key.

```sh
python -m pip install "playwright>=1.51"
python tests/browser.py http://127.0.0.1:5196/
```

- The [interactive diagram](../src/Proof.tsx) and [whiteboard](../src/Board.tsx) use SVG. [Ink.tsx](../src/Ink.tsx) handles drawing, erasing and selection.
- [Built-in and AI questions](../src/questions.ts) share a data format. Please add [independent checks of the answers](../tests/questions.test.mjs) for new question types.
- [Lesson storage](../src/lesson.ts) and [worksheet layout](../src/handout.ts) are separate. Keep the student worksheet generator from reading teacher answers.

Share classroom use cases or steps to reproduce a bug in [Issues](https://github.com/taorobotics/lino-class/issues). Remove personal information and API keys first.

<a name="credits"></a>

## Design references and licensing

The [WeduBoard website](https://weduboard.com/) and [open-source project](https://github.com/wy51ai/weduboard) demonstrated the workflow of selecting board content, generating a question and having a teacher review it. We designed and implemented Lino Class independently, focusing on draggable maths diagrams, staged reveals and a local question bank. No WeduBoard code or assets are included.

Lino Class is released under the [MIT License](../LICENSE). See the [third-party notices](../public/third-party-notices.txt) for the licenses of dependencies distributed with the site.

The cover and interface use Manrope and Noto Sans. The LinoRoute illustrations come from [Quizwink](https://github.com/taorobotics/quizwink-home). Trademarks belong to their respective owners.
