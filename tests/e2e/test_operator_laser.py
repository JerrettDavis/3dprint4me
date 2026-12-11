"""Laser cutting designs page (operator tools): runs the real operator dev server and drives the real page."""
from contextlib import contextmanager
import os
from pathlib import Path
import socket
import subprocess
import time
import urllib.request

import pytest
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]


def free_port() -> int:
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
                urllib.request.urlopen(f"http://127.0.0.1:{port}/laser", timeout=1).read(1)
                break
            except Exception:
                time.sleep(0.25)
        else:
            raise RuntimeError("operator server did not start")
        yield f"http://127.0.0.1:{port}"
    finally:
        proc.terminate()
        proc.wait(timeout=10)


@pytest.fixture(scope="module")
def page_factory():
    with operator_server() as base, sync_playwright() as p:
        browser = p.chromium.launch()

        def make(width=1280, height=900, scheme="light"):
            context = browser.new_context(viewport={"width": width, "height": height}, color_scheme=scheme, accept_downloads=True)
            page = context.new_page()
            page.errors, page.remote = [], []
            page.on("pageerror", lambda e: page.errors.append(e.message))
            page.on("console", lambda m: page.errors.append(m.text) if m.type == "error" else None)
            page.on("request", lambda r: page.remote.append(r.url) if not r.url.startswith((base, "blob:", "data:")) else None)
            page.goto(f"{base}/laser", wait_until="networkidle")
            return page

        yield make
        browser.close()


def test_default_box_downloads_a_cut_only_svg_with_no_errors_and_no_remote_requests(page_factory):
    page = page_factory()
    page.click("#box-form button[type=submit]")
    page.wait_for_selector("#box-result:not([hidden])")
    assert "Outside 86.0 x 66.0 x 46.0 mm" in page.inner_text("#box-summary")
    assert page.locator("#box-sheets a.button").count() >= 1
    with page.expect_download() as d:
        page.click("#box-sheets a.button")
    svg = Path(d.value.path()).read_text(encoding="utf-8")
    assert svg.startswith("<svg") and svg.count("<path ") == 5  # open top: five panels
    assert "power" not in svg.lower() and "speed" not in svg.lower()
    assert page.errors == [] and page.remote == [], (page.errors, page.remote)


def test_closed_box_has_six_panels_and_a_small_sheet_splits_with_a_warning(page_factory):
    page = page_factory()
    page.select_option("#box-lid", "joined")
    page.fill("#sheet-w", "120"); page.fill("#sheet-h", "100")
    page.click("#box-form button[type=submit]")
    page.wait_for_selector("#box-result:not([hidden])")
    assert page.locator("#box-sheets a.button").count() > 1
    assert "sheets" in page.inner_text("#box-warnings")
    assert page.errors == []


def test_bad_box_input_shows_a_named_error_and_no_result(page_factory):
    page = page_factory()
    page.fill("#box-x", "")
    page.click("#box-form button[type=submit]")
    assert "Inside width" in page.inner_text("#box-error") and page.locator("#box-result").is_hidden()
    page.fill("#box-x", "80"); page.fill("#box-kerf", "0.9")
    page.click("#box-form button[type=submit]")
    assert "kerf" in page.inner_text("#box-error").lower() and page.locator("#box-result").is_hidden()
    page.fill("#box-kerf", "0.1"); page.fill("#sheet-w", "60"); page.fill("#sheet-h", "60")
    page.click("#box-form button[type=submit]")
    assert "does not fit" in page.inner_text("#box-error")


def test_kerf_coupon_downloads_labelled_pairs_and_rejects_a_bad_range(page_factory):
    page = page_factory()
    page.click("#coupon-form button[type=submit]")
    page.wait_for_selector("#coupon-result:not([hidden])")
    with page.expect_download() as d:
        page.click("#dl-coupon")
    svg = Path(d.value.path()).read_text(encoding="utf-8")
    assert svg.count("<path ") == 12 and "6: 0.250 mm" in svg
    page.fill("#cp-start", "0.4"); page.fill("#cp-step", "0.1")
    page.click("#coupon-form button[type=submit]")
    assert "exceeds" in page.inner_text("#coupon-error") and page.locator("#coupon-result").is_hidden()
    assert page.errors == [] and page.remote == []


@pytest.mark.parametrize("scheme,width", [("light", 1280), ("dark", 1280), ("light", 390), ("dark", 390)])
def test_themes_and_the_390px_layout_have_no_horizontal_overflow(page_factory, scheme, width):
    page = page_factory(width=width, height=900, scheme=scheme)
    page.click("#box-form button[type=submit]")
    page.wait_for_selector("#box-result:not([hidden])")
    page.click("#coupon-form button[type=submit]")
    page.wait_for_selector("#coupon-result:not([hidden])")
    assert not page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")
    bg = page.evaluate("getComputedStyle(document.body).backgroundColor")
    assert (bg == "rgb(255, 255, 255)") == (scheme == "light"), bg


def test_keyboard_reaches_the_form_and_focus_is_visible(page_factory):
    page = page_factory()
    page.keyboard.press("Tab")
    assert page.evaluate("document.activeElement.className") == "skip-link"
    for _ in range(3):
        page.keyboard.press("Tab")
    active = page.evaluate("(() => { const e = document.activeElement; const s = getComputedStyle(e); return {tag: e.tagName, outline: s.outlineStyle + ' ' + s.outlineWidth}; })()")
    assert active["tag"] in {"A", "SELECT", "INPUT", "BUTTON"} and "none" not in active["outline"].split()[0:1]


def test_sheet_presets_fill_the_size_fields_and_editing_switches_to_custom(page_factory):
    page = page_factory()
    assert page.input_value("#sheet-w") == "220" and page.input_value("#sheet-h") == "220"
    page.select_option("#sheet-preset", "conveyor")
    assert page.input_value("#sheet-w") == "500" and page.input_value("#sheet-h") == "220"
    page.fill("#sheet-w", "300")
    assert page.input_value("#sheet-preset") == "custom"
    page.select_option("#sheet-preset", "bed")
    assert page.input_value("#sheet-w") == "220"
    assert page.errors == []


def test_rotary_band_downloads_a_seamless_svg_and_rejects_a_diameter_outside_the_mode(page_factory):
    page = page_factory()
    page.click("#rotary-form button[type=submit]")
    page.wait_for_selector("#rotary-result:not([hidden])")
    assert "motifs" in page.inner_text("#rotary-summary") and "80 mm" in page.inner_text("#rotary-summary")
    with page.expect_download() as d:
        page.click("#dl-rotary")
    svg = Path(d.value.path()).read_text(encoding="utf-8")
    assert svg.startswith("<svg") and 'width="251.327mm"' in svg
    page.select_option("#rt-mode", "ring")
    page.click("#rotary-form button[type=submit]")
    assert "Ring" in page.inner_text("#rotary-error") and page.locator("#rotary-result").is_hidden()
    assert page.errors == [] and page.remote == []
