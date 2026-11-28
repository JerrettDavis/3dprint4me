import assert from 'node:assert/strict';
import test from 'node:test';
import {normalizeCustomization} from '../../lib/customization/domain.js';
import {getGenerator} from '../../public/assets/js/customize/registry.js';
import {validateParams} from '../../public/assets/js/customize/schema.js';

for(const generatorId of ['holiday-gift-box','winter-scene-kit','christmas-tree','holiday-countdown','holiday-flexi','holiday-spinner']) {
  test(`${generatorId} provenance accepts every preset and rejects tampered version and fields`,()=>{
    const g=getGenerator(generatorId);
    for(const preset of Object.values(g.presets)) {
      const checked=validateParams(g,preset);
      assert.ok(checked.ok,checked.errors.join('; '));
      const input={generatorId,generatorVersion:g.version,params:checked.value};
      assert.deepEqual(normalizeCustomization(input).params,checked.value);
      assert.throws(()=>normalizeCustomization({...input,generatorVersion:g.version+1}),e=>e.status===400);
      assert.throws(()=>normalizeCustomization({...input,params:{...input.params,unexpected:'untrusted'}}),e=>e.status===400);
    }
  });
}
