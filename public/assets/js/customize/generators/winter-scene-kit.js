import {sceneKitLayout} from '../winter-scene-kit.js?v=2d26a7ed8b2a0e84';
import {fontSchema,fontRule,FONT_SPEC} from '../fonts.js?v=2d26a7ed8b2a0e84';
import {PRODUCT_MEDIA} from '../product-media.js?v=2d26a7ed8b2a0e84';
const option=(value,label)=>({value,label});
const writing=p=>p.model_kind!=='fit'&&Boolean(p.name?.trim());
export default {
  id:'winter-scene-kit',version:1,title:'Winter scene kit',category:'seasonal',origin:'house',
  blurb:'Build a slotted reindeer and sleigh, a gingerbread house or a winter village from flat printable pieces.',
  rights:{publishable:true,note:'Original house vector silhouettes, tab-and-slot joints and flat-pack layouts; no external artwork or meshes.'},
  initialView:'3d',presentation:'assembled',font:FONT_SPEC,
  preserveDesignFields:['name','font','thickness_mm','slot_clearance_mm'],
  sections:{design:'Scene & writing',size:'Size',fit:'Material & fit',colors:'Colors'},
  focus:[{part:'Scene base',section:'size'},{part:'Slot coupon',section:'fit'},{part:'Sleigh',section:'fit'},{part:'Reindeer',section:'design'},{part:'Base sign',section:'design'},{part:'House',section:'fit'}],
  schema:{
    scene:{type:'enum',label:'Winter scene',default:'reindeer-sleigh',options:[option('reindeer-sleigh','Reindeer and sleigh'),option('gingerbread-house','Gingerbread house'),option('winter-village','Winter village')],group:'design',section:'design'},
    model_kind:{type:'enum',label:'Model to print',default:'kit',options:[option('kit','Complete scene kit'),option('fit','Tab-and-slot fit sample')],group:'fit',section:'fit',randomize:false},
    width_mm:{type:'number',label:'Assembled scene width',default:140,min:100,max:180,step:10,unit:'mm',group:'size',section:'size',randomize:false},
    thickness_mm:{type:'number',label:'Panel thickness',default:2.4,min:2,max:3.2,step:0.2,unit:'mm',group:'fit',section:'fit',randomize:false},
    slot_clearance_mm:{type:'number',label:'Slot width allowance',default:0.2,min:0.1,max:0.4,step:0.05,unit:'mm',group:'fit',section:'fit',advanced:true,randomize:false,help:'Total excess above tab width, not a gap per side. Print the fit sample first.'},
    name:{type:'text',label:'Base sign (optional)',default:'',optional:true,max:16,group:'text',section:'design',randomize:false},
    ...Object.fromEntries(Object.entries(fontSchema('text',writing)).map(([k,v])=>[k,{...v,section:'design'}])),
    main_color:{type:'color',label:'Main pieces',default:'#9b5e3c',group:'colors',section:'colors'},
    detail_color:{type:'color',label:'Roofs and details',default:'#245744',group:'colors',section:'colors'},
    sign_color:{type:'color',label:'Sign writing',default:'#fff4da',group:'colors',section:'colors',visibleWhen:writing}
  },
  rules(p){
    const font=fontRule(p,writing(p)),layout=sceneKitLayout(p),fieldErrors={...font.fieldErrors};
    if(layout.bounds.some(v=>v>216))fieldErrors.width_mm='The complete kit exceeds the 220 mm print-layout target. Reduce the scene width.';
    return {errors:[...Object.values(fieldErrors)],fieldErrors};
  },
  errorField:message=>/font/i.test(message)?'font':/sign/i.test(message)?'name':null,
  presets:{'reindeer-sleigh':{},'gingerbread-house':{scene:'gingerbread-house'},'winter-village':{scene:'winter-village'},'fit-sample':{model_kind:'fit'}},
  defaultDesign:'reindeer-sleigh',
  designs:[
    {id:'reindeer-sleigh',label:'Reindeer and sleigh',blurb:'An antlered reindeer and a sleigh with fitted runners and seat.',params:{}},
    {id:'gingerbread-house',label:'Gingerbread house',blurb:'A little open-sided house with tabbed gables and two seated roof panels.',params:{scene:'gingerbread-house'}},
    {id:'winter-village',label:'Winter village',blurb:'Three small roofed houses and two trees on one snowy scene base.',params:{scene:'winter-village'}},
    {id:'fit-sample',label:'Tab-and-slot sample',blurb:'Check the panel thickness and slot allowance before the complete kit.',params:{model_kind:'fit'}}
  ].map(design=>({...design,image:PRODUCT_MEDIA[design.id==='reindeer-sleigh'?'winter-scene-kit':`winter-scene-kit-${design.id}`]}))
};
