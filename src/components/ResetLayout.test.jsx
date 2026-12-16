import React from 'react';
import { render, fireEvent, screen } from '@testing-library/react';
import ResetLayout from './ResetLayout';
let mockMenu=0;const mockPatch=jest.fn();
jest.mock('../contexts/ContextProvider',()=>({useStateContext:()=>({activeMenu:mockMenu})}));
jest.mock('../projects/ProjectProvider',()=>({useProject:()=>({current:{id:'p'},patch:mockPatch})}));
test('reset is available in every tab and preserves project content',()=>{
 const events=[];const track=e=>events.push(e.type);const names=['vola:reset-floating-layout','vola:reset-flow-view','vola:reset-knowledge-view','vola:reset-vla-layout'];names.forEach(n=>window.addEventListener(n,track));
 const view=render(<ResetLayout/>);
 try {for(mockMenu=0;mockMenu<5;mockMenu++){events.length=0;view.rerender(<ResetLayout/>);const b=screen.getByRole('button',{name:'Reset Layout'});expect(b.title).toBe('Reset Layout');fireEvent.click(b);expect(events).toContain(mockMenu===3?'vola:reset-vla-layout':'vola:reset-floating-layout');if(mockMenu===0)expect(events).toContain('vola:reset-flow-view');if(mockMenu===2)expect(events).toContain('vola:reset-knowledge-view');}
 expect(mockPatch).toHaveBeenCalledTimes(1);expect(mockPatch).toHaveBeenCalledWith('p',{knowledgeView:null});
 }finally{names.forEach(n=>window.removeEventListener(n,track));}
});
