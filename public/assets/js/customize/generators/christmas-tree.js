import {treeDimensions,treePartsLayout} from '../christmas-tree.js?v=70a0332a51ee8bdf';
import {PRODUCT_MEDIA} from '../product-media.js?v=70a0332a51ee8bdf';
const option=(value,label)=>({value,label});
const number=(label,value,min,max,step,extra={})=>({type:'number',label,default:value,min,max,step,unit:'mm',section:'size',group:'size',randomize:false,...extra});
const led=p=>p.lighting==='led';
export default {
  id:'christmas-tree',version:3,title:'Christmas tree',category:'seasonal',origin:'house',initialView:'3d',presentation:'assembled',
  blurb:'Create scalloped, flowing spiral or sculpted ribbed trees with an optional star and a sized LED-light recess.',
  rights:{publishable:true,note:'Original house parametric scalloped boughs, flowing flutes, star and light-envelope geometry; no external meshes or artwork.'},
  sections:{design:'Tree style',size:'Size & shape',light:'LED recess',fit:'Assembly & fit',colors:'Colors'},
  preserveDesignFields:['joint_clearance_mm'],
  focus:[{part:'Tree',section:'size'},{part:'Tier',section:'size'},{part:'Base',section:'light'},{part:'Star',section:'design'}],
  schema:{
    style:{type:'enum',label:'Tree style',default:'layered',options:[option('layered','Layered evergreen'),option('spiral','Flowing spiral'),option('ribbed','Sculpted ribs')],section:'design',group:'design'},
    height_mm:number('Total height',120,70,180,10),
    diameter_mm:number('Maximum spread',70,45,100,5,{help:'Outside circular envelope. Folded styles can have smaller measured widths in the X and Y directions.'}),
    tiers:{type:'int',label:'Layered tiers',default:5,min:3,max:8,step:1,section:'size',group:'size',randomize:false,visibleWhen:{style:'layered'}},
    twist_degrees:{...number('Twist',60,30,180,15),unit:'°',visibleWhen:p=>p.style!=='layered'},
    topper:{type:'enum',label:'Topper',default:'star',options:[option('star','Separate slot-in star'),option('none','No topper')],section:'design',group:'design'},
    model_kind:{type:'enum',label:'Model to print',default:'tree',options:[option('tree','Complete tree'),option('fit','Connection fit sample')],section:'fit',group:'fit',randomize:false,help:'The sample checks the tier peg and star tab at the selected clearance.'},
    joint_clearance_mm:{...number('Connection gap per side',.25,.15,.5,.05,{section:'fit',group:'fit',advanced:true,help:'One-sided gap around tier pegs and star tabs. Print the sample before the tree; fit is unverified.'})},
    lighting:{type:'enum',label:'Lighting',default:'none',options:[option('none','No light recess'),option('led','LED light recess')],section:'light',group:'light',randomize:false,help:'LED recesses are available for continuous spiral or ribbed trees. Layered tiers use the center for assembly pegs. Use a separately supplied cool LED, never a flame.'},
    light_diameter_mm:number('LED light diameter',38,30,45,1,{section:'light',group:'light',visibleWhen:led}),
    light_height_mm:number('LED light height',20,12,35,1,{section:'light',group:'light',visibleWhen:led}),
    body_color:{type:'color',label:'Tree color',default:'#245744',section:'colors',group:'colors'},
    base_color:{type:'color',label:'Base color',default:'#734b36',section:'colors',group:'colors'},
    topper_color:{type:'color',label:'Star color',default:'#e5b85c',section:'colors',group:'colors',visibleWhen:{topper:'star'}}
  },
  rules(p){
    const fieldErrors={},d=treeDimensions(p);
    if(p.model_kind!=='fit'&&p.style==='layered') {
      if(led(p)){fieldErrors.lighting='The layered tree uses its center for assembly pegs. Choose the spiral or ribbed style for an LED recess.';fieldErrors.style=fieldErrors.lighting;}
      if(d.tierHeight<7.35){fieldErrors.tiers='These tiers are too short for strong connections. Increase the height or use fewer tiers.';fieldErrors.height_mm=fieldErrors.tiers;}
    }
    if(p.model_kind!=='fit'&&p.style!=='layered'&&p.twist_degrees>d.maxTwist+1e-8){fieldErrors.twist_degrees=`This twist makes the folds too steep to print without supports. Use at most ${Math.floor(d.maxTwist)}°, increase height or reduce spread.`;}
    if(p.model_kind!=='fit'&&led(p)) {
      if(d.lightOuterRadius>d.radius-0.5)fieldErrors.light_diameter_mm='The light recess needs at least 2 mm of surrounding material. Increase the tree spread or choose a smaller light.';
      if(d.lightRoof>d.bodyHeight-6)fieldErrors.light_height_mm='The light envelope and sloping roof are too tall. Increase the tree height or choose a shorter light.';
    }
    if(treePartsLayout(p).bounds.some(v=>v>216)){fieldErrors.diameter_mm='The complete tree and separate pieces exceed the 220 mm layout target. Reduce the spread or tier count.';}
    return {errors:Object.values(fieldErrors),fieldErrors};
  },
  presets:{layered:{},spiral:{style:'spiral'},ribbed:{style:'ribbed'},'led-tree':{style:'ribbed',lighting:'led'},'fit-sample':{model_kind:'fit'}},defaultDesign:'layered',
  designs:[
    {id:'layered',label:'Layered evergreen',blurb:'Stack separately printed scalloped boughs and a slot-in star.',params:{}},
    {id:'spiral',label:'Flowing spiral',blurb:'Broad twisted ribbons flow around a connected center.',params:{style:'spiral'}},
    {id:'ribbed',label:'Sculpted ribs',blurb:'A closed taper with winding surface ribs.',params:{style:'ribbed'}},
    {id:'led-tree',label:'LED light tree',blurb:'A continuous ribbed tree with a bottom-access LED recess.',params:{style:'ribbed',lighting:'led'}}
  ].map(design=>({...design,image:PRODUCT_MEDIA[design.id==='layered'?'christmas-tree':`christmas-tree-${design.id}`]}))
};
