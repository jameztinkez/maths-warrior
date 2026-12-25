# To do

Ideas for after the five-level prototype. Nothing here is started.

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

- [ ] ★ **Steady cruise:** arrive on time at a constant speed. `d = v t`
- [ ] ★★ **Rolling start:** the car is already moving when it speeds up. `d = u t + ½ a t²`
- [ ] ★★ **Emergency stop:** brake just before the edge of the desk. `v² = u² + 2 a d`
- [ ] ★★★ **Aim by angle:** set a speed and an angle instead of two speeds. `vₓ = v cos θ`, `v_y = v sin θ`
- [ ] ★★★ **Longest throw:** find the angle that goes furthest. `d = v² sin(2θ) ÷ g`
- [ ] ★★★★ **Crosswind:** the wind pushes sideways, so aim off in 3D. `r = v t + ½ a t²`, with r, v and a as vectors
- [ ] ★★★★★ **Thick air:** air slows the ball, so its speed fades. `v = v₀ e^(−k t)`

### Space

- [ ] ★★ **Weigh the planet:** drop a ball and work out gravity from the fall. `g = 2 h ÷ t²`
- [ ] ★★ **How gravity fades:** hover further and further out. `g = G M ÷ r²`
- [ ] ★★★ **First orbit:** go fast enough to keep missing the ground. `v = √(G M ÷ r)`
- [ ] ★★★ **Meet the station:** match how long two orbits take. `T² = 4π² r³ ÷ (G M)`
- [ ] ★★★ **Escape:** leave and never fall back. `v = √(2 G M ÷ r)`
- [ ] ★★★★ **Change orbit:** two burns to climb from one circle to another. `v² = G M (2 ÷ r − 1 ÷ a)`
- [ ] ★★★★★ **Slingshot:** steal speed from a moving planet. At best, `v_out = v_in + 2 u`

### Waves

- [ ] ★★ **Beat the tide:** link speed, frequency and wavelength. `v = f λ`
- [ ] ★★★ **Head start:** slide a wave along to begin in the right place. `z = A sin(360° x ÷ λ + φ)`
- [ ] ★★★ **Corkscrew:** sine one way and cosine the other. `y = A cos θ`, `z = A sin θ`
- [ ] ★★★ **Cancel it out:** add two waves to make a calm path. `z = A₁ sin(…) + A₂ sin(…)`
- [ ] ★★★★ **Fading swing:** a wave that dies away. `z = A e^(−k x) sin(360° x ÷ λ)`
- [ ] ★★★★★ **Build any shape:** stack sine waves into a square path. `z = sin x + ⅓ sin 3x + ⅕ sin 5x + …`

### Chance (statistics and probability)

- [ ] ★ **Fair spinner:** pick the spinner most likely to win. `P = wins ÷ all outcomes`
- [ ] ★ **Balance point:** move the target to the average landing spot. `mean = total ÷ how many`
- [ ] ★★ **Two in a row:** chances multiply. `P(A and B) = P(A) × P(B)`, when one doesn't affect the other
- [ ] ★★ **At least one:** how many throws until a hit is likely? `P = 1 − (1 − p)ⁿ`
- [ ] ★★★ **Peg board:** drop hundreds of balls, predict a bin and watch the bell curve build. `P(k) = C(n, k) pᵏ (1 − p)ⁿ⁻ᵏ`
- [ ] ★★★ **Wide or narrow:** change the pegs to set the spread. `σ = √(n p (1 − p))`
- [ ] ★★★★ **Change your mind:** a clue arrives, so update the odds. `P(A|B) = P(B|A) P(A) ÷ P(B)`
- [ ] ★★★★★ **How sure are you?** Find the target from a few noisy throws. `mean ± 1.96 σ ÷ √n`

### Flow

- [ ] ★ **Fill the tank:** fill it to the line in time. `volume = flow × time`
- [ ] ★★ **Under pressure:** how deep can the submarine go? `P = ρ g h`
- [ ] ★★ **Squeeze:** narrow the pipe to speed the water up. `A₁ v₁ = A₂ v₂`
- [ ] ★★★ **Fountain:** a hole in the tank makes a jet, then use the throw formulas. `v = √(2 g h)`
- [ ] ★★★★ **Wing lift:** faster flow means lower pressure. `P + ½ ρ v² + ρ g h` stays the same
- [ ] ★★★★ **Thin pipes:** halve the width and the flow drops 16 times. `Q = π r⁴ ΔP ÷ (8 μ L)`

### Electricity

- [ ] ★ **Light the bulb:** choose the voltage. `V = I R`
- [ ] ★ **Don't blow the fuse:** keep the power safe. `P = I V`
- [ ] ★★ **One path or two:** join resistors. `R = R₁ + R₂` and `1 ÷ R = 1 ÷ R₁ + 1 ÷ R₂`
- [ ] ★★★ **Junctions:** solve a circuit with two loops. Currents in = currents out, and each loop adds to 0
- [ ] ★★★★ **Charge up:** open the gate when the capacitor reaches the mark. `V = V₀ (1 − e^(−t ÷ (R C)))`
- [ ] ★★★★★ **Tune the radio:** match the frequency. `f = 1 ÷ (2π √(L C))`

### Pure maths (solve the equation, then watch it drawn)

- [ ] ★ **Undo it:** one step at a time. `3x + 4 = 19`
- [ ] ★★ **Straight lines:** aim a laser through two gates. `y = m x + c`
- [ ] ★★ **Where they cross:** two lines, one meeting point. Simultaneous equations
- [ ] ★★ **Shortcut:** the distance straight through the air. `d = √(x² + y² + z²)`
- [ ] ★★★ **Two ways to land:** `x = (−b ± √(b² − 4 a c)) ÷ (2 a)`
- [ ] ★★★ **Growing fast:** doubling, and logs to undo it. `N = N₀ 2ᵗ`, so `t = log₂(N ÷ N₀)`
- [ ] ★★★★ **How steep?** Leave the curve at the right angle. The derivative: `d/dx xⁿ = n xⁿ⁻¹`
- [ ] ★★★★ **Highest point:** where the slope is zero. Solve `f′(x) = 0`
- [ ] ★★★★ **Paint the area:** cover the space under a curve. `∫ xⁿ dx = xⁿ⁺¹ ÷ (n + 1) + c`, when n isn't −1
- [ ] ★★★★ **Turn the ship:** rotate and stretch with a matrix. `x′ = x cos θ − y sin θ`, `y′ = x sin θ + y cos θ`
- [ ] ★★★★★ **Spinning numbers:** turning is multiplying. `e^(iθ) = cos θ + i sin θ`
- [ ] ★★★★★ **Follow the rule:** steer using only how things change. `dy/dt = −k y`

### Boss levels (mix the branches)

- [ ] ★★★ **Fountain throw:** tank depth sets the speed, then land the jet. Flow and Motion
- [ ] ★★★★ **Railgun:** charge up, release at the right moment and hit the target. Electricity and Motion
- [ ] ★★★★ **Windy throws:** the wind is random, so choose the aim that wins most often. Chance and Motion
- [ ] ★★★★★ **Moon landing:** orbit, burn, fall and touch down gently. Space, Motion and calculus

### Good ones to build first

Rolling start, Aim by angle and Corkscrew reuse scenes we already have. After those, First orbit and
Peg board each open up a new kind of level.

## Links between branches

- [ ] Flow and Electricity meet: water through a narrow pipe (Thin pipes) works like current through a resistor (Light the bulb)
- [ ] Waves and Electricity meet: a bouncing spring and an oscillating circuit (Tune the radio) share an equation
- [ ] Chance and Waves meet: noisy measurements around a curve
