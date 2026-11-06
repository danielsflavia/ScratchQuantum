# Build Vault Cracker yourself

You can make this game in Scratch. The quantum part is just **one block**. Everything else is regular Scratch.

## The Vault Cracker blocks (Extensions > Vault Cracker)

| Block | What it does |
|---|---|
| `make a new vault with (4) switches` | Picks a secret code. Each switch is either in the code or not. |
| `is switch (1) in the code? (classical test)` | The **regular** way. Tests ONE switch. It counts as one try. |
| `quantum scan the vault` | The **quantum** way. Sends the whole vault to a real quantum simulator (Qiskit Aer). |
| `did the quantum scan find switch (1)?` | After a scan, tells you whether switch 1 is in the code. |
| `quantum server not reachable?` | True if the quantum server is not running. |
| `robot message (1) with number (0)` | Optional. The text Qubit the robot says. |

## Recipe

1. **Make a vault.** `make a new vault with (4) switches`.
2. **Draw switches.** Make one sprite per switch with 3 costumes: `off` (grey ?), `yes` (green check), `no` (red X).
3. **Regular way.** In `when this sprite clicked` for Switch 1:
   - `change tries by 1`
   - `if <is switch (1) in the code?> then switch costume to yes, else switch costume to no`
   - Do the same for the other switches. How many tries did you need?
4. **Quantum way.** Make a button sprite. In `when this sprite clicked`:
   - `change tries by 1`
   - `quantum scan the vault`
   - for each switch sprite: `if <did the quantum scan find switch (1)?> then switch costume to yes, else no`
5. **Compare.** Try 3, 4, 5 and 6 switches. The regular way needs one try per switch. The quantum scan always needs one try.

## What the quantum computer is doing

A regular computer asks the vault one question per switch. The quantum computer puts **every switch in superposition** (all the possibilities at once), asks the vault **one** question, and the answer shows the whole code. This is called the Bernstein-Vazirani algorithm.
