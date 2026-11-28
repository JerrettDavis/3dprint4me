import assert from 'node:assert/strict';
import test from 'node:test';
import {loadEngine} from '../../customizer/framework/engine.js';
import {validateParams} from '../../public/assets/js/customize/schema.js';
import definition from '../../public/assets/js/customize/generators/holiday-gift-box.js';
import build from '../../customizer/generators/holiday-gift-box/build.js';

// Check actual physical geometry, including all of its adjacent color regions.
// A layer may expand by its height at 45 degrees. Small mesh-rounding allowance
// is well below one nozzle line; this does not certify a particular printer.
function assertSelfSupporting(wasm,solid,label) {
  const height=solid.boundingBox().max[2],step=.2;
  for(let i=1;i*step<height-1e-5;i++) {
    const z=i*step,upper=solid.slice(z),lower=solid.slice(z-step);
    const supported=lower.offset(step+.01,'Round',2,64),unsupported=upper.subtract(supported);
    try{assert.ok(unsupported.area()<.015,`${label}: ${unsupported.area().toFixed(3)} mm² exceeds the 45-degree support envelope at Z=${z.toFixed(1)}`);}
    finally{[upper,lower,supported,unsupported].forEach(s=>s.delete());}
  }
}

test('gift bow has broad bed contacts and self-supporting sculpted undersides at width limits',async()=>{
  const wasm=await loadEngine();
  for(const inner_width_mm of [40,65,95]) {
    const checked=validateParams(definition,{inner_width_mm});assert.ok(checked.ok,checked.errors.join('; '));
    const result=await build(checked.value,{wasm});
    try {
      const bow=result.solids.find(s=>s.name==='Gift bow').solid,bed=bow.slice(0),b=bow.boundingBox(),bb=bed.bounds();
      const contacts=bed.decompose();
      try{
        assert.ok(bb.max[0]-bb.min[0]>=(b.max[0]-b.min[0])*.9,'both folded lobes need broad contacts on the print bed');
        assert.equal(contacts.length,1,'the bow starts as one substantial connected bed footprint');
      }
      finally{bed.delete();contacts.forEach(s=>s.delete());}
      assertSelfSupporting(wasm,bow,`bow/${inner_width_mm}`);
    }finally{result.solids.forEach(s=>s.solid.delete());}
  }
});

test('the gift-box rim grows on a self-supporting shoulder without filling the cavity',async()=>{
  const wasm=await loadEngine();
  for(const shape of ['present','evergreen','stocking'])for(const maximum of [false,true]) {
    const overrides=maximum?{inner_width_mm:shape==='present'?100:shape==='evergreen'?80:70,inner_length_mm:130,inner_height_mm:50,wall_mm:1.6}:{inner_width_mm:40,inner_length_mm:60,inner_height_mm:15,wall_mm:3.2};
    const checked=validateParams(definition,{shape,...overrides});assert.ok(checked.ok,checked.errors.join('; '));
    const p=checked.value,result=await build(p,{wasm});
    const body=wasm.Manifold.union(result.solids.filter(s=>s.name.startsWith('Box')).map(s=>s.solid));
    try {
      assertSelfSupporting(wasm,body,`${shape} rim`);
      assert.equal(body.boundingBox().max[2],p.inner_height_mm+2,'the shoulder must not alter the mating height');
      const regions=result.solids.filter(s=>s.name.startsWith('Box'));
      for(let i=0;i<regions.length;i++)for(let j=i+1;j<regions.length;j++){
        const interference=regions[i].solid.intersect(regions[j].solid);
        try{assert.ok(Math.abs(interference.volume())<1e-5,'box material regions must remain disjoint');}finally{interference.delete();}
      }
      const raw=wasm.Manifold.cube([p.inner_width_mm-.02,p.inner_length_mm-.02,p.inner_height_mm-.02],true),envelope=raw.translate([0,0,2+p.inner_height_mm/2]),overlap=body.intersect(envelope);
      try{assert.ok(Math.abs(overlap.volume())<1e-5,'the supporting shoulder must remain outside the promised storage volume');}
      finally{[raw,envelope,overlap].forEach(s=>s.delete());}
    }finally{body.delete();result.solids.forEach(s=>s.solid.delete());}
  }
});
