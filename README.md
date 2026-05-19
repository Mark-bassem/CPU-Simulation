# CPU Simulation (Assembly Playground)

A small, browser-based CPU simulator that lets you write a tiny assembly language, assemble it, and run it step-by-step.

You can view and use it by opening **`index.html`** in any modern browser.

---

## Features

- Minimal assembly language with labels
- Registers: **R0–R3**
- Memory model: **256 cells** (UI shows first 64)
- Instructions:
  - `MOV reg, val`
  - `LOAD reg, addr`
  - `STORE reg, addr`
  - `ADD reg1, reg2`
  - `SUB reg1, reg2`
  - `JMP label/num`
  - `JZ label/num` (jump if **ZF == 1**)
  - `OUT reg`
  - `HLT`
- Interactive UI:
  - Assemble / Run / Step / Reset
  - Inline editing of the first 64 memory cells
  - Built-in sample program

---

## How to Run

1. Open **`index.html`** in a browser.
2. Paste assembly code into the editor.
3. Click **Assemble**.
4. Click **Run** (continuous execution) or **Step** (single instruction).
5. Use **Reset** to clear CPU state.

> Tip: The simulator runs instructions at the speed selected by the **Speed** slider.

---

## Assembly Language Reference

### General syntax

- Lines are separated by newlines.
- Comments start with `;`.
- Labels are written as:
  - `loop:`
- Tokens can be separated by whitespace; commas `,` are supported between operands.

### Operands

- **Register**: one of `R0`, `R1`, `R2`, `R3`
- **Value**:
  - decimal integer (e.g. `5`, `-3`)
  - or a register (where the instruction supports it)
- **Address / jump target**:
  - a decimal integer (e.g. `12`)
  - or a label name

### Instructions

#### `MOV reg, val`

Copies an immediate value or label/register-resolved number into a register.

```asm
MOV R1, 5
MOV R2, 7
```

#### `LOAD reg, addr`

Loads from memory into a register.

```asm
LOAD R0, 10   ; R0 = MEM[10]
```

#### `STORE reg, addr`

Stores a register value into memory.

```asm
STORE R1, 0   ; MEM[0] = R1
```

#### `ADD reg1, reg2`

Adds `reg2` into `reg1`.

- Updates `ZF` to `1` if result is zero, otherwise `0`.

```asm
ADD R1, R2
```

#### `SUB reg1, reg2`

Subtracts `reg2` from `reg1`.

- Updates `ZF` to `1` if result is zero, otherwise `0`.

```asm
SUB R1, R2
```

#### `JMP label/num`

Unconditional jump.

```asm
JMP loop
JMP 12
```

#### `JZ label/num`

Jump if `ZF == 1`.

```asm
JZ end
JZ 20
```

#### `OUT reg`

Writes the current value of `reg` to the UI output panel.

```asm
OUT R1
```

#### `HLT`

Halts execution.

```asm
HLT
```

---

## Example Programs

### 1) Sum of 5 and 7

```asm
; Calculates 5+7 and stores the result in MEM[0]
MOV R1, 5
MOV R2, 7
ADD R1, R2
STORE R1, 0
OUT R1
HLT
```

### 2) Loop until zero (demonstrates labels + JZ)

```asm
; Decrement R0 down to 0, output when finished
MOV R0, 5
loop:
  JZ done
  MOV R1, 1
  SUB R0, R1
  JMP loop
done:
OUT R0   ; should output 0
HLT
```

---

## Project Structure

- `index.html` – UI layout
- `style.css` – styling
- `script.js` – CPU state, assembler, execution engine, and UI wiring

---

## Notes / Limitations

- This is an educational/simple simulator—there is no assembler binary format; it runs directly from the parsed instruction list.
- Labels must be defined as `name:` on their own (or as the line ending with `:`).
- The UI highlights the current instruction by highlighting the row where **PC** points within the program.

---

## License

Not specified. Add a license file if you want one.
