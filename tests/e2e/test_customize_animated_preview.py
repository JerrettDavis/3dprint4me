"""A completed model swap must paint its final scene without another UI event."""
from io import BytesIO

from PIL import Image, ImageChops, ImageStat

from tests.support.browser_harness import SiteBrowser
from tests.support.server import running_server
from tests.e2e.test_customize import wait_ready


def test_animated_assembly_finishes_with_a_clean_frame():
    with running_server() as base, SiteBrowser(
        viewport=(1440, 1000), color_scheme='light', reduced_motion='no-preference'
    ) as site:
        page = site.page
        page.goto(f'{base}/customize/g/winter-scene-kit/')
        wait_ready(page)
        page.get_by_role('button', name='Realistic preview', exact=True).click()
        page.locator('#cz-stage[data-presentation-state="ready"]').wait_for()
        page.wait_for_timeout(700)
        canvas = page.locator('#cz-stage canvas')
        finished = Image.open(BytesIO(canvas.screenshot())).convert('RGB')
        # Force a repaint without changing the final viewport or design.
        page.set_viewport_size({'width': 1438, 'height': 1000})
        page.wait_for_timeout(100)
        page.set_viewport_size({'width': 1440, 'height': 1000})
        page.wait_for_timeout(100)
        repainted = Image.open(BytesIO(canvas.screenshot())).convert('RGB')
        difference = sum(ImageStat.Stat(ImageChops.difference(finished, repainted)).mean) / (3 * 255)
        assert difference < .002, f'Finished preview changed after repaint: {difference:.5f}'
