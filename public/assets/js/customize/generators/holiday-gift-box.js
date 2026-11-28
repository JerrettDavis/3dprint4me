import {giftBoxDimensions} from '../holiday-gift-box.js?v=6c2b187e9f41a781';
import {fontSchema,fontRule,FONT_SPEC} from '../fonts.js?v=6c2b187e9f41a781';

import {PRODUCT_MEDIA} from '../product-media.js?v=6c2b187e9f41a781';
const option=(value,label)=>({value,label});
const number=(label,defaultValue,min,max,step,section='size')=>({type:'number',label,default:defaultValue,min,max,step,unit:'mm',group:section,section,randomize:false});
const writing=p=>Boolean(p.name?.trim())&&p.model_kind!=='fit';
export default {
  id:'holiday-gift-box',version:2,title:'Christmas gift box',category:'seasonal',origin:'house',
  blurb:'Make a present, evergreen or stocking box with a fitted lid, dimensional wrapping and a separate bow.',
  rights:{publishable:true,note:'Original house parametric outlines, container geometry and lid fit; no external artwork or meshes.'},
  initialView:'3d',font:FONT_SPEC,presentation:'assembled',
  sections:{design:'Design & writing',size:'Usable space',fit:'Lid & fit',colors:'Colors'},
  preserveDesignFields:['name','font','lid_clearance_mm','wall_mm'],
  focus:[{part:'Box',section:'size'},{part:'Lid',section:'fit'},{part:'Name',section:'design'}],
  schema:{
    shape:{type:'enum',label:'Box shape',default:'present',options:[option('present','Wrapped present'),option('evergreen','Evergreen'),option('stocking','Stocking')],group:'design',section:'design'},
    model_kind:{type:'enum',label:'Model to print',default:'box',options:[option('box','Complete box and lid'),option('fit','Lid-fit sample')],group:'fit',section:'fit',randomize:false,help:'Print the sample first. Only the selected model is downloaded or sent with your request.'},
    inner_width_mm:number('Usable inner width',65,40,100,5),
    inner_length_mm:number('Usable inner length',90,60,130,5),
    inner_height_mm:number('Usable inner height',25,15,50,5),
    wall_mm:{...number('Wall thickness',2,1.6,3.2,0.2,'fit'),advanced:true},
    lid_clearance_mm:{...number('Lid gap per side',0.3,0.15,0.6,0.05,'fit'),advanced:true,help:'Gap at each opposing wall, not total diameter allowance. Printer fit is unverified; start with the sample.'},
    insert:{type:'enum',label:'Inside the box',default:'none',options:[option('none','Open cavity'),option('gift-card','Gift-card cradle')],section:'design',group:'design',randomize:false,help:'For a card up to 85.6 × 54 × 0.8 mm. The cradle leaves 0.3 mm clearance per edge.'},
    name:{type:'text',label:'Name (optional)',default:'',max:16,optional:true,section:'design',group:'text',randomize:false,help:'Flush lettering on the outside of the lid. It appears mirrored in the print layout.'},
    ...Object.fromEntries(Object.entries(fontSchema('text',writing)).map(([k,v])=>[k,{...v,section:'design'}])),
    body_color:{type:'color',label:'Box and lid',default:'#8b2942',group:'colors',section:'colors'},
    detail_color:{type:'color',label:'Ribbon',default:'#e5b85c',group:'colors',section:'colors'},
    name_color:{type:'color',label:'Lettering & cuff',default:'#fff4da',group:'colors',section:'colors',visibleWhen:p=>writing(p)||(p.shape==='stocking'&&p.model_kind!=='fit')}
  },
  rules(p){
    const fieldErrors={},font=fontRule(p,writing(p));
    const d=giftBoxDimensions(p);
    if(p.model_kind!=='fit'&&d.layout.some(v=>v>216)) {
      const message='The box and lid need more than the 220 mm print-layout target. Reduce the inner width or length.';
      fieldErrors.inner_width_mm=message;fieldErrors.inner_length_mm=message;
    }
    if(p.model_kind!=='fit'&&p.insert==='gift-card'&&(p.inner_width_mm<d.card[0]+2||p.inner_length_mm<d.card[1]+2)) {
      const message='The card cradle needs at least 60 × 90 mm of usable inner space.';
      fieldErrors.inner_width_mm=message;fieldErrors.inner_length_mm=message;
    }
    return {errors:[...Object.values(fieldErrors),...font.errors],fieldErrors:{...fieldErrors,...font.fieldErrors}};
  },
  errorField:message=>/font/i.test(message)?'font':/name/i.test(message)?'name':null,
  presets:{present:{},evergreen:{shape:'evergreen',body_color:'#245744'},stocking:{shape:'stocking',body_color:'#a52f36'},'gift-card':{insert:'gift-card'},'fit-sample':{model_kind:'fit'}},
  defaultDesign:'present',
  designs:[
    {id:'present',label:'Wrapped present',blurb:'A rounded box with dimensional wrapping, an attachable bow and a lift-off lid.',params:{}},
    {id:'evergreen',label:'Evergreen',blurb:'A tiered tree outline surrounding useful rectangular storage.',params:{shape:'evergreen',body_color:'#245744'}},
    {id:'stocking',label:'Stocking',blurb:'A stocking-shaped box with a round toe and matching lid.',params:{shape:'stocking',body_color:'#a52f36'}},
    {id:'gift-card',label:'Gift-card cradle',blurb:'A low cradle with finger access for a gift card.',params:{insert:'gift-card'}},
    {id:'fit-sample',label:'Lid-fit sample',blurb:'A small matching rim pair to check your printer fit first.',params:{model_kind:'fit'}}
  ].map(design=>({...design,image:PRODUCT_MEDIA[design.id==='present'?'holiday-gift-box':`holiday-gift-box-${design.id}`]}))
};
