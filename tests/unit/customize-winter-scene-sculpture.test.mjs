import assert from 'node:assert/strict';
import test from 'node:test';
import {validateParams} from '../../public/assets/js/customize/schema.js';
import definition from '../../public/assets/js/customize/generators/winter-scene-kit.js';
import {sceneKitLayout} from '../../public/assets/js/customize/winter-scene-kit.js';
import build,{oculusMullions} from '../../customizer/generators/winter-scene-kit/build.js';
import {loadEngine} from '../../customizer/framework/engine.js';

test('every cottage has four closed architectural walls and both snowy eaves',()=>{
  for(const scene of ['gingerbread-house','winter-village']) {
    const {value}=validateParams(definition,{scene}),layout=sceneKitLayout(value),count=scene==='winter-village'?3:1;
    assert.equal(layout.parts.filter(part=>/gable|side wall/.test(part.name)).length,count*4);
    assert.equal(layout.parts.filter(part=>/roof/.test(part.name)).length,count*2);
    assert.equal(layout.parts.filter(part=>part.architecture?.chimney).length,count);
  }
});

test('architectural frames, roof snow and animal anatomy are dimensional export geometry',async()=>{
  const wasm=await loadEngine();
  for(const scene of ['gingerbread-house','reindeer-sleigh']) {
    const {value}=validateParams(definition,{scene}),result=await build(value,{wasm});
    try {
      const part=pattern=>result.solids.filter(s=>pattern.test(s.name)).map(s=>s.solid);
      const depth=solids=>Math.max(...solids.map(s=>s.boundingBox().max[2]))-Math.min(...solids.map(s=>s.boundingBox().min[2]));
      if(scene==='gingerbread-house') {
        assert.ok(depth(part(/front gable/))>=value.thickness_mm+1.5,'window and door frames must stand proud of recessed glazing');
        assert.ok(depth(part(/left roof/))>=value.thickness_mm+2,'snow cap must have a developed rounded profile');
        assert.ok(depth(part(/side wall/))>=value.thickness_mm+1.5,'side walls need the same finished architecture');
      } else {
        assert.ok(depth(part(/^Reindeer$/))>=value.thickness_mm+value.width_mm*0.04,'deer torso and head need full sculptural volume');
        assert.ok(result.solids.some(s=>/Sleigh.*side/.test(s.name)),'a flat seat cannot stand in for raised sleigh sides');
      }
    } finally {result.solids.forEach(s=>s.solid.delete());}
  }
});

test('complete scene inventory remains printable at validated parameter endpoints',()=>{
  for(const scene of ['gingerbread-house','winter-village','reindeer-sleigh'])for(const width_mm of [100,180])for(const thickness_mm of [2,3.2]) {
    const checked=validateParams(definition,{scene,width_mm,thickness_mm});
    assert.ok(checked.ok,`${scene}/${width_mm}/${thickness_mm}: ${checked.errors.join('; ')}`);
    const layout=sceneKitLayout(checked.value);
    assert.ok(layout.bounds.every(v=>v<=216));
    for(const part of layout.parts)assert.equal(part.print[2],0);
  }
});

test('the fit coupon uses the exact key cross-section of every scene attachment',()=>{
  const sample=sceneKitLayout(validateParams(definition,{model_kind:'fit'}).value).mates[0];
  for(const scene of ['gingerbread-house','winter-village','reindeer-sleigh']) {
    const layout=sceneKitLayout(validateParams(definition,{scene}).value);
    for(const mate of layout.mates){assert.deepEqual(mate.tab,sample.tab);assert.deepEqual(mate.slot,sample.slot);}
  }
});

test('sleigh sides contain continuous filled basket walls above the floor and wrapped cargo',async()=>{
  const wasm=await loadEngine(),{value}=validateParams(definition,{}),result=await build(value,{wasm,presentation:true});
  try {
    const W=value.width_mm,t=value.thickness_mm;
    // A strip well away from both runner posts. The former clockwise basket
    // polygon disappeared completely here despite a valid connected runner.
    for(const name of ['Sleigh near side','Sleigh far side']) {
      const side=result.solids.find(s=>s.name===name).solid;
      const raw=wasm.Manifold.cube([W*.12,t+7,W*.025],true),region=raw.translate([W*.24,(name.includes('near')?-1:1)*W*.062,t+W*.145]);
      const filled=side.intersect(region);
      try{assert.ok(filled.volume()>W*.12*t*W*.025*.9,`${name} is missing its continuous basket wall`);}finally{[raw,region,filled].forEach(s=>s.delete());}
    }
    assert.equal(result.solids.filter(s=>/^Wrapped present/.test(s.name)).length,2);
  }finally{result.solids.forEach(s=>s.solid.delete());}
});

test('oculus mullions have substantial bearing inside their frame rather than corner contact',async()=>{
  const {CrossSection}=await loadEngine();
  for(const radius of [2,3.8]) {
    const circle=r=>CrossSection.ofPolygons([Array.from({length:64},(_,i)=>[r*Math.cos(i*Math.PI/32),r*Math.sin(i*Math.PI/32)])]);
    const outer=circle(radius+1),inner=circle(radius),ring=outer.subtract(inner),bars=oculusMullions(CrossSection,0,radius);
    try {
      for(const bar of bars) {
        const bearing=bar.intersect(ring);
        try{assert.ok(bearing.area()>=2*.9*.55,'each bar needs at least 0.55 mm of full-width bearing at both ends');}finally{bearing.delete();}
      }
    }finally{[outer,inner,ring,...bars].forEach(s=>s.delete());}
  }
});

test('every assembled scene piece is a rigid placement of its actual printed geometry',async()=>{
  const wasm=await loadEngine();
  for(const scene of ['reindeer-sleigh','gingerbread-house','winter-village']) {
    const {value}=validateParams(definition,{scene}),layout=sceneKitLayout(value),print=await build(value,{wasm}),assembled=await build(value,{wasm,presentation:true});
    try {
      for(const part of layout.parts) {
        const printed=print.solids.find(s=>s.name===part.name).solid,display=assembled.solids.find(s=>s.name===part.name).solid;
        const centered=printed.translate(part.print.map(v=>-v)),local=centered.rotate(part.printRotation.map(v=>-v));
        const rotated=local.rotate(part.rotation),placed=rotated.translate(part.translation);
        const missing=display.subtract(placed),extra=placed.subtract(display);
        try{assert.ok(Math.abs(missing.volume())+Math.abs(extra.volume())<1e-4,`${scene}/${part.name}: assembly must not mirror or reshape the printed piece`);}finally{[centered,local,rotated,placed,missing,extra].forEach(s=>s.delete());}
      }
    }finally{[...print.solids,...assembled.solids].forEach(s=>s.solid.delete());}
  }
});

test('a sign band too narrow for readable lettering reports the sign field instead of truncating text',async()=>{
  const wasm=await loadEngine(),{value}=validateParams(definition,{scene:'gingerbread-house',width_mm:100,thickness_mm:3.2,slot_clearance_mm:.4,name:'Noel'});
  await assert.rejects(build(value,{wasm}),error=>/sign is too small/.test(error.message)&&definition.errorField(error.message)==='name');
});

test('endpoint exports keep complete backed pieces and clear assembled neighbors',async()=>{
  const wasm=await loadEngine();
  for(const scene of ['gingerbread-house','winter-village','reindeer-sleigh'])for(const width_mm of [100,180])for(const material of [{thickness_mm:2,slot_clearance_mm:.1},{thickness_mm:3.2,slot_clearance_mm:.4}]) {
    const endpoint={width_mm,...material};
    const checked=validateParams(definition,{scene,...endpoint});assert.ok(checked.ok,checked.errors.join('; '));
    const layout=sceneKitLayout(checked.value),print=await build(checked.value,{wasm}),display=await build(checked.value,{wasm,presentation:true});
    try {
      assert.equal(print.solids.length,layout.parts.length+(scene==='reindeer-sleigh'?1:scene==='gingerbread-house'?8:0));
      if(scene==='reindeer-sleigh'){
        const deer=wasm.Manifold.union(print.solids.filter(part=>part.name==='Reindeer'||part.name==='Reindeer nose').map(part=>part.solid));
        const components=deer.decompose();
        try{assert.equal(components.filter(c=>c.volume()>1e-8).length,1);assert.ok(Math.abs(deer.boundingBox().min[2])<1e-6);}
        finally{components.forEach(c=>c.delete());deer.delete();}
      }
      if(scene==='gingerbread-house')for(const panel of layout.parts.filter(part=>part.architecture)){
        const colors=print.solids.filter(part=>part.name===panel.name||part.name.startsWith(panel.name+' '));
        const joined=wasm.Manifold.union(colors.map(part=>part.solid)),components=joined.decompose();
        try{assert.equal(joined.status(),'NoError');assert.ok(Math.abs(joined.boundingBox().min[2])<1e-6);assert.equal(components.filter(c=>Math.abs(c.volume())>1e-8).length,1,panel.name+' must remain one physical backed panel');}
        finally{components.forEach(c=>c.delete());joined.delete();}
      }
      for(let i=0;i<print.solids.length;i++) {
        const solid=print.solids[i].solid,b=solid.boundingBox(),name=`${scene}/${endpoint.width_mm}/${print.solids[i].name}`;
        assert.equal(solid.status(),'NoError',name);assert.ok(solid.volume()>1,name);
        if(print.solids[i].name!=='Reindeer nose')assert.ok(Math.abs(b.min[2])<1e-6,name);assert.ok(b.min[0]>=-1e-6&&b.min[1]>=-1e-6&&b.max[0]<=216&&b.max[1]<=216,name);
        const components=solid.decompose();try{
          if(scene!=='gingerbread-house')assert.equal(components.length,1,name);
          if(scene!=='gingerbread-house'&&print.solids[i].name!=='Reindeer nose')for(const component of components)assert.ok(Math.abs(component.boundingBox().min[2])<1e-6,`${name} material region needs a bed-backed root`);
        }finally{components.forEach(c=>c.delete());}
        assert.ok(Math.abs(solid.volume()-display.solids[i].solid.volume())<1e-4,name);
        for(let j=i+1;j<display.solids.length;j++) {
          const overlap=display.solids[i].solid.intersect(display.solids[j].solid);
          try{assert.ok(Math.abs(overlap.volume())<1e-4,`${name} overlaps ${display.solids[j].name}`);}finally{overlap.delete();}
        }
      }
    } finally {[...print.solids,...display.solids].forEach(s=>s.solid.delete());}
  }
});

test('the candy color is exposed for gingerbread and hidden for unrelated scenes and fit coupons',()=>{
  const field=definition.schema.accent_color;
  assert.equal(field.label,'Sleigh and candy');
  for(const scene of ['gingerbread-house','reindeer-sleigh'])assert.equal(field.visibleWhen({scene,model_kind:'kit'}),true);
  assert.equal(field.visibleWhen({scene:'winter-village',model_kind:'kit'}),false);
  assert.equal(field.visibleWhen({scene:'gingerbread-house',model_kind:'fit'}),false);
});
