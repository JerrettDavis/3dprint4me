import {spinnerMechanics} from '../holiday-spinner.js?v=eac2550731eaeb60';
import {PRODUCT_MEDIA} from '../product-media.js?v=eac2550731eaeb60';
const option=(value,label)=>({value,label});
export default {
  id:'holiday-spinner',version:2,title:'Spinning holiday ornament',category:'seasonal',origin:'house',initialView:'3d',
  blurb:'Build a detailed star, evergreen or bauble with turning rings and a captured ball-axle mechanism.',
  rights:{publishable:true,note:'Original house silhouettes, spherical motion envelopes and captured ball-axle bearings; no external artwork, meshes or mechanisms are copied.'},
  sections:{design:'Holiday shapes',size:'Size & rings',joints:'Bearings & fit',colors:'Colors'},
  preserveDesignFields:['clearance_mm'],
  focus:[{part:'frame',section:'design'},{part:'Ring',section:'size'},{part:'motif',section:'design'}],
  schema:{
    silhouette:{type:'enum',label:'Outer silhouette',default:'star',options:[option('star','Star'),option('evergreen','Evergreen'),option('bauble','Round bauble')],group:'design',section:'design',randomize:false},
    center:{type:'enum',label:'Center motif',default:'star',options:[option('star','Star'),option('snowflake','Snowflake'),option('gift','Gift')],group:'design',section:'design',randomize:false},
    size_mm:{type:'number',label:'Body size',default:100,min:70,max:110,step:5,unit:'mm',group:'size',section:'size',randomize:false,help:'Longest outer-body dimension, excluding the closed hanger. Smaller stars may need fewer rings.'},
    ring_count:{type:'int',label:'Moving rings',default:2,min:1,max:3,step:1,group:'size',section:'size',randomize:false},
    clearance_mm:{type:'number',label:'Bearing gap',default:0.35,min:0.25,max:0.5,step:0.05,unit:'mm',group:'joints',section:'joints',advanced:true,randomize:false,help:'Minimum nominal surface gap. Small mesh allowances add up to 0.03 mm. Printer fit remains unverified; print the bearing sample first.'},
    attachment:{type:'enum',label:'Hanger',default:'loop',options:[option('loop','Closed loop'),option('none','No hanger')],group:'design',section:'design'},
    model_kind:{type:'enum',label:'Model to print',default:'ornament',options:[option('ornament','Complete ornament'),option('fit','Bearing fit sample')],group:'joints',section:'joints',randomize:false},
    frame_color:{type:'color',label:'Outer frame',default:'#8b2942',group:'colors',section:'colors'},
    ring_color:{type:'color',label:'Moving rings',default:'#fff4da',group:'colors',section:'colors'},
    center_color:{type:'color',label:'Center motif',default:'#e5b85c',group:'colors',section:'colors'}
  },
  rules(p){
    const m=spinnerMechanics(p),fieldErrors={},minimum=p.center==='star'?5.5:7;
    if(!m.coupon&&m.centerRadius<minimum){const message='These rings leave too little room for the center and its axle roots. Increase body size, reduce moving rings, or choose the round bauble.';fieldErrors.ring_count=message;fieldErrors.size_mm=message;fieldErrors.center=message;}
    return {errors:Object.values(fieldErrors),fieldErrors};
  },
  presets:{star:{},evergreen:{silhouette:'evergreen',frame_color:'#245744'},bauble:{silhouette:'bauble'},snowflake:{silhouette:'bauble',center:'snowflake'},gift:{center:'gift'},'three-rings':{size_mm:110,ring_count:3,silhouette:'bauble'},'fit-sample':{model_kind:'fit'}},defaultDesign:'star',
  designs:[
    {id:'star',label:'Star spinner',blurb:'A broad star frame with nested rings and a turning star.',params:{}},
    {id:'evergreen',label:'Evergreen spinner',blurb:'An evergreen silhouette around a compact spherical gimbal.',params:{silhouette:'evergreen',frame_color:'#245744'}},
    {id:'bauble',label:'Round bauble',blurb:'A round rim with more space for the moving center.',params:{silhouette:'bauble'}},
    {id:'snowflake',label:'Snowflake center',blurb:'Six generated snowflake arms within the turning center.',params:{silhouette:'bauble',center:'snowflake'}},
    {id:'gift',label:'Gift center',blurb:'A little wrapped-gift silhouette with a looped bow.',params:{center:'gift'}},
    {id:'three-rings',label:'Three moving rings',blurb:'A larger bauble with three captured rotating rings.',params:{size_mm:110,ring_count:3,silhouette:'bauble'}},
    {id:'fit-sample',label:'Bearing sample',blurb:'The same ball heads and sockets in a compact two-piece fit sample.',params:{model_kind:'fit'}}
  ].map(design=>({...design,image:PRODUCT_MEDIA[design.id==='star'?'holiday-spinner':`holiday-spinner-${design.id}`]}))
};
