"""実測: ショートスリーパー(トーク動画21分)を全音ハントで解析→何音素出るか"""
import sys, time
from playwright.sync_api import sync_playwright

AUDIO = r"C:\Users\maeba\Downloads\ショートスリーパーについて語るヒカキン.mp3"

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    ctx = browser.new_context(
        viewport={"width": 1400, "height": 1000},
        user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148",
    )
    page = ctx.new_page()
    logs = []
    page.on("console", lambda m: logs.append(m.text[:200]) if ("チャンク" in m.text or "認識" in m.text or "検出" in m.text or "エラー" in m.text) else None)
    errors = []
    page.on("console", lambda m: errors.append(m.text[:150]) if m.type == "error" else None)

    page.goto("http://localhost:3105", wait_until="networkidle", timeout=60000)
    page.wait_for_selector("text=AIモデル準備完了", timeout=240000)
    page.set_input_files("#audio-upload", AUDIO)
    page.wait_for_selector("text=選択中の素材", timeout=30000)
    page.click("text=解析開始")

    t0 = time.time()
    tgt = "統合検出結果"
    while True:
        body = page.inner_text("body")
        if tgt in body:
            break
        if "台本の単語分割に失敗" in body or "モデルが初期化されていません" in body:
            print("ERROR TEXT", body[-300:])
            break
        if time.time() - t0 > 1500:
            print("TIMEOUT")
            break
        time.sleep(5)
        if int(time.time() - t0) % 60 < 2:
            print("... %d min" % int((time.time() - t0) / 60), flush=True)

    page.click("text=統合検出結果", timeout=10000)
    try:
        page.wait_for_selector("table tbody tr", timeout=15000)
        rows = [tr.query_selector_all("td")[1].inner_text().strip()
                for tr in page.query_selector_all("table tbody tr") if len(tr.query_selector_all("td")) >= 2]
    except Exception:
        rows = []
    print("phonemes:", len(rows))
    print("first 20:", rows[:20])
    print("elapsed min:", round((time.time() - t0) / 60, 1))
    print("console errors:", errors[:5])
    print("last logs:", logs[-5:])
    print("OK" if len(rows) >= 30 else "NG")
    browser.close()