# EZlabel

Converte as etiquetas do Mercado Livre para impressora térmica **10×15 cm**, uma etiqueta por folha, sem limite de uso e tudo offline no PC.

- Recorta cada etiqueta do PDF do ML sem perder nitidez (o recorte é vetorial, não vira imagem)
- Coloca a **DACE resumida** na mesma etiqueta, numa faixa com QR Code e chave de acesso (ou em folha separada, ou nem coloca)
- Junta sozinho a DACE certa com a etiqueta certa, mesmo quando a DACE quebra de página no PDF original
- Mostra o produto e a quantidade na etiqueta (lido da lista de separação do próprio PDF)
- Numera as etiquetas (1/12) e ordena por ordem original, produto ou nome
- Aceita vários PDFs de uma vez

## Como usar

1. Baixe o instalador `EZlabel-Setup-x.y.z.exe` na página de [Releases](../../releases) e instale.
2. Abra o EZlabel e arraste o PDF de etiquetas que o Mercado Livre gerou.
3. Clique em **Salvar PDF** ou **Abrir pra imprimir**.
4. Na impressão, use papel **10×15 cm** e escala **100% / tamanho real**.

## Desenvolvimento

```bash
npm install
npm start                                   # abre o app
npm run teste -- etiquetas.pdf saida.pdf    # testa o conversor sem abrir o app
```

O motor de conversão fica em `src/core/convert.mjs` (pdf.js para ler, pdf-lib para montar o PDF novo, qrcode para o QR da DACE).

## Releases

É automático: aumente o `version` no `package.json` e faça push no `main`. O GitHub Actions gera o instalador do Windows e publica a release com ele anexado.

## Próximos passos

- DANFE (nota fiscal) na faixa da etiqueta
- Shopee / Mercado Livre Full (ZPL)
