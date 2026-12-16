import { ProjectProvider } from './projects/ProjectProvider';
import logo from './logo.svg';
import './App.css';
import MainPage from './MainPage/MainPage.jsx';

function App() {
  return (
    <div className="App">
      <div>     
         <ProjectProvider><MainPage/></ProjectProvider>
      </div>
    </div>
  );
}

export default App;
