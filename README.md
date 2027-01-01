# VOLTERRA 3D

[**Launch the live lab**](https://volterra-3-d.vercel.app/) · [Try Circuit Lab](https://volterra-3-d.vercel.app/#circuit-lab) · [Contribute](CONTRIBUTING.md) · [Report a bug](https://github.com/ASHISHisnotaCODER/VOLTERRA-3D/issues/new/choose)

Explore a 3D power grid, simulate a substation fault, or wire a circuit and watch the meters respond. VOLTERRA runs in your browser without an account, API key or physical equipment.

**First experiment** — Open Circuit Lab and double R1 from 1 kΩ to 2 kΩ. At 12 V, the current drops from 12 mA to 6 mA. Switch to **3D Board** to see the same circuit assembled.

Built with Next.js, React, TypeScript, Three.js and Zustand.

![Command Centre](docs/command-centre.png)

## Try it

Use Node.js 22 or 24 and npm. Run these commands in the project root.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). For a production server, run `npm run build` then `npm start`. Enable WebGL 2 and hardware acceleration for the 3D experience. The graphical interface falls back to selectable equipment controls when WebGL is unavailable.

1. Choose **Launch Engineering Demo** for a ten-stage, 90-second walkthrough. Pause freezes the clock and captions. Skip advances a stage. Explore leaves the current experiment open.
2. Drag to orbit, right-drag to pan and scroll or pinch to zoom. Pick a model or label to inspect it. Open **Isometric** to change projection angle or save a camera position. The camera icon saves the rendered scene as a PNG.
3. In **Substation Simulator**, try the virtual isolator interlock, inject a fault, view the single-line diagram, and check **SCADA Monitoring** for the trip. These controls are exclusively for an educational model. They provide no instructions for operating physical equipment.
4. In **Scenario Library**, compare a preset against current conditions, save a local snapshot, try a scored challenge, download the grid history or print the view. Presets, snapshots and challenges begin new runs. Export a run before resetting it.
5. In the command centre, open **Historical trends** and use the chart title to change metrics. Use the separate interval selector for 1, 5 or 15 minutes. Hover for readings.

The menu at the top left includes the laboratories, engineering worksheets, SCADA, profile and project case study. VOLT AI is a local keyword and rule-based guide.

## Keyboard shortcuts

### Playback and navigation

| Key | Action |
| --- | --- |
| Space | Pause or resume the simulation |
| Home | Return to the Command Centre |
| ? | Open Settings |
| Escape | Close overlays, leave the expanded view and clear the selection |

When an input, text area, button or select has focus, it takes priority
over Space, Home and ?. Escape still closes overlays.

### 3D camera

Tab to a camera button and press Enter or Space to activate it. Use
**Zoom in**, **Zoom out** or **Reset camera**. Open **Isometric** or
**Top view** to switch views or save a camera position. **Recall camera**
appears after you save one. Escape closes the view menu.

### Circuit Lab editing

| Key | Action |
| --- | --- |
| Enter | Select a focused part or connect a focused terminal |
| R | Rotate the selected part a quarter turn, except Ground |
| Delete | Remove the selected part |
| Ctrl+Z or Cmd+Z | Undo an edit |
| Escape | Cancel wiring and return to the selection tool |

The editor ignores these window shortcuts while you edit an input,
text area or select. Use the toolbar's Redo button to restore an edit.

## Circuit Lab

Open **Circuit Lab** or use [the direct route](http://localhost:3000/#circuit-lab). Choose one of six experiments in the schematic toolbar. In the initial 12 V circuit, changing R1 from 1,000 Ω to 2,000 Ω halves the ammeter reading from 12 mA to 6 mA. See the [worked Ohm’s law examples](docs/engineering.md#worked-examples-ohms-law) for current and resistor-power calculations.

![Schematic and component inspector](docs/circuit-lab.png)

- Click a part in the library or drag it into the drawing. Click two terminals to make a connection. Click a wire to remove it. Wires meet electrically at connected terminals. Crossings do not create junctions.
- Select a symbol to edit its value. See [Circuit Lab editing](#circuit-lab-editing) for shortcuts. Scroll to zoom, drag the background to pan, or use the fit control.
- **3D Board** shows the same parts and electrical state. Drag to orbit, scroll to zoom, and pick a part to inspect its measurements. The expand button on the package opens a larger view with credits. Systems without WebGL 2 show static package renders of representative values and a fixed board layout.
- Board traces follow schematic routes. The teaching layout does not check physical clearances, copper routing, insulation, component ratings, or manufacturing rules. The resistor uses four color bands for positive values expressible with two significant digits and a supported multiplier. The gold band is illustrative. The solver uses the entered resistance exactly.

![Assembled board](docs/board.png)

The DIN 0207 resistor, radial electrolytic capacitor, DO-41 diode and 6 mm tactile switch use tessellated KiCad STEP files. See [sources and adaptation notes](scene/packages/ATTRIBUTION.md) and [license](scene/packages/LICENSE.md). The toroidal inductor, reference terminal and three instruments use original geometry. The large equipment and vehicles are illustrative assemblies.

## Standalone Chrome build

Run `npm run offline` after installing dependencies. The command writes `VOLTERRA-3D.html` (overview) and `VOLTERRA-Lime.html` (Circuit Lab) one directory above the project. Both include the full application, fonts, package data, fallback renders and third-party notices. Open the HTML in Chrome with JavaScript enabled. Local preferences depend on browser storage permissions.

## Why this project matters

The same breaker state drives the switch position, feeder illumination, receiving voltage, demand, event log and diagram. Engineers can follow a cause across views and compare the result with equations. A two-bus AC calculation, battery energy integral, longitudinal vehicle dynamics, relay curves and a modified nodal circuit solver make different modeling assumptions explicit. [Engineering methodology](docs/engineering.md) describes the units, assumptions, and limits.

## Architecture

```mermaid
flowchart LR
  Inputs[Controls / presets / demo] --> Store[Zustand simulation store]
  Timer[Fixed time steps] --> Store
  Store --> Models[Grid / storage / EV / drives]
  Models --> Readings[Telemetry and history]
  Readings --> SCADA[SCADA / trends / export]
  Readings --> View[Three.js active scene]
  Store --> View
  Store --> Protection[Interlocks and alarm rules]
  Protection --> SCADA
  Store <--> Persistence[Local snapshots]
  Workbench[Independent workbenches] --> Solvers[MNA / converter / calculators]
```

| Location | Responsibility |
| --- | --- |
| app | App Router entry, navigation, guided tour and responsive styling |
| components | Dashboard, SVG plots, equipment controls, workbenches and profile |
| models/physics.ts | Pure engineering calculations and energy updates |
| models/store.ts | Time, switching, alarm lifecycle, scenarios and 901-point buffer |
| models/circuit.ts | Node merging, pivoted DC solve, series experiments |
| models/board.ts | Experiment layout, terminal orientation, reference labels and wire routing |
| scene/hardware.ts | Package geometry, board surface, instrument displays and orbit controls |
| models/equations.ts | Calculators, converter samples and relay characteristics |
| scene | Procedural geometry, instancing, lighting, picking and camera lifecycle |
| tests | Model, integration and browser checks |

The renderer is dynamically imported. Only the selected scene is constructed. Repeated components are instanced per asset so raycasting preserves equipment identity. Static shadow maps, bounded pixel ratios and simpler software lighting limit GPU demand. Models are small and synchronous. A worker would be appropriate if network size or solver complexity grows.

## Quality checks

```sh
npm test
npm run check
npm run build
npm start
# In a second terminal with Chromium installed
CHROME=/usr/bin/chromium npm run browser
CHROME=/usr/bin/chromium node tests/live-regions.mjs
CHROME=/usr/bin/chromium node tests/webgl.mjs
CHROME=/usr/bin/chromium node tests/lab.mjs
NOGL=1 CHROME=/usr/bin/chromium node tests/lab.mjs
```

The browser suite defaults to localhost:3000. Set URL to test a different local origin. It explicitly disables WebGL to exercise the fallback, navigation, input paths, alarm acknowledgement, demo controls and responsive width checks. The separate WebGL script checks the city and substation asset groups and reports initial frame submissions. It permits Chromium software rendering on machines without a GPU. Set CAPTURE to a PNG file path to capture the dashboard. Scripts use Playwright Core and do not download a browser. Hardware performance varies. No frame-rate guarantee is implied.

## Profile and deployment

- **About Engineer → Edit profile** stores details on this browser. Photo and PDF uploads are limited to 1.4 MB each. Clear site data to remove local edits, preferences and snapshots.
- For the version recruiters will see, edit [models/profile.ts](models/profile.ts), put your approved photo and résumé in `public/`, and use paths such as `/portrait.jpg` and `/resume.pdf`. Use full HTTPS profile URLs. Local edits override public defaults. Check the deployed profile in a fresh browser. Include only information you want to publish.
- Commit the project source, lockfile and public assets to a GitHub repository. Import that repository into Vercel using this folder as the root. [vercel.json](vercel.json) sets the Next.js framework, install command and production build. No secrets are required. Verify WebGL, controls, keyboard access and downloads on the preview before sharing.

## Scope

This is a simulated teaching platform. It has no industrial control connection or accredited validation. The city is a compact representation of a single aggregate feeder. Machines share stylized geometry, converters use simplified electrical schematics, and the protection and battery models are approximations. The simulation has no server history or multi-user accounts. See [model limits](docs/engineering.md) before interpreting results.

## Join the project

Help test keyboard navigation, add a circuit regression test or explain a model assumption. The [contributor guide](CONTRIBUTING.md) maps these tasks to files and walks through your first pull request. Please follow our [code of conduct](CODE_OF_CONDUCT.md) and report vulnerabilities [privately](SECURITY.md).

## License

Original project code and documentation are available under the [MIT License](LICENSE). Third-party dependencies and assets retain their own licenses. KiCad-derived meshes are covered by [CC BY-SA 4.0 with the KiCad library exception](scene/packages/LICENSE.md). See the [asset credits](scene/packages/ATTRIBUTION.md).
