# Contributing to VOLTERRA 3D

You can help without writing code. Try the [live lab](https://volterra-3-d.vercel.app/) and [report a reproducible problem](https://github.com/ASHISHisnotaCODER/VOLTERRA-3D/issues/new/choose). Search existing issues first. For a new lab or model change, discuss the learning goal and expected behavior before starting a large implementation.

## Three ways to start

- **Documentation** — Work through one calculation in [engineering notes](docs/engineering.md). Add missing units or a worked example that another student can reproduce.
- **Accessibility** — Navigate Circuit Lab using only the keyboard. Record where focus becomes hard to follow and include the browser and viewport. UI components live in `components/`.
- **Simulation** — Check a circuit in `models/circuit.ts` against a hand calculation. Add a regression case in `tests/engine.test.ts` with inputs, expected units and a justified tolerance. See `models/board.ts` and `tests/board.test.ts` for layout behavior.

## Run your fork

[Fork the repository](https://github.com/ASHISHisnotaCODER/VOLTERRA-3D/fork). Use Node.js 22 or 24 with npm. Replace YOUR-USERNAME with your GitHub handle.

```sh
git clone https://github.com/YOUR-USERNAME/VOLTERRA-3D.git
cd VOLTERRA-3D
git switch -c improve-lab
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). No credentials are required.

## Check and submit

1. Keep changes focused. Follow the surrounding TypeScript style. Document new physical assumptions in the engineering notes. Keep experiments simulated and independent of real equipment.
2. For documentation changes, check links and examples. For code changes, stop the dev server and run `npm test`, `npm run check` and `npm run build`. For UI changes, follow the [README](README.md) browser commands and check both WebGL and fallback views.
3. Review `git diff`, stage only relevant files with `git add <path>`, then run `git diff --cached --check`. Exclude secrets, local profiles and generated builds.
4. Run `git commit -m "Describe your change"` and `git push -u origin improve-lab`. Open a pull request targeting upstream `main`. Link the issue, explain your tests and include screenshots for visual changes.

By submitting original work you agree to license it under [MIT](LICENSE). Include source, author, license and modifications for third-party material. Preserve [KiCad attribution](scene/packages/ATTRIBUTION.md).

Follow the [code of conduct](CODE_OF_CONDUCT.md). Use the [security policy](SECURITY.md) for vulnerabilities.
