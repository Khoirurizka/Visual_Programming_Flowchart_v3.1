import React, { useEffect, useRef } from 'react';
const COLORS = ['#ef4444','#10b981','#3b82f6'];
export default function WrenchChart({ snapshot, offset, title, unit }) {
  const canvas = useRef(), host = useRef(), latest = useRef(snapshot), drawRef = useRef(() => {});
  latest.current = snapshot;
  useEffect(() => {
    const element = canvas.current, parent = host.current, context = element.getContext('2d');
    if (!context) return undefined;
    const draw = () => {
      const width = parent.clientWidth, height = parent.clientHeight; if (!width || !height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      if (element.width !== Math.round(width * ratio)) element.width = Math.round(width * ratio);
      if (element.height !== Math.round(height * ratio)) element.height = Math.round(height * ratio);
      context.setTransform(ratio,0,0,ratio,0,0); context.clearRect(0,0,width,height);
      const left = 44, right = width - 8, top = 8, bottom = height - 22; if (bottom <= top || right <= left) return;
      const state = latest.current; const points = state.history || []; const now = state.now || Date.now();
      let maximum = offset === 0 ? 1 : 0.1;
      points.forEach(p => { for (let i=0;i<3;i++) maximum = Math.max(maximum, Math.abs(p.values[offset+i])); }); maximum *= 1.15;
      const y = value => top + (maximum - value) / (2 * maximum) * (bottom-top);
      context.font = '10px sans-serif'; context.textAlign = 'right'; context.lineWidth = 1;
      [maximum,0,-maximum].forEach(value => { context.strokeStyle='#e3eaf4'; context.beginPath();context.moveTo(left,y(value));context.lineTo(right,y(value));context.stroke();context.fillStyle='#8192a8';context.fillText(value.toFixed(maximum < 1 ? 2 : 1),left-6,y(value)+3); });
      for (let channel=0;channel<3;channel++) {
        context.strokeStyle=COLORS[channel];context.lineWidth=1.5;context.beginPath();
        let first=true; points.forEach(p => { const x=left+(p.time-now+10000)/10000*(right-left);if(x<left)return;if(first){context.moveTo(x,y(p.values[offset+channel]));first=false;}else context.lineTo(x,y(p.values[offset+channel])); });context.stroke();
      }
      context.fillStyle='#8192a8';context.textAlign='left';context.fillText('−10 s',left,height-5);context.textAlign='right';context.fillText('now',right,height-5);
    };
    drawRef.current=draw; const observer=new ResizeObserver(draw);observer.observe(parent);draw();return()=>observer.disconnect();
  }, [offset]);
  useEffect(() => { drawRef.current(); }, [snapshot]);
  return <div className="wrench-chart"><div className="wrench-chart-heading"><strong>{title} <small>({unit})</small></strong><div>{['X','Y','Z'].map((axis,i)=><span key={axis} style={{color:COLORS[i]}}>● {axis}</span>)}</div></div><div className="wrench-canvas-host" ref={host}><canvas ref={canvas} aria-label={`${title} X Y Z history in ${unit}`} /></div></div>;
}
