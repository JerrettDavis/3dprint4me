import pytest
from playwright.sync_api import expect
from tests.e2e.test_customize import wait_ready, wait_settled, page, base_url, browser

@pytest.mark.parametrize('generator_id', ['holiday-gift-box','winter-scene-kit','christmas-tree','holiday-countdown','holiday-flexi','holiday-spinner'])
def test_christmas_draft_recovers_selected_color(page, base_url, generator_id):
    page.goto(f'{base_url}/customize/g/{generator_id}/')
    wait_ready(page)
    color=page.locator('#cz-form input[type=color]').first
    field=color.get_attribute('id')
    color.evaluate("el => {el.value='#123456'; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true}));}")
    wait_settled(page)
    page.reload()
    wait_ready(page)
    expect(page.locator('#'+field)).to_have_value('#123456')

@pytest.mark.parametrize('generator_id,kind', [('holiday-gift-box','fit'),('holiday-countdown','tiles'),('holiday-countdown','fit')])
def test_flat_outputs_are_never_captioned_as_assembled(page,base_url,generator_id,kind):
    page.goto(f'{base_url}/customize/g/{generator_id}/')
    wait_ready(page)
    page.locator('#cz-model_kind').select_option(kind)
    wait_settled(page)
    page.get_by_role('button',name='Realistic preview',exact=True).click()
    expect(page.locator('#cz-stage')).to_have_attribute('data-presentation-state','ready',timeout=30000)
    expect(page.locator('#cz-presentation-note')).to_contain_text('Illustrative studio view')
    expect(page.get_by_role('button',name='Continue to request',exact=True)).to_be_enabled()

@pytest.mark.parametrize('generator_id', ['holiday-gift-box','winter-scene-kit','holiday-countdown'])
def test_late_assembly_reply_cannot_replace_selected_print_view(page,base_url,generator_id):
    page.goto(f'{base_url}/customize/g/{generator_id}/')
    wait_ready(page)
    page.evaluate('''() => {
      const RealWorker=window.Worker;
      window.heldAssemblyReplies=[];
      window.Worker=class extends RealWorker {
        addEventListener(type,listener,...rest) {
          if(type!=='message')return super.addEventListener(type,listener,...rest);
          return super.addEventListener(type,event=>window.heldAssemblyReplies.push(()=>listener(event)),...rest);
        }
      };
    }''')
    page.get_by_role('button',name='Realistic preview',exact=True).click()
    expect(page.locator('#cz-stage')).to_have_attribute('data-presentation-state','loading')
    expect(page.get_by_role('button',name='Continue to request',exact=True)).to_be_enabled()
    page.get_by_role('button',name='Model',exact=True).click()
    page.wait_for_function('() => window.heldAssemblyReplies.length>0')
    page.evaluate('window.heldAssemblyReplies.splice(0).forEach(deliver=>deliver())')
    expect(page.locator('#cz-stage')).to_have_attribute('data-presentation','model')
    expect(page.locator('#cz-stage')).to_have_attribute('data-presentation-state','ready')
    expect(page.locator('#cz-stage canvas')).to_be_visible()
    expect(page.locator('#cz-presentation-note')).to_contain_text('Model view')

def test_spinner_coupon_export_preserves_the_full_socket_wall(page,base_url):
    import zipfile
    import defusedxml.ElementTree as ET
    page.goto(f'{base_url}/customize/g/holiday-spinner/')
    wait_ready(page)
    page.locator('#cz-model_kind').select_option('fit')
    wait_settled(page)
    page.get_by_role('button',name='Download my model',exact=True).click()
    with page.expect_download() as info:
        page.get_by_role('button',name='No, just give me my file',exact=True).click()
    ns={'m':'http://schemas.microsoft.com/3dmanufacturing/core/2015/02'}
    with zipfile.ZipFile(info.value.path()) as archive:
        model=ET.fromstring(archive.read('3D/3dmodel.model'))
    shell=model.find('m:resources/m:object/m:mesh/m:vertices',ns)
    x=[float(v.get('x')) for v in shell]
    assert abs(max(x)-min(x)-34.8)<0.001
