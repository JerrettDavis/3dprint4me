import {treeDimensions} from '../christmas-tree.js?v=2d26a7ed8b2a0e84';
import {PRODUCT_MEDIA} from '../product-media.js?v=2d26a7ed8b2a0e84';
const option=(value,label)=>({value,label});
const number=(label,value,min,max,step,extra={})=>({type:'number',label,default:value,min,max,step,unit:'mm',section:'size',group:'size',randomize:false,...extra});
const led=p=>p.lighting==='led';
export default {
  id:'christmas-tree',version:1,title:'Christmas tree',category:'seasonal',origin:'house',initialView:'3d',
  blurb:'Create layered, open spiral or sculpted ribbed trees with an optional star and a sized LED-light recess.',
  rights:{publishable:true,note:'Original house parametric cones, swept ribs, star and light-envelope geometry; no external meshes or artwork.'},
  sections:{design:'Tree style',size:'Size & shape',light:'LED recess',colors:'Colors'},
  focus:[{part:'Tree',section:'size'},{part:'Base',section:'light'},{part:'Star',section:'design'}],
  schema:{
    style:{type:'enum',label:'Tree style',default:'layered',options:[option('layered','Layered evergreen'),option('spiral','Open spiral'),option('ribbed','Sculpted ribs')],section:'design',group:'design'},
    height_mm:number('Total height',120,70,180,10),
    diameter_mm:number('Maximum spread',70,45,100,5),
    tiers:{type:'int',label:'Layered tiers',default:5,min:3,max:8,step:1,section:'size',group:'size',randomize:false,visibleWhen:{style:'layered'}},
    twist_degrees:{...number('Twist',90,30,180,15),unit:'°',visibleWhen:p=>p.style!=='layered'},
    topper:{type:'enum',label:'Topper',default:'star',options:[option('star','Joined star'),option('none','No topper')],section:'design',group:'design'},
    lighting:{type:'enum',label:'Lighting',default:'none',options:[option('none','No light recess'),option('led','LED light recess')],section:'light',group:'light',randomize:false,help:'For a separately supplied cool LED light only, never a flame. Check the selected light envelope and slicer preview.'},
    light_diameter_mm:number('LED light diameter',38,30,45,1,{section:'light',group:'light',visibleWhen:led}),
    light_height_mm:number('LED light height',20,12,35,1,{section:'light',group:'light',visibleWhen:led}),
    body_color:{type:'color',label:'Tree color',default:'#245744',section:'colors',group:'colors'},
    base_color:{type:'color',label:'Base color',default:'#734b36',section:'colors',group:'colors'},
    topper_color:{type:'color',label:'Star color',default:'#e5b85c',section:'colors',group:'colors',visibleWhen:{topper:'star'}}
  },
  rules(p){
    const fieldErrors={},d=treeDimensions(p);
    if(led(p)) {
      if(d.lightOuterRadius>d.radius-0.5)fieldErrors.light_diameter_mm='The light recess needs at least 2 mm of surrounding material. Increase the tree spread or choose a smaller light.';
      if(d.lightRoof>d.bodyHeight-6)fieldErrors.light_height_mm='The light envelope and sloping roof are too tall. Increase the tree height or choose a shorter light.';
    }
    return {errors:Object.values(fieldErrors),fieldErrors};
  },
  presets:{layered:{},spiral:{style:'spiral'},ribbed:{style:'ribbed'},'led-tree':{lighting:'led'}},defaultDesign:'layered',
  designs:[
    {id:'layered',label:'Layered evergreen',blurb:'Overlapping tapered tiers with a joined star.',params:{}},
    {id:'spiral',label:'Open spiral',blurb:'Six twisted ribs surrounding a narrow connected center.',params:{style:'spiral'}},
    {id:'ribbed',label:'Sculpted ribs',blurb:'A closed taper with winding surface ribs.',params:{style:'ribbed'}},
    {id:'led-tree',label:'LED light tree',blurb:'A bottom-access light envelope beneath a sloping internal roof.',params:{lighting:'led'}}
  ].map(design=>({...design,image:PRODUCT_MEDIA[design.id==='layered'?'christmas-tree':`christmas-tree-${design.id}`]}))
};
