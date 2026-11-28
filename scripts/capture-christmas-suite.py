"""Supplement the full screenshot run with Christmas assemblies, fit outputs and errors."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from PIL import Image, ImageDraw
from tests.support.browser_harness import SiteBrowser, ROOT
from tests.support.server import running_server
from tests.e2e.test_customize import wait_ready, wait_settled
from scripts.capture_screenshots import show_realistic_preview

cases=[
    ('holiday-gift-box','assembled'),('winter-scene-kit','assembled'),('holiday-countdown','assembled'),
    ('holiday-gift-box','fit'),('winter-scene-kit','fit'),('holiday-countdown','fit'),
    ('holiday-flexi','fit'),('holiday-spinner','fit'),('holiday-countdown','tiles'),
    ('holiday-gift-box','preview-error'),
    ('christmas-tree','assembled'),('christmas-tree','fit'),
]
output=ROOT/'screenshots'
images=[]
with running_server() as base:
    for index,(generator,mode) in enumerate(cases):
        mobile=index%2==1
        with SiteBrowser(viewport=(390,844) if mobile else (1440,1000),color_scheme='dark' if mobile else 'light',reduced_motion='reduce') as site:
            page=site.page
            page.goto(f'{base}/customize/g/{generator}/')
            wait_ready(page)
            if mobile:page.get_by_role('button',name='Settings',exact=True).click()
            if mode in ['fit','tiles']:
                page.locator('#cz-model_kind').select_option(mode)
                wait_settled(page)
            if mode=='preview-error':
                page.evaluate("() => {window.Worker=class {constructor(){throw new Error('synthetic unavailable worker')}}}")
                page.get_by_role('button',name='Realistic preview',exact=True).click()
                page.locator('#cz-stage[data-presentation-state=error]').wait_for()
            else:show_realistic_preview(page)
            if mobile:page.locator('#cz-stage').scroll_into_view_if_needed()
            path=output/f'christmas-{generator}-{mode}.png'
            page.screenshot(path=str(path),full_page=True)
            image=Image.open(path).convert('RGB')
            image=image.crop((0,0,image.width,min(image.height,1000)))
            image.thumbnail((640,900))
            images.append((generator+' '+mode,image.copy()))
board=Image.new('RGB',(1320,((len(images)+1)//2)*960),'#e9edf0')
draw=ImageDraw.Draw(board)
for i,(label,image) in enumerate(images):
    x=20+(i%2)*660;y=20+(i//2)*960
    draw.text((x,y),label,fill='#111111')
    board.paste(image,(x,y+30))
board.save(output/'christmas-studio-board.png')
print(f'Captured {len(images)} supplemental Christmas views.')
