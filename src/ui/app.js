const $ = s => document.querySelector(s);

const PADRAO = { dace: 'faixa', ordenar: 'original', produto: true, numerar: true };
let opcoes = { ...PADRAO };
let temArquivo = false;

function mostrarOpcoes() {
  document.querySelectorAll('.segmentos').forEach(g => {
    const chave = g.dataset.opcao;
    g.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.valor === opcoes[chave]));
  });
  document.querySelectorAll('input[data-opcao]').forEach(i => { i.checked = !!opcoes[i.dataset.opcao]; });
}

async function mudouOpcao() {
  mostrarOpcoes();
  window.ez.salvarConfig({ opcoes });
  if (!temArquivo) return;
  carregando(true);
  const r = await window.ez.regerar(opcoes);
  carregando(false);
  if (r.ok) mostrarPdf(r.pdf);
  else mostrarAvisos([r.erro || 'Erro ao gerar.']);
}

document.querySelectorAll('.segmentos').forEach(g => {
  g.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    opcoes[g.dataset.opcao] = b.dataset.valor;
    mudouOpcao();
  });
});
document.querySelectorAll('input[data-opcao]').forEach(i => {
  i.addEventListener('change', () => { opcoes[i.dataset.opcao] = i.checked; mudouOpcao(); });
});

function carregando(sim) { $('#carregando').hidden = !sim; }

function mostrarPdf(url) {
  const q = $('#quadro');
  q.src = `${url}#toolbar=1&navpanes=0&view=FitV`;
  q.hidden = false;
  $('#vazio').hidden = true;
}

function mostrarAvisos(lista) {
  const a = $('#avisos');
  a.innerHTML = '';
  (lista || []).forEach(t => { const p = document.createElement('p'); p.textContent = '⚠ ' + t; a.appendChild(p); });
  a.hidden = !lista || !lista.length;
}

function mostrarLista(itens) {
  const ul = $('#itens');
  ul.innerHTML = '';
  itens.forEach((it, i) => {
    const li = document.createElement('li');
    const nome = document.createElement('div');
    nome.className = 'nome';
    nome.textContent = `${i + 1}. ${it.nome || 'Sem nome'}`;
    const tag = document.createElement('span');
    tag.className = 'tag ' + (it.documento ? 'ok' : 'sem');
    tag.textContent = it.documento ? 'DACE ✓' : 'sem nota';
    if (it.documento && /DANFE/.test(it.documento)) tag.textContent = 'DANFE ✓';
    nome.appendChild(tag);
    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.textContent = `Envio ${it.envio} · CEP ${it.cep.replace(/(\d{5})(\d{3})/, '$1-$2')}`;
    li.append(nome, meta);
    it.produtos.forEach(p => {
      const d = document.createElement('div');
      d.className = 'prod';
      d.textContent = `${p.qtd}x ${p.nome}`;
      li.appendChild(d);
    });
    ul.appendChild(li);
  });
  $('#contagem').textContent = itens.length;
  $('#lista').hidden = false;
}

async function abrir(caminhos) {
  caminhos = caminhos.filter(c => /\.pdf$/i.test(c));
  if (!caminhos.length) { mostrarAvisos(['Só aceito arquivos PDF.']); return; }
  carregando(true);
  const nomes = caminhos.map(c => c.split(/[\\/]/).pop());
  $('#status').textContent = nomes.join(', ');
  const r = await window.ez.analisar(caminhos, opcoes);
  carregando(false);
  if (!r.ok) {
    temArquivo = false;
    $('#btnSalvar').disabled = $('#btnAbrir').disabled = true;
    mostrarAvisos([r.erro, ...(r.avisos || [])]);
    return;
  }
  temArquivo = true;
  mostrarAvisos(r.avisos);
  mostrarLista(r.itens);
  mostrarPdf(r.pdf);
  $('#status').textContent = `${nomes.join(', ')}  ·  ${r.itens.length} etiqueta${r.itens.length > 1 ? 's' : ''}`;
  $('#btnSalvar').disabled = $('#btnAbrir').disabled = false;
}

// arrastar e soltar (na janela inteira)
const zona = $('#soltar');
let contador = 0;
const fimArraste = () => { contador = 0; zona.classList.remove('ativo'); document.body.classList.remove('arrastando'); };
window.addEventListener('dragenter', e => { e.preventDefault(); contador++; zona.classList.add('ativo'); document.body.classList.add('arrastando'); });
window.addEventListener('dragleave', e => { e.preventDefault(); if (--contador <= 0) fimArraste(); });
window.addEventListener('dragover', e => e.preventDefault());
window.addEventListener('drop', e => {
  e.preventDefault();
  fimArraste();
  const caminhos = [...e.dataTransfer.files].map(f => window.ez.caminhoDoArquivo(f)).filter(Boolean);
  if (caminhos.length) abrir(caminhos);
});
zona.addEventListener('click', async e => {
  e.preventDefault();
  const c = await window.ez.escolherArquivos();
  if (c.length) abrir(c);
});
zona.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') zona.click(); });

$('#btnSalvar').addEventListener('click', () => window.ez.salvar());
$('#btnAbrir').addEventListener('click', () => window.ez.abrirExterno());

window.ez.aoAbrirArquivos(lista => abrir(lista));

(async () => {
  const cfg = await window.ez.lerConfig();
  opcoes = { ...PADRAO, ...(cfg.opcoes || {}) };
  mostrarOpcoes();
  $('#versao').textContent = await window.ez.versao();
})();
