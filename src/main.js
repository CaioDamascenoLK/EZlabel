const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { pathToFileURL } = require('url');

let janela = null;
let ultimaAnalise = null;
let ultimoPdf = null;
let arquivosAbertos = [];

const configPath = () => path.join(app.getPath('userData'), 'config.json');
function lerConfig() {
  try { return JSON.parse(fs.readFileSync(configPath(), 'utf8')); } catch { return {}; }
}
function salvarConfig(c) {
  try { fs.writeFileSync(configPath(), JSON.stringify(c, null, 2)); } catch {}
}

let motor = null;
async function getMotor() {
  if (!motor) motor = await import(pathToFileURL(path.join(__dirname, 'core', 'convert.mjs')).href);
  return motor;
}

function pdfsDosArgs(argv) {
  return argv.slice(app.isPackaged ? 1 : 2).filter(a => /\.pdf$/i.test(a) && fs.existsSync(a));
}

function criarJanela() {
  janela = new BrowserWindow({
    width: 1180,
    height: 780,
    minWidth: 900,
    minHeight: 600,
    title: 'EZlabel',
    backgroundColor: '#fffbea',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      plugins: true, // visualizador de PDF embutido na prévia
    },
  });
  janela.loadFile(path.join(__dirname, 'ui', 'index.html'));
  // arquivo solto em cima da prévia não pode navegar pra fora do app
  janela.webContents.on('will-navigate', e => e.preventDefault());
  janela.webContents.on('will-frame-navigate', e => {
    if (!e.isMainFrame && /^file:/i.test(e.url) && !/\/ezlabel\//i.test(e.url)) e.preventDefault();
  });
  janela.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  janela.webContents.on('did-finish-load', () => {
    const iniciais = pdfsDosArgs(process.argv);
    if (iniciais.length) janela.webContents.send('abrir-arquivos', iniciais);
    // modo de teste: EZLABEL_PRINT=saida.png tira um print da janela e fecha
    if (process.env.EZLABEL_PRINT) {
      setTimeout(async () => {
        const img = await janela.webContents.capturePage();
        fs.writeFileSync(process.env.EZLABEL_PRINT, img.toPNG());
        app.quit();
      }, Number(process.env.EZLABEL_ESPERA || 6000));
    }
  });
}

const travado = app.requestSingleInstanceLock();
if (!travado) app.quit();
else {
  app.on('second-instance', (_e, argv) => {
    if (!janela) return;
    if (janela.isMinimized()) janela.restore();
    janela.focus();
    const novos = pdfsDosArgs(argv);
    if (novos.length) janela.webContents.send('abrir-arquivos', novos);
  });
  app.whenReady().then(criarJanela);
  app.on('window-all-closed', () => app.quit());
}

ipcMain.handle('config:ler', () => lerConfig());
ipcMain.handle('config:salvar', (_e, c) => { salvarConfig({ ...lerConfig(), ...c }); return true; });
ipcMain.handle('versao', () => app.getVersion());

ipcMain.handle('escolher-arquivos', async () => {
  const r = await dialog.showOpenDialog(janela, {
    title: 'Escolha o PDF de etiquetas',
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
    properties: ['openFile', 'multiSelections'],
  });
  return r.canceled ? [] : r.filePaths;
});

async function converter(opcoes) {
  const { gerar } = await getMotor();
  const bytes = await gerar(ultimaAnalise, opcoes);
  const dir = path.join(os.tmpdir(), 'ezlabel');
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) { try { fs.unlinkSync(path.join(dir, f)); } catch {} }
  ultimoPdf = path.join(dir, `etiquetas-${Date.now()}.pdf`);
  fs.writeFileSync(ultimoPdf, bytes);
  return ultimoPdf;
}

ipcMain.handle('analisar', async (_e, caminhos, opcoes) => {
  try {
    const { analisar, resumo } = await getMotor();
    arquivosAbertos = caminhos;
    const arquivos = caminhos.map(c => ({ nome: path.basename(c), bytes: fs.readFileSync(c) }));
    ultimaAnalise = await analisar(arquivos);
    if (!ultimaAnalise.etiquetas.length) return { ok: false, erro: 'Não encontrei nenhuma etiqueta nesse PDF.', avisos: ultimaAnalise.avisos };
    const saida = await converter(opcoes);
    return { ok: true, itens: resumo(ultimaAnalise), avisos: ultimaAnalise.avisos, pdf: pathToFileURL(saida).href };
  } catch (err) {
    return { ok: false, erro: err.message || String(err) };
  }
});

ipcMain.handle('regerar', async (_e, opcoes) => {
  if (!ultimaAnalise) return { ok: false };
  try {
    const saida = await converter(opcoes);
    return { ok: true, pdf: pathToFileURL(saida).href };
  } catch (err) {
    return { ok: false, erro: err.message || String(err) };
  }
});

ipcMain.handle('salvar', async () => {
  if (!ultimoPdf) return false;
  const cfg = lerConfig();
  const base = arquivosAbertos[0] ? path.basename(arquivosAbertos[0], '.pdf') : 'etiquetas';
  const pasta = cfg.pastaSalvar || app.getPath('documents');
  const r = await dialog.showSaveDialog(janela, {
    title: 'Salvar etiquetas',
    defaultPath: path.join(pasta, `${base} 10x15.pdf`),
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
  });
  if (r.canceled || !r.filePath) return false;
  fs.copyFileSync(ultimoPdf, r.filePath);
  salvarConfig({ ...cfg, pastaSalvar: path.dirname(r.filePath) });
  shell.showItemInFolder(r.filePath);
  return true;
});

ipcMain.handle('abrir-externo', async () => {
  if (!ultimoPdf) return false;
  const erro = await shell.openPath(ultimoPdf);
  return !erro;
});
