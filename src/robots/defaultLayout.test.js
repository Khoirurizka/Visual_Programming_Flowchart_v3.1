import {robotPlanLayout} from './defaultLayout';
test('desktop defaults place Robot 2 left and Robot 1 right below the scene',()=>{
 const layout=robotPlanLayout(1853,1135),left=layout.position(1),right=layout.position(0);
 expect(left.x).toBe(54);expect(right.x).toBeCloseTo(950.5);expect(left.y+140).toBe(630);expect(right.y).toBe(left.y);
 expect(left.x+layout.width).toBeLessThan(right.x);expect(right.x+layout.width).toBeLessThan(1853);
});
test('narrow defaults stack the plan panels and retain room for dragging',()=>{
 const layout=robotPlanLayout(1000,800);expect(layout.width).toBe(850);expect(layout.position(1).y).toBeLessThan(layout.position(0).y);expect(layout.position(0).x).toBe(20);
});
