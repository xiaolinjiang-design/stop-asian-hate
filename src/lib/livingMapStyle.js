export const livingMapStyle = {
  version:8,
  glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources:{
    geography:{type:'geojson',data:`${import.meta.env.BASE_URL}assets/world.geojson`},
    streets:{type:'vector',url:'https://tiles.openfreemap.org/planet'},
  },
  layers:[
    {id:'ocean',type:'background',paint:{'background-color':'#222222'}},
    {id:'world-land',type:'fill',source:'geography',paint:{'fill-color':'#f4efe5'}},
    {id:'world-borders',type:'line',source:'geography',maxzoom:5,paint:{'line-color':'#bcb3a5','line-width':.5}},
    {id:'land-detail',type:'fill',source:'streets','source-layer':'landcover',minzoom:5,paint:{'fill-color':'#eee8dd','fill-opacity':.4}},
    {id:'water-detail',type:'fill',source:'streets','source-layer':'water',minzoom:5,paint:{'fill-color':'#303030'}},
    {id:'water-lines',type:'line',source:'streets','source-layer':'waterway',minzoom:9,paint:{'line-color':'#454545','line-width':1}},
    {id:'roads',type:'line',source:'streets','source-layer':'transportation',minzoom:6,paint:{'line-color':'#d4c9b8','line-width':['interpolate',['linear'],['zoom'],6,.3,12,1.5,17,5]}},
    {id:'buildings',type:'fill',source:'streets','source-layer':'building',minzoom:13,paint:{'fill-color':'#ddd4c7','fill-outline-color':'#c8bcaa'}},
    {id:'local-borders',type:'line',source:'streets','source-layer':'boundary',minzoom:5,paint:{'line-color':'#afa697','line-width':.7,'line-dasharray':[3,2]}},
    {id:'places',type:'symbol',source:'streets','source-layer':'place',filter:['in',['get','class'],['literal',['country','state','city','town','village','suburb']]],layout:{'text-field':['coalesce',['get','name:en'],['get','name']],'text-font':['Noto Sans Regular'],'text-size':['interpolate',['linear'],['zoom'],1,10,7,13,14,15],'text-max-width':8},paint:{'text-color':'#38342e','text-halo-color':'#f4efe5','text-halo-width':1.5}},
  ],
}
