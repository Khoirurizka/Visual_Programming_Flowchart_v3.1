import React from 'react';
import {render,screen,within,fireEvent} from '@testing-library/react';
import Navbar from './Navbar';
import {useStateContext} from '../contexts/ContextProvider';
import {useProject} from '../projects/ProjectProvider';
jest.mock('../contexts/ContextProvider',()=>({useStateContext:jest.fn()}));
jest.mock('../projects/ProjectProvider',()=>({useProject:jest.fn()}));
test('new menu order preserves existing page identities',()=>{
 const select=jest.fn();useStateContext.mockReturnValue({activeMenu:1,activeSideBar:true,setActiveMenu:select,setActiveSideBar:jest.fn()});useProject.mockReturnValue({current:{name:'Assembly'}});
 render(<Navbar/>);const nav=screen.getByRole('navigation',{name:'Main navigation'});
 expect(within(nav).getAllByRole('button').map(button=>button.getAttribute('aria-label'))).toEqual(['Home','Skills & Objects','Cameras','Forces & Torques','VLA Actions']);
 expect(screen.getByRole('button',{name:'Cameras'}).getAttribute('aria-current')).toBe('page');
 fireEvent.click(screen.getByRole('button',{name:'Forces & Torques'}));expect(select).toHaveBeenLastCalledWith(4);
 fireEvent.click(screen.getByRole('button',{name:'VLA Actions'}));expect(select).toHaveBeenLastCalledWith(3);
});
