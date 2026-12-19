const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('ez', {
  versao: () => ipcRenderer.invoke('versao'),
  lerConfig: () => ipcRenderer.invoke('config:ler'),
  salvarConfig: c => ipcRenderer.invoke('config:salvar', c),
  escolherArquivos: () => ipcRenderer.invoke('escolher-arquivos'),
  analisar: (caminhos, opcoes) => ipcRenderer.invoke('analisar', caminhos, opcoes),
  regerar: opcoes => ipcRenderer.invoke('regerar', opcoes),
  salvar: () => ipcRenderer.invoke('salvar'),
  abrirExterno: () => ipcRenderer.invoke('abrir-externo'),
  caminhoDoArquivo: f => webUtils.getPathForFile(f),
  aoAbrirArquivos: fn => ipcRenderer.on('abrir-arquivos', (_e, lista) => fn(lista)),
});
