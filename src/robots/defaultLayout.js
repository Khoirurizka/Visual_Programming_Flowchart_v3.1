export function robotPlanLayout(width, height) {
  const wide=width>=1400;
  const margin=wide?Math.round(width*.029):20;
  const panelWidth=wide?Math.min(850,(width-margin*2-48)/2):Math.min(850,width-40);
  const top=wide?Math.max(80,Math.round(height*.555)-140):102;
  return {width:Math.max(120,panelWidth),position:index=>({x:wide?(index===0?width-margin-panelWidth:margin):margin,y:wide?top:top+(index===0?364:0)})};
}
