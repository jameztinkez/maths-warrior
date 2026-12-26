# To do

Ticked levels are in the game.

## First: is the prototype any good?

- [ ] Play it with someone new to this maths and watch where they get stuck
- [ ] Decide whether the extra points really pull people from dragging to solving

## Better learning

- [ ] When someone picks a wrong formula, fly that path in 3D so they can see what it does

## Future levels, from easy to hard

Each branch is a ladder: every level leans on the one before it. The stars show roughly how hard
the maths is.

- ★ times, divide and simple formulas
- ★★ rearranging, squares and square roots
- ★★★ sin, cos, logs and two equations at once
- ★★★★ calculus and vectors
- ★★★★★ university maths

### Motion (carries on from the first three levels)

- [x] ★ **Steady cruise:** arrive on time at a constant speed. `d = v t`
- [x] ★★ **Rolling start:** the car is already moving when it speeds up. `d = u t + ½ a t²`
- [x] ★★ **Emergency stop:** brake just before the edge of the desk. `v² = u² + 2 a d`
- [x] ★★★ **Aim by angle:** set a speed and an angle instead of two speeds. `vₓ = v cos θ`, `v_y = v sin θ`
- [x] ★★★ **Longest throw:** find the angle that goes furthest. `d = v² sin(2θ) ÷ g`
- [x] ★★★★ **Crosswind:** the wind pushes sideways, so aim off in 3D. `r = v t + ½ a t²`, with r, v and a as vectors
- [x] ★★★★★ **Thick air:** air slows the ball, so its speed fades. `v = v₀ e^(−k t)`

### Space

- [x] ★★ **Weigh the planet:** drop a ball and work out gravity from the fall. `g = 2 h ÷ t²`
- [x] ★★ **How gravity fades:** hover further and further out. `g = G M ÷ r²`
- [x] ★★★ **First orbit:** go fast enough to keep missing the ground. `v = √(G M ÷ r)`
- [x] ★★★ **Meet the station:** match how long two orbits take. `T² = 4π² r³ ÷ (G M)`
- [x] ★★★ **Escape:** leave and never fall back. `v = √(2 G M ÷ r)`
- [x] ★★★★ **Change orbit:** two burns to climb from one circle to another. `v² = G M (2 ÷ r − 1 ÷ a)`
- [x] ★★★★ **Slingshot:** steal speed from a moving planet. At best, `v_out = v_in + 2 u`

### Waves

- [x] ★★ **Beat the tide:** link speed, frequency and wavelength. `v = f λ`
- [x] ★★★ **Head start:** slide a wave along to begin in the right place. `z = A sin(360° x ÷ λ + φ)`
- [x] ★★★ **Corkscrew:** sine one way and cosine the other. `y = A cos θ`, `z = A sin θ`
- [x] ★★★ **Cancel it out:** add two waves to make a calm path. `z = A₁ sin(…) + A₂ sin(…)`
- [x] ★★★★ **Fading swing:** a wave that dies away. `z = A e^(−k x) sin(360° x ÷ λ)`
- [x] ★★★★★ **Build any shape:** stack sine waves into a square path. `z = sin x + ⅓ sin 3x + ⅕ sin 5x + …`

### Chance (statistics and probability)

- [x] ★ **Fair spinner:** pick the spinner most likely to win. `P = wins ÷ all outcomes`
- [x] ★ **Balance point:** move the target to the average landing spot. `mean = total ÷ how many`
- [x] ★★ **Two in a row:** chances multiply. `P(A and B) = P(A) × P(B)`, when one doesn't affect the other
- [x] ★★ **At least one:** how many throws until a hit is likely? `P = 1 − (1 − p)ⁿ`
- [x] ★★★ **Peg board:** drop hundreds of balls, predict a bin and watch the bell curve build. `P(k) = C(n, k) pᵏ (1 − p)ⁿ⁻ᵏ`
- [x] ★★★ **Wide or narrow:** change the pegs to set the spread. `σ = √(n p (1 − p))`
- [x] ★★★★ **Change your mind:** a clue arrives, so update the odds. `P(A|B) = P(B|A) P(A) ÷ P(B)`
- [x] ★★★★★ **How sure are you?** Find the target from a few noisy throws. `mean ± 1.96 σ ÷ √n`

### Flow

- [x] ★ **Fill the tank:** fill it to the line in time. `volume = flow × time`
- [x] ★★ **Under pressure:** how deep can the submarine go? `P = ρ g h`
- [x] ★★ **Squeeze:** narrow the pipe to speed the water up. `A₁ v₁ = A₂ v₂`
- [x] ★★★ **Fountain:** a hole in the tank makes a jet, then use the throw formulas. `v = √(2 g h)`
- [x] ★★★★ **Wing lift:** faster flow means lower pressure. `P + ½ ρ v² + ρ g h` stays the same
- [x] ★★★★ **Thin pipes:** halve the width and the flow drops 16 times. `Q = π r⁴ ΔP ÷ (8 μ L)`

### Electricity

- [x] ★ **Light the bulb:** choose the voltage. `V = I R`
- [x] ★ **Don't blow the fuse:** keep the power safe. `P = I V`
- [x] ★★ **One path or two:** join resistors. `R = R₁ + R₂` and `1 ÷ R = 1 ÷ R₁ + 1 ÷ R₂`
- [x] ★★★ **Junctions:** solve a circuit with two loops. Currents in = currents out, and each loop adds to 0
- [x] ★★★★ **Charge up:** open the gate when the capacitor reaches the mark. `V = V₀ (1 − e^(−t ÷ (R C)))`
- [x] ★★★★★ **Tune the radio:** match the frequency. `f = 1 ÷ (2π √(L C))`

### Pure maths (solve the equation, then watch it drawn)

- [x] ★ **Undo it:** one step at a time. `3x + 4 = 19`
- [x] ★★ **Straight lines:** aim a laser through two gates. `y = m x + c`
- [x] ★★ **Where they cross:** two lines, one meeting point. Simultaneous equations
- [x] ★★ **Shortcut:** the distance straight through the air. `d = √(x² + y² + z²)`
- [x] ★★★ **Two ways to land:** `x = (−b ± √(b² − 4 a c)) ÷ (2 a)`
- [x] ★★★ **Growing fast:** doubling, and logs to undo it. `N = N₀ 2ᵗ`, so `t = log₂(N ÷ N₀)`
- [x] ★★★★ **How steep?** Leave the curve at the right angle. The derivative: `d/dx xⁿ = n xⁿ⁻¹`
- [x] ★★★★ **Highest point:** where the slope is zero. Solve `f′(x) = 0`
- [x] ★★★★ **Paint the area:** cover the space under a curve. `∫ xⁿ dx = xⁿ⁺¹ ÷ (n + 1) + c`, when n isn't −1
- [x] ★★★★ **Turn the ship:** rotate and stretch with a matrix. `x′ = x cos θ − y sin θ`, `y′ = x sin θ + y cos θ`
- [x] ★★★★★ **Spinning numbers:** turning is multiplying. `e^(iθ) = cos θ + i sin θ`
- [x] ★★★★★ **Follow the rule:** steer using only how things change. `dy/dt = −k y`

### Machines (cranes, boats and engines)

- [x] ★ **Balance the crane:** put the counterweight in the right place. `W = C c ÷ d`
- [x] ★★ **Load the boat:** fill it to the painted line without sinking it. `d = (M + m) ÷ (ρ L w)`
- [x] ★★ **Change gear:** trade speed for turning force. `n₂ = n₁ A ÷ B`, `T₂ = T₁ B ÷ A`
- [x] ★★ **Push the piston:** how wide must it be? `F = P π b² ÷ 4`
- [x] ★★★ **Marble coaster:** fire a ball bearing round a loop so it stops at the flag. `E = F p`, `D = (E − m g h) ÷ f`
- [x] ★★★ **Reach out:** lower a crane's arm as far as it dares. `d = L cos θ`, `W = C c ÷ d`
- [x] ★★★ **Squeeze the fuel:** the compression ratio. `r = (V + c) ÷ c`
- [x] ★★★★ **Don't capsize:** stack cargo high without rolling over. `G = (M k + m h) ÷ (M + m)`, `K = d ÷ 2 + w² ÷ (12 d)`
- [x] ★★★★ **Turn the crank:** round and round becomes up and down. `y = r cos θ + √(l² − (r sin θ)²)`
- [x] ★★★★ **Build an engine:** choose the bore and stroke for the power you need. `P = p V n ÷ 120000`

### Big systems (ideas for the next branch)

Real things where several formulas pull against each other.

- [ ] ★★ **Lorry on a bridge:** how much does each end carry as it drives across? `R = W x ÷ L`
- [ ] ★★ **Warm house:** match the heater to the heat leaking out. `Q = U A ΔT`
- [ ] ★★★ **Suspension bridge:** hang the cable in the right curve. `y = w x² ÷ (2 T)`
- [ ] ★★★ **Wind farm:** size the blades to power a town. `P = ½ ρ A v³ C`
- [ ] ★★★ **Banked bend:** tilt a race track so cars don't slide. `sin θ ÷ cos θ = v² ÷ (g r)`
- [ ] ★★★ **Hold back the dam:** the push grows with the depth squared. `F = ½ ρ g w h²`
- [ ] ★★★★ **Find me:** GPS works out where you are from the distance to each satellite. `d² = (x − a)² + (y − b)²`
- [ ] ★★★★ **Earthquake tower:** keep a building's sway away from the shaking. `f = √(k ÷ m) ÷ (2π)`
- [ ] ★★★★ **Stop the outbreak:** how many people need a vaccine? `p = 1 − 1 ÷ R`
- [ ] ★★★★ **Rocket stages:** drop the empty tanks on the way up. `Δv = u ln(M ÷ m)`
- [ ] ★★★★★ **Self-driving car:** steer back to the line without wobbling. `s = −a x − b v`

### Boss levels (mix the branches)

- [x] ★★★ **Fountain throw:** tank depth sets the speed, then land the jet. Flow and Motion
- [x] ★★★★ **Railgun:** charge up, release at the right moment and hit the target. Electricity and Motion
- [x] ★★★★ **Windy throws:** the wind is random, so choose the aim that wins most often. Chance and Motion
- [x] ★★★★★ **Moon landing:** orbit, burn, fall and touch down gently. Space, Motion and calculus

### Good ones to build first

Rolling start, Aim by angle and Corkscrew reuse scenes we already have. After those, First orbit and
Peg board each open up a new kind of level.

## Links between branches

- [ ] Flow and Electricity meet: water through a narrow pipe (Thin pipes) works like current through a resistor (Light the bulb)
- [ ] Waves and Electricity meet: a bouncing spring and an oscillating circuit (Tune the radio) share an equation
- [ ] Chance and Waves meet: noisy measurements around a curve
