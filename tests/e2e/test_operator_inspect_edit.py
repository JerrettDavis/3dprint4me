"""Project check page: edit laser settings on an .xcs and export it. Real operator dev server, real page, synthetic project (no vendor files)."""
from contextlib import contextmanager
import json
import os
from pathlib import Path
import socket
import subprocess
import time
import urllib.request

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PROJECT_SCRIPT = ROOT / "tests" / "support" / "make-synthetic-xcs.mjs"


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@contextmanager
def operator_server():
    port = free_port()
    env = {**os.environ, "OPERATOR_PORT": str(port), "OPERATOR_HOST": "127.0.0.1"}
    proc = subprocess.Popen(["node", str(ROOT / "scripts/operator-server.mjs")], cwd=ROOT, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(60):
            try:
                urllib.request.urlopen(f"http://127.0.0.1:{port}/inspect", timeout=1).read(1)
                break
            except Exception:
                time.sleep(0.25)
        else:
            raise RuntimeError("operator server did not start")
        yield f"http://127.0.0.1:{port}"
    finally:
        proc.terminate()
        proc.wait(timeout=10)


def test_edit_a_setting_and_download_a_valid_project(tmp_path):
    project = subprocess.run(["node", str(PROJECT_SCRIPT)], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    source = tmp_path / "in.xcs"
    source.write_text(project, encoding="utf-8")
    with operator_server() as base, sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_context(accept_downloads=True).new_page()
        errors, remote = [], []
        page.on("pageerror", lambda e: errors.append(e.message))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("request", lambda r: remote.append(r.url) if not r.url.startswith((base, "blob:", "data:")) else None)
        page.goto(f"{base}/inspect", wait_until="networkidle")
        assert page.locator("#edit-section").is_hidden()
        page.set_input_files("#project-file", str(source))
        page.wait_for_selector("#edit-section:not([hidden])")
        rows = page.locator("#edit-body tr")
        assert rows.count() == 3
        first_power = rows.nth(0).locator('input[data-key="power_percent"]')
        first_power.fill("fast")
        page.click("#edit-apply")
        assert "not a number" in page.inner_text("#edit-status") and page.locator("#edit-download").is_hidden()
        first_power.fill("0")
        page.click("#edit-apply")
        assert "from 1 to 100" in page.inner_text("#edit-status") and page.locator("#edit-download").is_hidden()
        first_power.fill("42")
        rows.nth(1).locator('input[data-key="speed_mm_s"]').fill("777")
        page.click("#edit-apply")
        page.wait_for_selector("#edit-download:not([hidden])")
        with page.expect_download() as d:
            page.click("#edit-download")
        out = json.loads(Path(d.value.path()).read_text(encoding="utf-8"))
        original = json.loads(project)
        records = dict(out["device"]["data"]["value"][0][1]["displays"]["value"])
        ids = [x["id"] for x in out["canvas"][0]["displays"]]

        def setting(i, key):
            record = records[i]
            return record["data"][record["processingType"]]["parameter"]["customize"][key]

        assert [(setting(i, "power"), setting(i, "speed")) for i in ids] == [(42, 300), (21, 777), (22, 300)]
        assert [x["dPath"] for x in out["canvas"][0]["displays"]] == [x["dPath"] for x in original["canvas"][0]["displays"]]
        assert errors == [] and remote == [], (errors, remote)
        browser.close()
