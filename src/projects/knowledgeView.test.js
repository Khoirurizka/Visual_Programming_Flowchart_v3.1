import {validKnowledgeView,restoreKnowledgeNodes,knowledgePositions} from './knowledgeView';
test('restores matching node positions without changing graph relationships',()=>{
 const nodes=[{id:'pick',position:{x:1,y:2},data:{label:'Pick'}},{id:'new',position:{x:3,y:4}}];
 const restored=restoreKnowledgeNodes(nodes,{positions:{pick:{x:400,y:-90},removed:{x:1,y:1}}});
 expect(restored[0].position).toEqual({x:400,y:-90});expect(restored[0].data.label).toBe('Pick');expect(restored[1].position).toEqual({x:3,y:4});
 expect(knowledgePositions(restored).pick).toEqual({x:400,y:-90});
});
test('accepts old projects and rejects malformed view state',()=>{
 expect(validKnowledgeView(null)).toBe(true);expect(validKnowledgeView(undefined)).toBe(true);
 expect(validKnowledgeView({viewport:{x:40,y:-12,zoom:1.4},positions:{pick:{x:30,y:90}}})).toBe(true);
 expect(validKnowledgeView({viewport:{x:0,y:0,zoom:0}})).toBe(false);expect(validKnowledgeView({positions:{pick:{x:NaN,y:0}}})).toBe(false);
});
