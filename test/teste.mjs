// Uso: node test/teste.mjs etiquetas.pdf [saida.pdf] [dace=faixa|pagina|nao]
import fs from 'fs';
import { analisar, gerar, resumo } from '../src/core/convert.mjs';

const [entrada, saida = 'saida.pdf', dace = 'faixa'] = process.argv.slice(2);
if (!entrada) { console.log('Uso: node test/teste.mjs etiquetas.pdf [saida.pdf] [faixa|pagina|nao]'); process.exit(1); }

const a = await analisar([{ nome: entrada, bytes: fs.readFileSync(entrada) }]);
console.log(JSON.stringify(resumo(a), null, 2));
for (const e of a.etiquetas) if (e.dace?.dados) console.log(e.dace.dados);
if (a.avisos.length) console.log('Avisos:', a.avisos);
fs.writeFileSync(saida, await gerar(a, { dace }));
console.log('Gerado:', saida);
