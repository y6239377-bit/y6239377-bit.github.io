"use strict";

// Follow the handwritten strokes, with evenly spaced points at every ornament count.
function nameFormation(limit) {
  const strokes = [
    [[1.01,.35],[.72,.91],[.30,1.31]], [[.73,.94],[.73,3.23]],
    [[1.27,.77],[2.74,.77]], [[2.01,.38],[2.01,1.43]], [[1.11,1.43],[2.90,1.43]],
    [[1.32,2.14],[2.70,2.14]], [[2.01,1.73],[2.01,2.93]], [[1.06,2.93],[2.97,2.93]],
    [[3.54,1.12],[4.79,1.12]], [[4.14,.37],[4.14,3.23]],
    [[4.11,1.27],[3.87,1.97],[3.41,2.57]], [[4.19,1.51],[4.63,2.06]],
    [[4.99,1.12],[6.30,1.12]], [[5.62,.34],[5.62,3.23]],
    [[5.55,1.28],[5.30,2.00],[4.82,2.57]], [[5.67,1.33],[5.94,2.01],[6.46,2.62]]
  ];
  const candidates=[];
  for(const stroke of strokes){
    for(let i=1;i<stroke.length;i++){
      const [x0,y0]=stroke[i-1],[x1,y1]=stroke[i];
      const steps=Math.ceil(Math.hypot(x1-x0,y1-y0)/.047);
      for(let step=0;step<=steps;step++){
        const t=step/steps;
        candidates.push([(x0+(x1-x0)*t-3.38)*1.18,4.23-(y0+(y1-y0)*t)*1.18]);
      }
    }
  }
  const distances=new Float64Array(candidates.length).fill(Infinity);
  const slots=[];
  let next=0;
  while(slots.length<limit){
    const [x,y]=candidates[next];
    slots.push([x,y]);
    distances[next]=-1;
    next=0;
    for(let i=0;i<candidates.length;i++){
      const [cx,cy]=candidates[i];
      distances[i]=Math.min(distances[i],(cx-x)**2+(cy-y)**2);
      if(distances[i]>distances[next])next=i;
    }
  }
  return slots;
}
