"""Laser calibration page (operator tools): runs the real operator dev server and drives the real page."""
from contextlib import contextmanager
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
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
                urllib.request.urlopen(f"http://127.0.0.1:{port}/calibration", timeout=1).read(1)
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
            page.goto(f"{base}/calibration", wait_until="networkidle")
            return page

        yield make
        browser.close()


def test_default_job_generates_svg_csv_json_with_no_errors_and_no_remote_requests(page_factory):
    page = page_factory()
    assert page.locator("#cell-count").inner_text() == "6 cells"
    page.click("#generate")
    page.wait_for_selector("#cal-result:not([hidden])")
    assert "6 cells on a 30 mm blank" in page.inner_text("#cal-summary")
    assert page.locator("#cal-table tbody tr").count() == 6
    with page.expect_download() as d:
        page.click("#dl-svg")
    svg = Path(d.value.path()).read_text(encoding="utf-8")
    assert svg.startswith("<svg") and svg.count('<path id="') >= 7  # six cells and the orientation marker
    with page.expect_download() as d:
        page.click("#dl-csv")
    rows = Path(d.value.path()).read_text(encoding="utf-8").strip().splitlines()
    assert len(rows) == 7 and rows[0].startswith("cell,laser,mode")
    with page.expect_download() as d:
        page.click("#dl-json")
    job = json.loads(Path(d.value.path()).read_text(encoding="utf-8"))
    assert job["process"] == "laser-marking" and len(job["regions"]) == 6
    assert page.errors == [] and page.remote == [], (page.errors, page.remote)


def test_blue_diode_hides_mopa_fields_and_colour_fill_hides_density(page_factory):
    page = page_factory()
    page.select_option("#laser", "blue diode")
    assert page.locator("#freqs-label").is_hidden() and page.locator("#pulses-label").is_hidden()
    # Playwright's is_disabled() ignores an <option>'s own flag, so read the DOM property.
    assert page.eval_on_selector("#mode option[value=COLOR_FILL_ENGRAVE]", "e => e.disabled") is True
    page.select_option("#laser", "MOPA")
    page.select_option("#mode", "COLOR_FILL_ENGRAVE")
    assert page.locator("#densities-label").is_hidden()
    page.click("#generate")
    page.wait_for_selector("#cal-result:not([hidden])")
    assert page.locator("#cal-table tbody tr td:nth-child(4)").first.inner_text() == "5000"
    assert page.errors == []


def test_bad_input_shows_a_readable_error_and_no_result(page_factory):
    page = page_factory()
    page.fill("#speeds", "600, fast")
    assert "not a number" in page.inner_text("#cell-count")
    page.click("#generate")
    assert page.locator("#cal-error").is_visible() and "fast" in page.inner_text("#cal-error")
    assert page.locator("#cal-result").is_hidden()
    page.fill("#speeds", "600, 800")
    page.fill("#power-from", "1"); page.fill("#power-to", "100"); page.fill("#power-step", "1")
    page.click("#generate")
    assert "most a job can hold" in page.inner_text("#cal-error") or "cells" in page.inner_text("#cal-error")


def test_geometry_that_does_not_fit_is_rejected_with_a_reason(page_factory):
    page = page_factory()
    page.fill("#cell", "20"); page.fill("#columns", "3")
    page.click("#generate")
    assert page.locator("#cal-error").is_visible()
    assert "edge" in page.inner_text("#cal-error").lower() or "exceed" in page.inner_text("#cal-error").lower()
    assert page.locator("#cal-result").is_hidden()


def test_radial_layout_and_xcs_template_validation(page_factory, tmp_path):
    page = page_factory()
    page.select_option("#laser", "MOPA"); page.select_option("#mode", "COLOR_FILL_ENGRAVE")
    page.fill("#power-from", "14"); page.fill("#power-to", "18"); page.fill("#power-step", "0.5")
    page.fill("#speeds", "600, 800, 1000"); page.uncheck("#hole-on")
    assert page.locator("#cell-count").inner_text() == "27 cells"
    page.select_option("#layout", "radial")
    assert page.locator("#radial-opts").is_visible() and page.locator("#grid-opts").is_hidden()
    page.click("#generate")
    page.wait_for_selector("#cal-result:not([hidden])")
    assert page.locator("#cal-table tbody tr").count() == 27
    page.click("details.cal-xcs summary")
    bad = tmp_path / "not-a-project.xcs"; bad.write_text("{}", encoding="utf-8")
    page.set_input_files("#xcs-template", str(bad))
    page.wait_for_function("document.getElementById('xcs-status').textContent.length > 0")
    assert "not a usable" in page.inner_text("#xcs-status").lower() and page.locator("#dl-xcs").is_hidden()
    assert page.errors == [] and page.remote == []


@pytest.mark.parametrize("scheme,width", [("light", 1280), ("dark", 1280), ("light", 390), ("dark", 390)])
def test_themes_and_the_390px_layout_have_no_horizontal_overflow(page_factory, scheme, width):
    page = page_factory(width=width, height=900, scheme=scheme)
    page.click("#generate")
    page.wait_for_selector("#cal-result:not([hidden])")
    assert not page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")
    bg = page.evaluate("getComputedStyle(document.body).backgroundColor")
    assert (bg == "rgb(255, 255, 255)") == (scheme == "light"), bg


def test_keyboard_reaches_the_form_and_focus_is_visible(page_factory):
    page = page_factory()
    page.keyboard.press("Tab")
    assert page.evaluate("document.activeElement.className") == "skip-link"
    for _ in range(4):
        page.keyboard.press("Tab")
    active = page.evaluate("(() => { const e = document.activeElement; const s = getComputedStyle(e); return {tag: e.tagName, outline: s.outlineStyle + ' ' + s.outlineWidth}; })()")
    assert active["tag"] in {"A", "SELECT", "INPUT", "BUTTON"} and "none" not in active["outline"].split()[0:1]
