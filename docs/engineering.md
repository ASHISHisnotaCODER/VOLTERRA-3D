# Model reference

VOLTERRA 3D uses a synthetic network for interactive education. Values and component ratings are illustrative. Use validated engineering tools and suitable professional review for real installations. Nothing in this project connects to a physical system.

## State, time and sampling

The simulation starts at noon. A 250 ms timer advances logical time at the selected rate in steps no larger than 250 ms. Timer throttling, especially on background tabs and software graphics, can slow perceived progress. Inputs are allowed while paused. A reset restores the baseline and clears alarms, speed overrides and history.

The dashboard starts with 15 minutes of modeled prehistory. It evaluates the present parameters against deterministic harmonics at earlier times. This is synthetic context, including a linear backcast of cumulative energy relative to session zero. Only forward simulation integrates storage and EV state. Rolling traces retain 901 one-second samples. Fast playback can skip intermediate visual frames. Energy bars integrate demand over equal bins in the selected interval. In the CSV, t is simulated seconds from noon, energy is session MWh, line and load are percentages, and rpm is machine speed. A snapshot preserves parameters and clock. It does not preserve earlier events, the circuit board or individual worksheet inputs.

## Balanced AC feeder

| Element | Teaching value |
| --- | --- |
| Source | 132 kV line to line, 50 Hz |
| Series line per phase | 3.2 + j6.8 Ω, multiplied by the impedance control |
| Transformer | Ideal 132/33 kV, 150 MVA |
| Thermal line limit | 650 A |
| Base loads | Industrial 62 MW, residential 50 MW, aggregate EV 5 MW |
| Initial load displacement factor | 0.94 lagging |
| Shunt compensation | 8 MVAr at the load bus |
| Thermal generation schedule | 76 MW before deterministic modulation |

The generator and load controls set schedules. A bounded sum of sinusoids produces time variation. Generation follows a delayed schedule. The upstream balancing connection makes it possible to study a deficit without pretending that the three source technologies are the only supply.

Let P be three-phase receiving load in MW and Q its MVAr. For load factor pf and capacitor injection C, Q = P tan(acos(pf)) − C. S = √(P² + Q²) in MVA. For source magnitude E in kV, set A = E² − 2(RP + XQ). The high-voltage solution is

```text
V² = (A + √(A² − 4(R² + X²)S²)) / 2
I  = 1000 S / (√3 V)                   amperes
Ploss = 3 R (I / 1000)²                MW
Vbus = V / 4                            kV
```

This is the magnitude solution of a balanced constant-PQ two-bus system without shunt line admittance. A negative discriminant lies outside the valid high-voltage region. The implementation clips the square root and floors voltage to keep the display finite. Extreme combinations are illustrative only. Transformer MVA and line current are independent constraints. Opening the aggregate feeder removes downstream demand, current and supplied bus voltage. Nameplate equipment and on-site EV experiments do not add separate loads to the aggregate.

The signed surplus is thermal plus renewables plus storage discharge minus charging, served demand and copper losses. Positive exchange means utility import. The island mode suppresses exchange. Its remaining residual drives a synthetic frequency indicator, with a bounded 0.045 Hz/MW island correction and small schedule deviations. It does not solve inertia, frequency control, voltage collapse, or unserved energy dynamically. The health score subtracts penalties for loading, temperature, voltage and supply interruption. The transformer temperature proxy is 26 + 55 × (S / 150)^1.7 °C. Review thresholds in models/store.ts.

## Renewable generation and storage

- PV power is irradiance in W/m² times area in m² times 0.215 times a temperature correction of 1 − 0.004(T − 25). A clipped cosine represents a compressed 600-second day when enabled.
- The 32 MW wind farm uses a cut-in of 3 m/s, cubic interpolation to 12 m/s, rated output up to 25 m/s and shutdown at 25 m/s. This is a normalized aggregate curve. Wake interactions and turbine pitch are omitted.
- The storage controller caps signed MW at its configured power limit. Automatic dispatch targets the residual balance. Over Δt seconds the stored MWh change by −P Δt / (3600 η) on discharge and −P η Δt / 3600 during charging, with η = 0.94 each way. Charge is clipped to the usable interval at each step. Energy integration at an endpoint can differ by part of one step.
- Avoided emissions are an indicative generation rate times an assumed 0.42 tonnes of CO₂ per MWh. This excludes lifecycle effects and local generation factors.

## Electric vehicle

A lumped mass of 1,750 kg plus payload accelerates according to net force divided by mass. Mode-dependent wheel thrust is limited to 135 kW. Drag uses 0.39 v² N, rolling resistance is 0.012 mg and slope force uses the small-gradient approximation. Wheel radius is 0.32 m with a 9:1 reduction. The speed control sets the instantaneous speed. Brake demand overrides the accelerator. Mechanical braking can exceed electrical recovery. Regeneration is limited to 75 kW at 72% recovery and turns off at full charge.

Pack voltage varies linearly from 330 to 410 V. Positive pack current means discharge. Auxiliary loads depend on ambient temperature. The lumped heat balance uses 0.04 Ω resistance, 100 W/K cooling and 250 kJ/K heat capacity. Range uses instantaneous specific consumption with a floor, or a nominal 180 Wh/km when stopped, charging or recovering energy. The cell display applies deterministic offsets to pack state and a balancing toggle removes those offsets. It is a visual teaching approximation.

Charger input power times efficiency gives the pack rate. Above 80% charge, power tapers linearly to 20% of its previous value at full charge. Time-to-full integrates the reciprocal rate, including the logarithmic taper. Cost assumes $0.18 per input kWh. The EV and stationary battery are separate stores.

## Machines and conversion

Machine controls describe steady operating points. Field speed is 120 f / poles in rpm. The induction model uses linear torque-slip scaling with inverse squared flux, capped at stall. V/f operation limits terminal voltage at the configured supply. Synchronous machines use zero slip. DC and brushless drives use a simplified duty-scaled back-EMF relation. Shaft kW equals torque times angular speed divided by 1,000. The alternator reverses input and output roles. The loss proxy combines a voltage-squared and torque-squared term. The transformer demonstration uses a fixed 4:1 ratio and a load-scaled 25 kW basis. Shared machine geometry shows operation schematically. Curves sweep load and the time trace samples calculated speeds. Magnetic arrows and rotors run at reduced visual speed.

Power electronics uses ideal diode rectification, ideal buck, boost and inverting buck-boost gains, or sampled sinusoidal carrier comparisons. Three-phase output is the difference between two legs displaced by 120°. Inverter averages represent full cycles. The reported ideal efficiency excludes all switching and conduction losses. Buck ripple comes from the triangular inductor-current estimate. Boost ripple uses capacitor discharge during the on interval. Rectifier output is unfiltered with an independent reservoir ripple estimate. These are functional block diagrams and teaching waveforms. High-frequency PWM can alias on the finite plot grid.

## Protection

Injected line faults select a representative nominal current and relay element. For the four short circuits the equivalent source impedance is calibrated to that current at 132 kV and then combined with the chosen series impedance magnitude. Overload and voltage events use illustrative current readings. These injections latch the virtual breaker immediately. A cleared fault and a closed isolator are prerequisites for a virtual reclose. Manual parameter excursions create SCADA events separately from deliberate fault injections.

Overcurrent and residual-current tests use t = 0.14 TMS / (M^0.02 − 1), with M the tested-to-pickup ratio above one. The other demonstration elements use a fixed delay. Low impedance and underfrequency invert the pickup comparison. A secondary injection logs the calculated time and applies its result immediately. No sequence network, CT saturation, real-time relay coordination or certification is modeled.

## Circuit analysis

The Circuit Lab uses the same circuit graph for the schematic, instrument displays and board. The default series ammeter has zero model resistance. Nodes connect through explicit links or a shared reference. Visual crossings are independent. Wire endpoints form equivalence classes. The ground class is the reference. Modified nodal analysis adds current unknowns for voltage sources, ammeters and steady-state inductors. Capacitors and ideal voltmeters draw no DC current. Closed switches use 10 μΩ. The piecewise diode has a 0.7 V knee, a small conducting resistance and tiny off conductance. Pivoted elimination detects singular systems. Unsupported floating nodes, conflicting source loops and nonconvergent diode states produce messages.

For a single series R–C or R–L branch driven by a DC step with zero initial energy, the waveform is the final value multiplied by 1 − exp(−t/τ), with τ = RC or L/R. C is entered in μF and L in mH. Other circuits receive DC analysis only. The board is designed for small teaching networks.

### Worked examples: Ohm's law

These are simulated classroom examples. In Circuit Lab, choose **Ohm’s law**, reset the experiment, and select the resistor R1. The DC source V1 is 12 V. The DC operating point panel shows Supply, Current, Power and Equivalent R; the ideal ammeter adds no model resistance.

**Example 1 — R1 = 1 kΩ (1,000 Ω)**

- Current: I = V / R = 12 V / 1,000 Ω = 0.012 A = 12 mA.
- Resistor power: P = V × I = 12 V × 0.012 A = 0.144 W = 144 mW.
- The panel reads 12 V, 12 mA, 144 mW and 1 kΩ.

**Example 2 — R1 = 2 kΩ (2,000 Ω)**

Change the selected resistor's Component value to 2000 Ω in the Inspector; keep V1 at 12 V.

- Current: I = V / R = 12 V / 2,000 Ω = 0.006 A = 6 mA.
- Resistor power: P = V × I = 12 V × 0.006 A = 0.072 W = 72 mW.
- The panel reads 12 V, 6 mA, 72 mW and 2 kΩ.

At fixed voltage, doubling the resistance halves both the current and the resistor power. In these ideal circuits the source supplies exactly the power dissipated by R1.

## Evaluation

Tests check conservation against a separate AC identity, integration limits, regenerative braking, switching invariants, motor speeds, converter gains, alarm transitions, validation and known circuit solutions. Scores are measured progress from baseline toward the stated challenge threshold, clamped between 0 and 100. The diagnosis task uses an exact categorical match. These checks establish internal consistency for the cases covered.

## Verification notes

The checked production build passed 15 Node tests and the browser navigation suite with viewport checks at 1440, 1024, 820, 390 and 360 pixels. A separate Chromium WebGL run verified eight city labels and the transition to 13 substation equipment groups. Desktop, mobile and substation renders were inspected visually. The WebGL test measured approximately one initial frame submission per second over its first ten frames on the two-vCPU Cloud computer using software graphics. That measurement includes startup overhead. Use hardware acceleration for interaction. The 30–60 FPS target has not been validated on a physical laptop. The tests do not exhaustively cover every model setting, graphics driver or full-duration guided run.
