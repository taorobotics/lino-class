# Teaching the Pythagorean theorem with Lino Class

<p align="center"><a href="GUIDE.md" lang="zh">简体中文</a> &ensp;·&ensp; <a href="GUIDE.zh-Hant.md" lang="zh-Hant">繁體中文</a> &ensp;·&ensp; <strong>English</strong> &ensp;·&ensp; <a href="GUIDE.ja.md" lang="ja">日本語</a></p>

<p align="center"><a href="https://class.quizwink.com/?lang=en"><strong>Open the whiteboard</strong></a> &ensp;·&ensp; <a href="../i18n/README.en.md">Project home</a></p>

“The blue square covers 9 unit squares and the green one covers 16. How much area does the orange square cover?” Give students time to predict, then drag the diagram to test their ideas. Finish with a ladder and a shortcut across a lawn. **The sample lesson includes everything you need. No AI connection is required.**

## Contents

- [Open the sample lesson](#open)
- [Prepare the investigation](#explore)
- [Add a practice question](#practice)
- [Optional AI questions](#ai)
- [Present the lesson](#teach)
- [Print, share and back up](#print)

<a name="open"></a>

## Open the sample lesson

Use the globe at the top to change languages. Your browser remembers your choice. The sample lesson and built-in question bank follow the selected language. Your own writing and questions you have reviewed and added keep their original wording. For a bilingual worksheet, add a question in one language, switch languages and add a second question.

The first time you open Lino Class, **Grade 8 Math · Pythagorean theorem** appears. **Lesson plan** lists three pages in order, starting with the theorem, followed by **How high does the ladder reach?** and **How much shorter is the shortcut?** On a small screen, open the page list or **Question builder** from the controls above the board.

If you see a previous lesson, select its title at the top and choose **Load the Pythagorean theorem demo**. **This browser autosaves one lesson for this site.** In the replacement dialog, choose **Download current lesson** and check that the file has been saved before selecting **Open lesson**.

<a name="explore"></a>

## Prepare the investigation

1. On the first page, choose **Reset lengths** to set the legs to 3 and 4. If you can see the result, select **Hide result**.
2. Choose **Select & drag** on the toolbar. Drag the blue point horizontally to change a or the green point vertically to change b. Each leg can be any whole number from 2 to 8. On a phone in portrait orientation, you can also use the plus and minus buttons beside the lengths.
3. Set a to 6 and keep b at 4. Choose **Show result** and check 36 + 16 = 52. The hypotenuse is √52, about 7.21. Ask, “If the area is a whole number, must the side length be a whole number too?”
4. Reset the lengths for the 3–4–5 exercise. Select the page title to edit the question above the diagram.

Write an equation with the pen and mark the given lengths with the highlighter. The eraser removes an entire stroke when it touches any part of it. Choose **Undo** if you erase too much. Switch back to **Select & drag** to move the points again.

To bring in a textbook screenshot, use **Insert image** or paste it on the board. Choose **Select & drag** to position it. You can use a PNG, JPEG or WebP image up to 12 MB. An empty board accepts the image directly. On any other page, Lino Class inserts a new image page after the current one.

<a name="practice"></a>

## Add a practice question

Return to the theorem page and choose **Local practice** in **Question builder**. To write a question yourself, choose **Add page** and **Write a question**.

1. Check that the legs are 3 and 4, then choose **Challenge**. The first question asks for the altitude to the hypotenuse. Read the problem before opening the answer and explanation.
2. Check the triangle’s area using two different bases. The hypotenuse is 5 cm, so 5 × height = 3 × 4 and the height is 12/5 cm. Try another question if you like, checking its values and units.
3. Choose **Review & add**. You can edit the title, question, answer and explanation. After any edits, work through the question again, tick the confirmation box and choose **Add to lesson**.
4. The new question appears immediately after the current page with its answer hidden. To leave the challenge until last, open **…** next to its thumbnail and choose **Move down** until it follows the lawn problem.

Local practice offers 15 question types across **Basic**, **Variation** and **Challenge**. Dragging the points updates the preview in the question builder. Questions already in the lesson keep the wording and values you approved.

<a name="ai"></a>

## Optional AI questions

Choose **Connect API** at the top. The recommended provider, [LinoRoute](https://linoroute.com/), is operated by the author of Lino Class. Follow the link to LinoRoute to get a key for your account. Paste it in the API key field, check that you can use the selected model ID, then choose **Use in this tab**.

You can choose another preset and enter the key for that provider. For a custom OpenAI-compatible service, enter the HTTPS base URL from a provider you trust. Remove a trailing `/chat/completions` or `/models`. Changing the provider or editing a custom base URL clears the key field.

1. Open **AI questions** and select **Variation**. The model is asked to write in the current interface language. Try these instructions.

   > Write a problem about measuring a distance on the school grounds. Two paths meet at a right angle. One is 30 m long and the other is 40 m long. Ask students to find the straight-line distance between the two far ends. Leave the answer out of the question.

2. To use handwriting or a picture, choose **Select board area** and drag a rectangle over the material. Check the thumbnail. Select the area again if the crop includes anything you want to leave out.
3. Select **Preview request**. Check the destination, model, difficulty, instructions and material. Remove student names, grades and any other private information before choosing **Send & generate**.
4. Solve the draft independently. The distance should be 50 m. Check that the model kept both lengths, specified a right angle and included the units. Review and add the question as you would a local exercise.

### What the provider receives

Each request includes the difficulty and your instructions. The material depends on your selection.

| Selection | Classroom material sent to the model |
| --- | --- |
| Theorem page, no selection | The topic and the two current leg lengths |
| Board or exercise page, no selection | The page title and the board text or question |
| Selected area | An image of the visible content in that rectangle, including handwriting and any revealed answer inside it |

After you confirm, the browser uses your key to contact the selected provider directly. The provider may charge for the request. The key stays in the current page’s memory and is excluded from lesson files. Refresh the page to clear it. On a shared computer, you can also select the provider name at the top and choose **Clear key**.

If a request fails, check your key, access to the model and whether the service allows cross-origin browser requests. You need a chat model with JSON output support. For a selected area, the model also needs image input. During a lesson, you can switch back to **Local practice** or write a question yourself.

<a name="teach"></a>

## Present the lesson

Connect a projector through your computer’s display settings or share your browser window. Return to the first page and choose **Start lesson**. The browser will try to enter full screen. Notes from preparation, the theorem result and exercise answers are hidden initially.

| Page | Ask the class | Reveal and check |
| --- | --- | --- |
| Pythagorean theorem | What is the total area of the two smaller squares? | Choose **Show result**. The area is 9 + 16 = 25, so the hypotenuse is 5. |
| How high does the ladder reach? | Which side of the triangle represents the 5 m ladder? | Choose **Show answer**. The height is √(5² − 3²) = 4 m. |
| How much shorter is the shortcut? | Do we need the diagonal length or the difference between the routes? | The two edges total 17 m. The diagonal is 13 m. The shortcut saves 4 m. |

Use the page buttons or the left and right arrow keys to move through the lesson. Press the space bar to show or hide the result or answer. If a draggable point has keyboard focus, the arrow keys adjust its side length. Click a blank part of the board before turning the page.

**Changes and handwriting during the presentation are temporary.** To keep a student’s solution, take a screenshot on your device before choosing **End lesson**. Lino Class then restores your prepared lesson.

<a name="print"></a>

## Print, share and back up

After the presentation, choose **Export**.

| Goal | Choose | Contents |
| --- | --- | --- |
| Give students work to complete | Student worksheet | Exercises in lesson order with working space. Answers and explanations are omitted. |
| Mark the work | Teacher answer key | Questions, answers and worked solutions. |
| Share one page | Board image | A PNG with visible notes and answers. Check it before sharing. |
| Keep editing on another device | Lesson file | An editable JSON file containing images, preparation notes and teacher answers. |

Worksheets contain the text of exercise pages. Board pages, handwritten notes and diagrams are omitted. If a question refers to a diagram, put the necessary measurements and conditions in the wording. If printing is unavailable, add at least one exercise. In the browser’s print dialog, select a printer or save a PDF.

On the other computer, select the lesson title, choose **Open lesson file** and select the saved JSON. Check the replacement prompt before confirming. A lesson can contain up to 150 pages. The import limit is 64 MB. If the browser reports that the lesson is unsaved, download a lesson file before leaving the page. **Give students the worksheet. Keep the lesson file with your teacher materials because it contains the answers.**
