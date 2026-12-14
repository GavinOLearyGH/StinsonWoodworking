const photo = (name, alt, position='50% 50%') => ({src:'assets/'+name+'.webp',alt,position,kind:'image'});
export const categories = ['Serving Trays', 'Turned Bowls', 'Decorative Work', 'Furniture', 'Golf & Custom', 'Other'];
export const availability = ['Showcase', 'Available', 'Sold', 'Made to Order'];
const work = (id,title,category,description,media,featured=false)=>({
  id,title,category,description,media:[media],featured,published:true,availability:'Showcase',materials:'',dimensions:''
});
export const initial = {
  projects:[
    work('green-resin-tray','Green Resin Serving Tray','Serving Trays','A ribbon of green resin follows the edge of the wood. Dark handles and a custom engraving make this tray unmistakably personal.',photo('green-resin-tray','Personalized wooden serving tray with green resin and dark handles'),true),
    work('turned-bowl','Hand-Turned Bowl','Turned Bowls','A gently curved rim frames the grain inside this turned wooden bowl.',photo('turned-bowl','Hand-turned wooden bowl with flowing grain', '50% 53%'),true),
    work('celtic-cross','Celtic Cross','Decorative Work','Interlaced Celtic knotwork brings detail to each arm of this wooden cross.',photo('celtic-cross','Wooden Celtic cross with dark knotwork and a green center','50% 46%'),true),
    work('sculptural-table','Sculptural Wood Table','Furniture','A sweeping base meets a broad, softly rounded top. The wood grain follows the curve of the piece.',photo('sculptural-table','Oval wooden tabletop on a sculpted pedestal base'),false),
    work('live-edge-tray','Live Edge Serving Tray','Serving Trays','A warm-toned serving tray with dark handles and a natural edge running through the middle.',photo('live-edge-tray','Live edge wooden serving tray with two dark handles'),false),
  ],
  settings:{
    logo:photo('logo','Stinson Woodworks logo'),
    hero:photo('sculptural-table','Sculptural wooden table with a rounded top and curved base','50% 54%'),
    heroLabel:'Sculptural Wood Table',
    storyPhoto:photo('show-display','Dan’s woodworking display under a green canopy at a show'),
    background:'',history:'',journey:'',email:''
  },
  workshop:[]
};
