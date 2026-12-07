import {countdownLayout} from '../holiday-countdown.js?v=11e59f12bba62537';
import {fontSchema,fontRule,FONT_SPEC} from '../fonts.js?v=11e59f12bba62537';
import {PRODUCT_MEDIA} from '../product-media.js?v=11e59f12bba62537';
const option=(value,label)=>({value,label});
export default {
  id:'holiday-countdown',version:2,title:'Holiday countdown',category:'seasonal',origin:'house',initialView:'3d',presentation:'assembled',font:FONT_SPEC,
  blurb:'Build a freestanding countdown with a complete numbered tile set, a sliding day marker and a Christmas-day tile.',
  rights:{publishable:true,note:'Original house display outlines, slide tracks, numbered tiles, marker and keyed stand geometry.'},
  sections:{design:'Display & writing',size:'Size & days',fit:'Tiles & fit',colors:'Colors'},
  preserveDesignFields:['title','font','slot_clearance_mm','tile_size_mm'],
  focus:[{part:'Countdown display',section:'size'},{part:'Day ',section:'fit'},{part:'Christmas',section:'fit'},{part:'Day marker',section:'design'},{part:'Stand',section:'size'},{part:'Track coupon',section:'fit'}],
  schema:{
    style:{type:'enum',label:'Display style',default:'tree',options:[option('tree','Tree display'),option('mantel','Mantel display')],section:'design',group:'design'},
    days:{type:'enum',label:'Days in the set',default:'24',options:[option('12','12 days'),option('24','24 days'),option('25','25 days')],section:'size',group:'size',randomize:false},
    marked_day:{type:'int',label:'Marked day in preview',default:24,min:1,max:25,step:1,section:'design',group:'design',randomize:false,help:'The marker is movable on the printed display. Every day tile is included.'},
    width_mm:{type:'number',label:'Display width',default:160,min:140,max:200,step:10,unit:'mm',section:'size',group:'size',randomize:false},
    tile_size_mm:{type:'number',label:'Tile size',default:16,min:14,max:20,step:1,unit:'mm',section:'fit',group:'fit',randomize:false},
    slot_clearance_mm:{type:'number',label:'Track allowance',default:0.25,min:0.1,max:0.4,step:0.05,unit:'mm',section:'fit',group:'fit',advanced:true,randomize:false,help:'Total excess track width and depth above the tile/marker stack. Print the fit sample first.'},
    title:{type:'text',label:'Display title',default:'Days until Christmas',max:28,section:'design',group:'text',randomize:false},
    ...Object.fromEntries(Object.entries(fontSchema('text')).map(([k,v])=>[k,{...v,...(k==='font'?{default:'poppins-bold'}:{}),section:'design'}])),
    model_kind:{type:'enum',label:'Model to print',default:'complete',options:[option('complete','Complete display and tiles'),option('body','Display body and stand'),option('tiles','Complete tile set and marker'),option('fit','Tile-and-track fit sample')],section:'fit',group:'fit',randomize:false},
    display_color:{type:'color',label:'Display and stand',default:'#245744',section:'colors',group:'colors'},
    tile_color:{type:'color',label:'Tiles',default:'#fff4da',section:'colors',group:'colors'},
    writing_color:{type:'color',label:'Writing',default:'#8b2942',section:'colors',group:'colors'},
    marker_color:{type:'color',label:'Day marker',default:'#e5b85c',section:'colors',group:'colors'}
  },
  rules(p){
    const fieldErrors={...fontRule(p).fieldErrors},layout=countdownLayout({...p,days:Number(p.days)});
    if(p.marked_day>Number(p.days))fieldErrors.marked_day='Choose a marked day within the selected day set.';
    if(!['fit','tiles'].includes(p.model_kind)&&layout.requiredWidth>p.width_mm) {
      fieldErrors.tile_size_mm='The tiles and tracks need more width. Reduce tile size, increase display width, or use the mantel style.';
      fieldErrors.width_mm=fieldErrors.tile_size_mm;
    }
    if(!layout.fits)fieldErrors.model_kind='The complete print layout is larger than the 220 mm target. Print the body and the complete tile set separately, or reduce the size.';
    return {errors:Object.values(fieldErrors),fieldErrors,limits:{marked_day:[1,Number(p.days)]}};
  },
  onParamChange:(key,p)=>key==='days'&&p.marked_day>Number(p.days)?{marked_day:Number(p.days)}:null,
  errorField:message=>/font/i.test(message)?'font':/title|writing/i.test(message)?'title':null,
  presets:{tree:{},mantel:{style:'mantel'},'twelve-days':{days:'12',marked_day:12},'twenty-five-days':{days:'25',marked_day:25,width_mm:190},'fit-sample':{model_kind:'fit'}},defaultDesign:'tree',
  designs:[
    {id:'tree',label:'Tree countdown',blurb:'A crowned tree display with all 24 tiles and a sliding star marker.',params:{}},
    {id:'mantel',label:'Mantel countdown',blurb:'A framed mantel display with the same complete tile set.',params:{style:'mantel'}},
    {id:'twelve-days',label:'Twelve days',blurb:'A compact complete 12-day countdown.',params:{days:'12',marked_day:12}},
    {id:'twenty-five-days',label:'Twenty-five days',blurb:'A wider tree with every day from 1 through 25.',params:{days:'25',marked_day:25,width_mm:190}},
    {id:'fit-sample',label:'Tile-and-track sample',blurb:'Check a real tile, track and sliding marker before the full display.',params:{model_kind:'fit'}}
  ].map(design=>({...design,image:PRODUCT_MEDIA[design.id==='tree'?'holiday-countdown':`holiday-countdown-${design.id}`]}))
};
