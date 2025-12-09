// CPU state
const CPU = {
  PC: 0, IR: '', ZF: 0, OUT: null,
  regs: { R0: 0, R1: 0, R2: 0, R3: 0 },
  mem: new Array(256).fill(0),
  program: [], labels: {}, running: false, halted: false
};

// UI refs
const editor = document.getElementById('editor');
const assembleBtn = document.getElementById('assemble');
const runBtn = document.getElementById('run');
const stepBtn = document.getElementById('step');
const resetBtn = document.getElementById('reset');
const sampleBtn = document.getElementById('sample');
const status = document.getElementById('status');
const speed = document.getElementById('speed');
const PCel = document.getElementById('PC');
const IRel = document.getElementById('IR');
const ZF = document.getElementById('ZF');
const OUT = document.getElementById('OUT');
const regsEls = { R0: document.getElementById('R0'), R1: document.getElementById('R1'), R2: document.getElementById('R2'), R3: document.getElementById('R3') };
const memTableBody = document.querySelector('#memTable tbody');
const editMem = document.getElementById('editMem');
const saveMem = document.getElementById('saveMem');
const clearMem = document.getElementById('clearMem');

// Helpers
function updateUI() {
  PCel.textContent = CPU.PC;
  IRel.textContent = CPU.IR || '—';
  ZF.textContent = CPU.ZF;
  OUT.textContent = CPU.OUT === null ? '—' : CPU.OUT;
  for (const r in CPU.regs) regsEls[r].textContent = CPU.regs[r];
  // memory first 64
  memTableBody.innerHTML = '';
  for (let i = 0; i < 64; i++) {
    const tr = document.createElement('tr');
    if (i === CPU.PC) tr.classList.add('highlight');
    const td1 = document.createElement('td'); td1.textContent = i;
    const td2 = document.createElement('td');
    td2.innerHTML = `<input data-addr="${i}" value="${CPU.mem[i]}" style="width:100%;background:transparent;border:0;color:inherit">`;
    tr.appendChild(td1); tr.appendChild(td2); memTableBody.appendChild(tr);
  }
}

// Assembler: parse labels and produce program array
function assemble(source) {
  const lines = source.split('\n').map(l => l.split(';')[0].trim()).filter(l => l.length > 0);
  const prog = [];
  const labels = {};
  // first pass: labels
  let addr = 0;
  for (const line of lines) {
    if (line.endsWith(':')) { labels[line.slice(0, -1).trim()] = addr; continue }
    addr++;
  }
  // second pass: instructions
  for (const line of lines) {
    if (line.endsWith(':')) continue;
    // tokenization
    const parts = line.replace(/,/g, ' , ').split(/\s+/).filter(p => p !== '');
    const op = parts[0].toUpperCase();
    const args = parts.slice(1).join(' ').split(',').map(a => a.trim()).filter(a => a !== '');
    prog.push({ raw: line, op, args });
  }
  return { prog, labels };
}

function resetCPU() {
  CPU.PC = 0; CPU.IR = ''; CPU.ZF = 0; CPU.OUT = null; CPU.regs = { R0: 0, R1: 0, R2: 0, R3: 0 }; CPU.running = false; CPU.halted = false; updateUI();
  status.textContent = 'Status: Ready — Not assembled';
}

function loadProgram() {
  const src = editor.value;
  try {
    const { prog, labels } = assemble(src);
    CPU.program = prog; CPU.labels = labels;
    CPU.PC = 0; CPU.IR = ''; CPU.halted = false; CPU.running = false;
    status.textContent = 'Assembly successful — Ready to run';
    updateUI();
  } catch (e) { status.textContent = 'Assembly error: ' + e.message }
}

function regName(s) {
  const up = s.toUpperCase(); if (['R0', 'R1', 'R2', 'R3'].includes(up)) return up; return null;
}

function valueOf(token) {
  if (/^-?\d+$/.test(token)) return parseInt(token, 10);
  if (regName(token)) return CPU.regs[regName(token)];
  // labels
  if (CPU.labels[token] !== undefined) return CPU.labels[token];
  throw new Error('Unknown value: ' + token);
}

function stepOnce() {
  if (CPU.halted) return;
  if (CPU.PC < 0 || CPU.PC >= CPU.program.length) { status.textContent = 'Program ended (PC out of range)'; CPU.halted = true; return }
  const instr = CPU.program[CPU.PC];
  CPU.IR = instr.raw;
  status.textContent = `Executing: ${instr.raw}`;
  const op = instr.op; const a = instr.args;
  try {
    switch (op) {
      case 'MOV': {
        const r = regName(a[0]); if (!r) throw new Error('Invalid destination register');
        const val = valueOf(a[1]); CPU.regs[r] = val; CPU.PC++; break;
      }
      case 'LOAD': {
        const r = regName(a[0]); if (!r) throw new Error('Invalid destination register');
        const addr = valueOf(a[1]); CPU.regs[r] = CPU.mem[addr] || 0; CPU.PC++; break;
      }
      case 'STORE': {
        const r = regName(a[0]); if (!r) throw new Error('Invalid source register');
        const addr = valueOf(a[1]); CPU.mem[addr] = CPU.regs[r] || 0; CPU.PC++; break;
      }
      case 'ADD': {
        const r1 = regName(a[0]); const r2 = regName(a[1]); if (!r1 || !r2) throw new Error('Invalid registers');
        CPU.regs[r1] = (CPU.regs[r1] || 0) + (CPU.regs[r2] || 0); CPU.ZF = CPU.regs[r1] === 0 ? 1 : 0; CPU.PC++; break;
      }
      case 'SUB': {
        const r1 = regName(a[0]); const r2 = regName(a[1]); if (!r1 || !r2) throw new Error('Invalid registers');
        CPU.regs[r1] = (CPU.regs[r1] || 0) - (CPU.regs[r2] || 0); CPU.ZF = CPU.regs[r1] === 0 ? 1 : 0; CPU.PC++; break;
      }
      case 'JMP': {
        const to = a[0]; const addr = valueOf(to); CPU.PC = addr; break;
      }
      case 'JZ': {
        const to = a[0]; const addr = valueOf(to); if (CPU.ZF === 1) CPU.PC = addr; else CPU.PC++; break;
      }
      case 'OUT': {
        const r = regName(a[0]); if (!r) throw new Error('Invalid register'); CPU.OUT = CPU.regs[r]; CPU.PC++; break;
      }
      case 'HLT': {
        CPU.halted = true; status.textContent = 'Program halted (HLT)'; break;
      }
      default: throw new Error('Unknown instruction: ' + op);
    }
  } catch (e) { status.textContent = 'Runtime error: ' + e.message; CPU.halted = true }
  updateUI();
}

// Run loop
let runInterval = null;
function runProgram() {
  if (CPU.running) {
    CPU.running = false; clearInterval(runInterval); runBtn.textContent = 'Run'; status.textContent = 'Paused'; return
  }
  if (CPU.halted) { status.textContent = 'Program halted. Reassemble or reset.'; return }
  CPU.running = true; runBtn.textContent = 'Stop'; status.textContent = 'Running...';
  runInterval = setInterval(() => {
    if (!CPU.running) { clearInterval(runInterval); runBtn.textContent = 'Run'; return }
    if (CPU.halted) { CPU.running = false; clearInterval(runInterval); runBtn.textContent = 'Run'; return }
    stepOnce();
  }, parseInt(speed.value));
}

// events
assembleBtn.addEventListener('click', () => { loadProgram(); });
stepBtn.addEventListener('click', () => { if (!CPU.program.length) loadProgram(); stepOnce(); });
runBtn.addEventListener('click', () => { if (!CPU.program.length) loadProgram(); runProgram(); });
resetBtn.addEventListener('click', () => { resetCPU(); CPU.mem.fill(0); updateUI(); });
sampleBtn.addEventListener('click', () => {
  editor.value = `; Program to calculate sum of 5 and 7\nMOV R1, 5\nMOV R2, 7\nADD R1, R2\nSTORE R1, 0\nOUT R1\nHLT\n`;
});
clearMem.addEventListener('click', () => { CPU.mem.fill(0); updateUI(); });

// editing memory inline
memTableBody.addEventListener('input', (e) => {
  const el = e.target; if (!el) return; const addr = parseInt(el.dataset.addr);
  const v = parseInt(el.value) || 0; CPU.mem[addr] = v;
});

// initial
resetCPU(); updateUI();
