import React from 'react';
import { NodeGraph } from '../components';
import { useStateContext } from '../contexts/ContextProvider';
export default function Knowlage_menu() {
  const { activeSideBar } = useStateContext();
  return <div style={{ width: `calc(100vw - ${activeSideBar ? 288 : 0}px)`, height: 'calc(100vh - 140px)', overflow: 'hidden' }}><NodeGraph /></div>;
}
