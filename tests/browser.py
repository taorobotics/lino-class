"""Chrome smoke test. Run python tests/browser.py [deployment-url] with Playwright installed.

Only GET requests to the app origin are allowed through. No real model or key is used.
"""

import argparse
import json
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright


BASE = "https://gateway.example.org/v1"
KEY = "lino-class-test-only-no-credentials"
MODEL = "mock/classroom"
TEXT = {
    "level": "变式", "title": "直角三角形测量",
    "question": "一块直角三角形木板的两条直角边长为 6 米和 8 米，求斜边长。",
    "answer": "10 米", "explanation": "由勾股定理，斜边长为 √(6² + 8²) = 10 米。",
}
IMAGE = {
    "level": "挑战", "title": "计算斜边上的高",
    "question": "直角三角形的两条直角边长为 6 米和 8 米，斜边上的高是多少米？",
    "answer": "4.8 米", "explanation": "斜边长 10 米，两种方法计算面积得到高为 6 × 8 ÷ 10 = 4.8 米。",
}


def button(container, name):
    return container.get_by_role("button", name=name, exact=True)


def connect(page):
    page.get_by_title("设置 API").click()
    dialog = page.get_by_role("dialog", name="接入自己的 API")
    key = dialog.get_by_label("API Key", exact=True)
    key.fill(KEY)
    dialog.get_by_role("combobox").select_option(label="自定义 · OpenAI 兼容")
    expect(key).to_have_value("")
    base = dialog.get_by_label("Base URL")
    base.fill("http://gateway.example.org/v1")
    dialog.get_by_label("模型 ID").fill(MODEL)
    key.fill(KEY)
    button(dialog, "本页使用").click()
    expect(dialog.get_by_role("alert")).to_contain_text("HTTPS")
    base.fill(BASE + "/")
    expect(key).to_have_value("")
    key.fill(KEY)
    button(dialog, "本页使用").click()
    expect(page.get_by_title("设置 API")).to_have_text("自定义")


def drag(page, start, end):
    # Map board coordinates through its current zoom and CSS layout.
    points = page.locator(".paper > svg").evaluate(
        """(svg, pts) => pts.map(([x, y]) => {
          const p = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM())
          return [p.x, p.y]
        })""", [start, end])
    page.mouse.move(*points[0])
    page.mouse.down()
    page.mouse.move(*points[1], steps=8)
    page.mouse.up()


def crop(page):
    # Two independent witnesses. Only the red line belongs to the chosen rectangle.
    page.get_by_title("朱红").click()
    drag(page, (80, 235), (355, 235))
    page.get_by_title("青绿").click()
    drag(page, (680, 235), (955, 235))
    board = page.locator(".paper > svg")
    for color in ("#ef5345", "#008c76"):
        expect(board.locator(f'path[stroke="{color}"]')).to_have_count(1)
    button(page, "框选板书或截图").click()
    drag(page, (30, 105), (505, 285))
    thumb = page.get_by_alt_text("选中的板书区域")
    expect(thumb).to_be_visible()
    width, height, red, green = thumb.evaluate("""async img => {
      await img.decode()
      const canvas = document.createElement('canvas')
      const w = canvas.width = img.naturalWidth, h = canvas.height = img.naturalHeight
      const g = canvas.getContext('2d')
      g.drawImage(img, 0, 0)
      const pixels = g.getImageData(0, 0, w, h).data
      let red = 0, green = 0
      for (let i = 0; i < pixels.length; i += 4) {
        const [r, g, b] = [pixels[i], pixels[i+1], pixels[i+2]]
        if (r > 210 && g < 110 && b < 100) red++
        if (r < 30 && g > 115 && g < 160 && b > 90 && b < 145) green++
      }
      return [w, h, red, green]
    }""")
    assert abs(width - 950) <= 5 and abs(height - 360) <= 5, (width, height)
    assert red > 100 and green == 0, (red, green)
    image = thumb.get_attribute("src")
    assert image.startswith("data:image/png;base64,")
    return image


def generate(page, calls, draft, instruction, image=None):
    assistant = page.locator(".assistant")
    button(assistant, draft["level"]).click()
    assistant.get_by_label("出题要求").fill(instruction)
    prompt = {"level": draft["level"], "instruction": instruction, "context": ""}
    prior = 1 if image else 0
    dialog = page.get_by_role("dialog", name="确认发送内容")
    for attempt in range(2):
        button(assistant, "预览发送内容").click()
        expect(dialog).to_be_visible()
        for value in (BASE, MODEL, instruction, draft["level"]):
            expect(dialog).to_contain_text(value)
        expect(dialog).not_to_contain_text(KEY)
        if image:
            assert dialog.get_by_alt_text("即将发送的板书区域").get_attribute("src") == image
            expect(dialog.locator(".context")).to_have_count(1)
            expect(dialog).not_to_contain_text(TEXT["question"])
        else:
            expect(dialog.locator("img")).to_have_count(0)
            prompt["context"] = dialog.locator(".context").first.inner_text()
            assert "勾股定理" in prompt["context"] and "3 和 4" in prompt["context"]
        assert len(calls) == prior, "Preview must not send a model request"
        if not attempt:
            button(dialog, "返回").click()
            expect(dialog).not_to_be_visible()
    button(dialog, "发送并出题").click()
    expect(assistant.locator(".question h3")).to_have_text(draft["title"])
    assert len(calls) == prior + 1
    request = calls[-1]
    assert request.header_value("authorization") == "Bearer " + KEY
    assert KEY not in request.post_data
    body = request.post_data_json
    assert body["model"] == MODEL and body["response_format"] == {"type": "json_object"}
    assert [m["role"] for m in body["messages"]] == ["system", "user"]
    content = body["messages"][1]["content"]
    if image:
        assert len(content) == 2 and content[0]["type"] == "text"
        assert content[1] == {"type": "image_url", "image_url": {"url": image}}
        assert TEXT["question"] not in request.post_data and TEXT["answer"] not in request.post_data
        content = content[0]["text"]
    else:
        assert isinstance(content, str) and "data:image/" not in request.post_data
    assert json.loads(content) == prompt


def review(page, draft):
    slides = page.locator(".rail .slide")
    count = slides.count()
    button(page, "核对并加入课堂").click()
    dialog = page.get_by_role("dialog", name="核对练习题")
    for label, field in [("题干", "question"), ("答案", "answer"), ("解析", "explanation")]:
        expect(dialog.get_by_role("textbox", name=label, exact=True)).to_have_value(draft[field])
    button(dialog, "加入课堂").click()
    expect(dialog).to_be_visible()
    expect(slides).to_have_count(count)
    verified = dialog.get_by_role("checkbox")
    verified.check()
    title = draft["title"] + "（已核对）"
    dialog.get_by_label("标题").fill(title)
    expect(verified).not_to_be_checked()
    verified.check()
    button(dialog, "加入课堂").click()
    expect(slides).to_have_count(count + 1)
    expect(page.locator(".slide.selected .slideText")).to_contain_text(title)
    board = page.locator(".paper > svg")
    expect(board).not_to_contain_text(draft["answer"])
    button(page, "揭示答案").click()
    expect(board).to_contain_text(draft["answer"])
    button(page, "隐藏答案").click()
    expect(board).not_to_contain_text(draft["answer"])
    expect(page.locator(".saveState")).to_have_text("本机已保存")
    return title


def project_links(page, tag, parent):
    links = page.locator(parent + " .projectLinks a")
    expect(links.first).to_be_visible()
    assert links.evaluate_all("items => items.map(item => item.href)") == [
        "https://quizwink.com/?lang=" + tag, "https://github.com/taorobotics/lino-class"
    ]
    page.locator(".sponsorButton").click()
    offers = page.locator("dialog .sponsorBanners a")
    expect(offers).to_have_count(2)
    assert offers.evaluate_all("items => items.map(item => item.href)") == [
        "https://linoroute.com/", "https://shop.linoroute.com/"
    ]
    page.locator(".sponsorBanners img").evaluate_all("items => Promise.all(items.map(i => i.decode()))")
    expect(offers.locator("img.ready")).to_have_count(2)
    assert all(link.inner_text().startswith("LinoRoute") for link in offers.all())
    assert page.evaluate("document.body.scrollWidth <= innerWidth")
    page.keyboard.press("Escape")
    expect(page.locator("dialog")).to_have_count(0)


def languages(page, url):
    picker = page.locator("header select")
    root = urlsplit(url)._replace(query="", fragment="").geturl()
    variants = [
        ("zh-CN", "zh", "勾股定理", "基础"),
        ("zh-Hant", "zh-Hant", "畢氏定理", "基礎"),
        ("en", "en", "Pythagorean theorem", "Basic"),
        ("ja", "ja", "三平方の定理", "基礎"),
    ]
    for tag, code, theorem, level in variants:
        page.goto(root + "?lang=" + code)
        expect(picker).to_have_value(tag)
        expect(page.locator("html")).to_have_attribute("lang", tag)
        expect(page.locator(".paper")).to_contain_text(theorem)
        expect(page.locator(".levels button").first).to_have_text(level)
        project_links(page, tag, "header")
        page.locator("header .primary").click()
        expect(page.locator("main.teaching")).to_be_visible()
        expect(page.locator(".projectLinks, .sponsorButton, .sponsorBanners")).to_have_count(0)
        page.locator("header .outline").click()
        page.locator(".switcher button").last.click()
        page.locator(".assistScroll > .primary").click()
        expect(page.locator("#provider")).to_be_visible()
        page.keyboard.press("Escape")
        page.locator("header .outline").click()
        expect(page.locator("dialog .entry")).to_have_count(4)
        page.keyboard.press("Escape")

    page.goto(root)
    expect(picker).to_have_value("ja")
    page.get_by_role("slider").first.press("ArrowRight")
    picker.select_option("zh-CN")
    expect(page.get_by_role("slider").first).to_have_attribute("aria-valuenow", "4")
    button(page, "撤销").click()
    expect(page.get_by_role("slider").first).to_have_attribute("aria-valuenow", "3")
    connect(page)
    prompt = "A multilingual lesson · 双语课"
    page.locator("#instruction").fill(prompt)
    for tag, code, theorem, level in variants:
        picker.select_option(tag)
        assert parse_qs(urlsplit(page.url).query)["lang"] == [code]
        expect(page.locator("#instruction")).to_have_value(prompt)
        page.locator(".assistScroll > .primary").click()
        preview = page.locator("dialog")
        for value in (BASE, MODEL, theorem, level, prompt):
            expect(preview).to_contain_text(value)
        expect(preview).not_to_contain_text(KEY)
        page.keyboard.press("Escape")

    page.set_viewport_size({"width": 360, "height": 780})
    for tag, _, theorem, _ in variants:
        picker.select_option(tag)
        expect(page.locator(".editTitle")).to_have_text(theorem)
        assert page.evaluate("document.body.scrollWidth <= innerWidth")
        assert page.locator(".languagePicker").bounding_box()["width"] >= 30
    page.locator(".boardHead > .icon").first.click()
    project_links(page, "ja", ".rail")
    print("PASS toolbox and sponsor links, banner loading and clean classroom view")
    page.set_viewport_size({"width": 1500, "height": 960})
    print("PASS four direct links, persistence, live switching, undo, localized previews and mobile header")


def run(url):
    parsed = urlsplit(url)
    if parsed.scheme not in ("http", "https") or not parsed.hostname or parsed.username or parsed.password:
        raise ValueError("Supply an HTTP(S) deployment URL without credentials")
    origin = (parsed.scheme, parsed.hostname, parsed.port or (443 if parsed.scheme == "https" else 80))
    calls, blocked, errors = [], [], []

    def intercept(route):
        req = route.request
        if req.url == BASE + "/chat/completions" and req.method in ("POST", "OPTIONS"):
            cors = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS",
                    "Access-Control-Allow-Headers": "authorization, content-type"}
            if req.method == "OPTIONS":
                route.fulfill(status=204, headers=cors)
                return
            calls.append(req)
            draft = TEXT if len(calls) == 1 else IMAGE
            message = {"role": "assistant", "content": json.dumps(draft, ensure_ascii=False)}
            route.fulfill(headers=cors, json={"choices": [{"message": message, "finish_reason": "stop"}]})
            return
        target = urlsplit(req.url)
        address = (target.scheme, target.hostname, target.port or (443 if target.scheme == "https" else 80))
        if req.method == "GET" and address == origin:
            route.continue_()
        else:
            blocked.append(req.resource_type)
            route.abort()

    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", args=["--disable-background-networking"])
        context = browser.new_context(viewport={"width": 1500, "height": 960}, service_workers="block")
        context.route("**/*", intercept)
        page = context.new_page()
        page.on("pageerror", lambda exc: errors.append(exc.name))
        page.set_default_timeout(8000)
        try:
            languages(page, url)
            assert not calls and not blocked
            page.goto(urlsplit(url)._replace(query="lang=zh", fragment="").geturl(), wait_until="domcontentloaded")
            connect(page)
            generate(page, calls, TEXT, "请换成木板测量的情境。")
            first = review(page, TEXT)
            print("PASS custom API, text preview, explicit send and teacher review")
            image = crop(page)
            generate(page, calls, IMAGE, "根据框选区域出一道挑战题。", image)
            second = review(page, IMAGE)
            print("PASS crop pixels, image-only context, preview and teacher review")
            storage = json.dumps(context.storage_state(indexed_db=True), ensure_ascii=False)
            assert KEY not in storage and first in storage and second in storage
            assert not page.evaluate("key => JSON.stringify(sessionStorage).includes(key)", KEY)
            page.reload(wait_until="domcontentloaded")
            for title in (first, second):
                expect(page.locator(".slideText").filter(has_text=title)).to_have_count(1)
            settings = page.get_by_title("设置 API")
            expect(settings).to_have_text("接入 API")
            settings.click()
            expect(page.get_by_label("API Key", exact=True)).to_have_value("")
            assert len(calls) == 2 and not blocked and not errors, (len(calls), blocked, errors)
            print("PASS reload retained both cards and cleared credentials. Two mocked completions.")
        finally:
            context.close()
            browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url", nargs="?", default="http://127.0.0.1:5196/")
    run(parser.parse_args().url)
