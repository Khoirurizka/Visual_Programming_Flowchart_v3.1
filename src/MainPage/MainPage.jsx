import ResetLayout from '../components/ResetLayout';
import Forces_menu from '../pages/Forces_menu';
import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { FiSettings } from 'react-icons/fi';
import { TooltipComponent } from '@syncfusion/ej2-react-popups';
import { Navbar, Sidebar } from '../components';
import './MainPage.css';
import { useStateContext } from '../contexts/ContextProvider';
import { Home_menu, Knowlage_menu, Cam_menu, Interaction_menu } from '../pages';


const MainPage = () => {
  const { activeSideBar, setActiveSideBar, activeMenu, setActiveMenu } = useStateContext();

  return (
    <div>
      <BrowserRouter>
        <div className="flex fixed dark:bg-main-dark-bg" style={{ width: '100vw' }}>


          <div className={`dark:bg-main-bg bg-main-bg min-h-screen w-full`}>
            <header className="vola-header">
              <div style={{ width: '100%', height: '100%' }}>
                <Navbar />
                <ResetLayout />
              </div>
            </header>
            <header className="h-7 w-full bg-white flex items-center drop-shadow-xl">
              <div className='mt-0 font-normal text-sm' style={{ paddingLeft: 24 }}>
                Developed by Hucenrotia Human-Centered Robotics and Automation Lab
              </div>

            </header>
            <div className="flex">
              {activeSideBar ? (
                <div className='w-72 fixed  dark:bg-secondary-dark-bg bg-gray-100 drop-shadow-md'>
                  <Sidebar />
                </div>
              ) : (
                null
              )}

              <div className="dark:bg-main-bg bg-main-bg" style={{ marginLeft: activeSideBar ? 288 : 0, width: `calc(100vw - ${activeSideBar ? 288 : 0}px)`, minWidth: 0 }} >
                <div>
                  <Home_menu />
                  {activeMenu === 4 && <Forces_menu />}
                  <div style={{ display: activeMenu === 1 ? 'block' : 'none' }}>
                    <Cam_menu />
                  </div>
                  <div style={{ display: activeMenu === 2 ? 'block' : 'none' }}>
                    {activeMenu === 2 && <Knowlage_menu />}
                  </div>
                  <div style={{ display: activeMenu === 3 ? 'block' : 'none' }}>
                    <Interaction_menu />
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      </BrowserRouter>
    </div>
  );
};

export default MainPage;
