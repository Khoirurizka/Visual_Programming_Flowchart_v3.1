const { app, BrowserWindow, ipcMain } = require('electron');
const url = require('url');
const path = require('path');
const express = require('express');
const bodyParser = require('body-parser');
const { Console } = require('console');

let mainWindow;

require('@electron/remote/main').initialize()
function createMainWindow() {
  mainWindow = new BrowserWindow({
    title: 'Visual Graph Generaive Planner',
    width: 800,
    height: 450,
    // fullscreen: true,
    webPreferences: {
      nodeIntegration: true,
      enableRemoteModule: true,
      contextIsolation: false,
      webSecurity: false

      // preload: path.join(__dirname, 'renderer.js'),
    },
  });

  // Hide the application menu for this window.
  mainWindow.setMenu(null);

  // Open DevTools for debugging
  // mainWindow.webContents.openDevTools();

  // Set startUrl to localhost:3000
  const startUrl = 'http://localhost:3000';
  mainWindow.maximize();
  // mainWindow.loadFile('index.html');
  require('@electron/remote/main').enable(mainWindow.webContents)

  mainWindow.loadURL(startUrl);
}

// Listening for collecting local resource from local server endpoint
function setupExpressServer() {
  const server = express();
  server.use(bodyParser.json());

  //temporary
  server.post('/left_robot_capture', (req, res) => {
    // console.log('Received data:', req.body);
    mainWindow.webContents.send("left_robot_capture", req.body);

    res.json({ status: 'success', message: 'right_robot_capture data received successfully' });
  });
  server.post('/right_robot_capture', (req, res) => {
    // console.log('Received data:', req.body);
    mainWindow.webContents.send("right_robot_capture", req.body);

    res.json({ status: 'success', message: 'right_robot_capture data received successfully' });
  });
  server.post('/bev_driver_capture', (req, res) => {
    // console.log('Received data:', req.body);
    mainWindow.webContents.send("bev_driver_capture", req.body);

    res.json({ status: 'success', message: 'bev_driver_capture data received successfully' });
  });
  server.post('/third_person_camera_capture', (req, res) => {
    // console.log('Received data:', req.body);
    mainWindow.webContents.send("third_person_camera_capture", req.body);

    res.json({ status: 'success', message: 'third_person_camera_capture data received successfully' });
  });
  
  server.post('/update_graph', (req, res) => {
    console.log('Received data:', req.body.results_from_AI);
    mainWindow.webContents.send("update_graph", req.body.results_from_AI);

    res.json({ status: 'success', message: 'update_graph data received successfully' });
  });

  // Start the local endpoint on port 6000
  server.listen(6000, () => {
    console.log('Express server is running on http://localhost:6000');
  });
}

// from internal electron app
ipcMain.on('update_main_graph_and_chat_response_from_AI', (event, jsonData) => {
  // Send a message back to the renderer
  mainWindow.webContents.send("update_graph", jsonData);
  mainWindow.webContents.send("response_from_LLM", jsonData);
});
ipcMain.on('update_main_graph_from_AI', (event, jsonData) => {
  // Send a message back to the renderer
  mainWindow.webContents.send("update_graph", jsonData);
});

ipcMain.on('update_VLM_frame_from_AI', (event, frame) => {
  // Send a message back to the renderer
  mainWindow.webContents.send("VLM_capture", frame);
});

app.whenReady().then(() => {
  setupExpressServer();
  createMainWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    }
  })
})

app.on('before-quit', () => {
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
});