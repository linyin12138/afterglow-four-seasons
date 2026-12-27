const assert=require('node:assert/strict');
const {SeasonPanorama}=require('../dist/season-panorama.js');
assert.deepEqual(SeasonPanorama.weights(.23),[1,0,0,0],'outside the spring-summer band remains purely spring');
const halves=[.019018125,.0198804375,.02436525],edges=[.25,.5,.75];
// Retain the four regions and smooth normalized mixing at the requested widths.
for(const [x,w] of [[0,[1,0,0,0]],[.125,[1,0,0,0]],[.25,[.5,.5,0,0]],[.375,[0,1,0,0]],[.5,[0,.5,.5,0]],[.625,[0,0,1,0]],[.75,[0,0,.5,.5]],[1,[0,0,0,1]]])assert.deepEqual(SeasonPanorama.weights(x),w);
for(let i=0;i<=10000;i++){
 const x=i/10000,w=SeasonPanorama.weights(x);assert(Math.abs(w.reduce((a,b)=>a+b,0)-1)<1e-10);assert(w.every(v=>v>=0&&v<=1));assert(w.filter(v=>v>0).length<=2);
 if(edges.every((edge,j)=>Math.abs(edge-x)>halves[j]))assert.equal(w.filter(v=>v>0).length,1,'mix only inside each requested feather band');
 if(i){const previous=SeasonPanorama.weights((i-1)/10000),maxSlope=1.5/(2*Math.min(...halves));assert(w.every((v,j)=>Math.abs(v-previous[j])<=maxSlope/10000+1e-9),'no abrupt seam beyond smoothstep derivative bound');}
}
for(let j=0;j<3;j++){const edge=edges[j],half=halves[j];assert.equal(SeasonPanorama.weights(edge-half-.00001)[j],1);assert(SeasonPanorama.weights(edge-half+.0001)[j+1]>0);assert(SeasonPanorama.weights(edge+half-.0001)[j]>0);assert.equal(SeasonPanorama.weights(edge+half+.00001)[j+1],1);}
console.log('Passed: continuous panorama, four equal regions, normalized 3.803625% / 3.9760875% / 4.87305% feather bands.');
