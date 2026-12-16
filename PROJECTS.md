# Vola project management and free flowchart editor

Install and run from this folder:

```bash
npm install --legacy-peer-deps
npm run vola:run
```

GoJS has been replaced with React Flow (@xyflow/react), an MIT licensed library. No Pro subscription is required. Preserve dependency license notices when distributing the app.

## Projects

- Enter a name and click New Project for an empty prompt history and flowchart.
- Click a project in the sidebar to restore its history, node positions, connections, and viewport.
- Edits save automatically to localStorage on this computer.
- Export Project downloads a `.vola.json` file containing the active project's history and graph.
- Import Project imports a backup as a separate project, preserving existing projects.
- Export backups before clearing application data or moving to another computer. Local saves are tied to the app's browser profile and origin.
- Switching or creating projects is disabled while a prompt is pending. A failed request adds a visible message and unlocks project controls; requests time out after two minutes.

## Flowchart

Generated backend nodeDataArray/linkDataArray payloads are converted automatically, preserving command, argument, category, color, and edge labels. A top-down layout is applied when positions are absent. Existing loc coordinates are respected.

Drag nodes, edit command and argument fields, connect handles, zoom, pan, use Fit View, and select nodes or edges then press Backspace to delete. Add Step inserts a process node. Changes are saved in the active project. These are local diagram edits; they are not sent back to the planner or executed on robots.

## Validation

```bash
CI=true npm test -- --watchAll=false --runInBand --runTestsByPath src/projects/ProjectProvider.test.jsx
GENERATE_SOURCEMAP=false npm run build
```

The original Create React App sample App.test.js is unrelated to the application and still expects a Learn React link. Use the focused project tests above.

Live robot execution, cameras, voice service and the external LLM backend require the original external services and were not integration tested here.

## Skills & Objects view

Node positions, pan, and zoom are saved automatically per project after movement ends and when leaving the tab. Returning to the tab or reopening Vola restores the latest view instead of fitting the graph again. Project exports and imports include this view. Projects without a saved view use the initial fitted layout.
