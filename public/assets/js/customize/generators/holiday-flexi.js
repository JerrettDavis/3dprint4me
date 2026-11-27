import {flexiLayout} from '../holiday-flexi.js?v=2d26a7ed8b2a0e84';
import {PRODUCT_MEDIA} from '../product-media.js?v=2d26a7ed8b2a0e84';
const option=(value,label)=>({value,label});
export default {
  id:'holiday-flexi',version:1,title:'Holiday flexi friends',category:'seasonal',origin:'house',initialView:'3d',
  blurb:'Create an articulated reindeer, snowman or gingerbread friend with real captured torso links.',
  rights:{publishable:true,note:'Original house character silhouettes and decorations, using the house skeleton generator’s captured interlocked-loop mechanism. No external artwork or meshes.'},
  sections:{design:'Character',size:'Size & segments',joints:'Joints & fit',colors:'Colors'},
  focus:[{part:'Segment',section:'size'},{part:'details',section:'design'}],
  preserveDesignFields:['clearance_mm'],
  schema:{
    character:{type:'enum',label:'Holiday friend',default:'reindeer',options:[option('reindeer','Reindeer'),option('snowman','Snowman'),option('gingerbread','Gingerbread friend')],group:'design',section:'design'},
    length_mm:{type:'number',label:'Overall length',default:100,min:80,max:140,step:5,unit:'mm',group:'size',section:'size',randomize:false,help:'Longest bed-plane dimension, including the hanger and character details.'},
    body_segments:{type:'int',label:'Articulated torso segments',default:3,min:2,max:5,step:1,group:'size',section:'size',randomize:false},
    clearance_mm:{type:'number',label:'Joint gap',default:0.35,min:0.25,max:0.5,step:0.05,unit:'mm',group:'joints',section:'joints',advanced:true,randomize:false,help:'One-sided surface gap, not a guaranteed printer fit. Keep supports out of the captured joints and print the sample first.'},
    attachment:{type:'enum',label:'Hanger',default:'none',options:[option('none','No hanger'),option('loop','Closed loop')],group:'design',section:'design'},
    model_kind:{type:'enum',label:'Model to print',default:'character',options:[option('character','Complete character'),option('fit','Two-link fit sample')],group:'joints',section:'joints',randomize:false},
    body_color:{type:'color',label:'Body and joints',default:'#9b5e3c',group:'colors',section:'colors'},
    face_color:{type:'color',label:'Face details',default:'#25201e',group:'colors',section:'colors'},
    accent_color:{type:'color',label:'Holiday accents',default:'#b22f40',group:'colors',section:'colors'}
  },
  rules(p){const fieldErrors={},layout=flexiLayout(p);if(layout.coreWidth<6.5){const message='These segments leave too little body material. Increase the length or use fewer torso segments.';fieldErrors.body_segments=message;fieldErrors.length_mm=message;}return {errors:Object.values(fieldErrors),fieldErrors};},
  presets:{reindeer:{},snowman:{character:'snowman',body_color:'#fff4da'},gingerbread:{character:'gingerbread',body_color:'#9b5e3c',accent_color:'#fff4da'},'fit-sample':{model_kind:'fit'}},defaultDesign:'reindeer',
  designs:[
    {id:'reindeer',label:'Reindeer',blurb:'Four rounded legs, branched antlers and captured torso links.',params:{}},
    {id:'snowman',label:'Snowman',blurb:'Snowy rounded segments, stick arms and a top hat.',params:{character:'snowman',body_color:'#fff4da'}},
    {id:'gingerbread',label:'Gingerbread friend',blurb:'Rounded cookie limbs and bright buttons on moving segments.',params:{character:'gingerbread',body_color:'#9b5e3c',accent_color:'#fff4da'}},
    {id:'fit-sample',label:'Two-link sample',blurb:'The full-size captured joint between two small flat pads.',params:{model_kind:'fit'}}
  ].map(design=>({...design,image:PRODUCT_MEDIA[design.id==='reindeer'?'holiday-flexi':`holiday-flexi-${design.id}`]}))
};
