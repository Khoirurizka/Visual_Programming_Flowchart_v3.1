import React from 'react';
import { RotateCcw } from 'react-feather';
import { useStateContext } from '../contexts/ContextProvider';
import { useProject } from '../projects/ProjectProvider';
export default function ResetLayout() {
  const {activeMenu}=useStateContext();const {current,patch}=useProject();
  const reset=()=>{
    if(activeMenu===3){window.dispatchEvent(new Event('vola:reset-vla-layout'));return;}
    window.dispatchEvent(new Event('vola:reset-floating-layout'));
    if(activeMenu===0)window.dispatchEvent(new Event('vola:reset-flow-view'));
    if(activeMenu===2){patch(current.id,{knowledgeView:null});window.dispatchEvent(new Event('vola:reset-knowledge-view'));}
  };
  return <button type="button" className="vola-reset-layout" aria-label="Reset Layout" title="Reset Layout" onClick={reset}><RotateCcw size={16} aria-hidden="true"/></button>;
}
