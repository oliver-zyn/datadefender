# DataDefender

Ferramenta para ver e remover metadados de imagens (JPEG/PNG) e PDFs direto no navegador, sem enviar o arquivo para nenhum servidor. Funciona como app web e como extensão do Chrome.

Demo: https://data-defender.netlify.app

![Demo](docs/demo.png)

## Funcionalidades

- Lê os metadados de imagens (EXIF: GPS, câmera, datas, software) e de PDFs (autor, criador, produtor, datas, título, assunto, palavras-chave, propriedades personalizadas e XMP).
- Destaca os metadados sensíveis, como localização, autor, dispositivo e datas.
- Limpa imagens: redesenha a imagem num canvas e salva uma cópia nova, sem os metadados.
- Limpa PDFs: apaga o dicionário Info (título, autor, assunto, palavras-chave, criador, produtor, datas de criação e modificação e propriedades personalizadas) e os metadados XMP do documento e de páginas, imagens e fontes. Páginas e conteúdo não mudam.
- Confere a limpeza de PDFs: relê o arquivo gerado e só marca como verificado se nenhum metadado sensível tiver sobrado. Se sobrar algo, a tela mostra o quê.
- Calcula o hash SHA-256 do arquivo antes e depois da limpeza.
- Gera um certificado em JSON com os hashes, os metadados removidos e os que sobraram, para baixar junto com o arquivo limpo.
- Extensão do Chrome com o mesmo fluxo num popup da barra de ferramentas.

## Stack

- React 19, TypeScript e Vite 6
- Tailwind CSS 4
- ExifReader (metadados de imagem) e pdf-lib (metadados de PDF)
- Extensão: Chrome Manifest V3, com popup e service worker

## Como rodar

Pré-requisito: Node.js 22.12 ou mais recente (o Vitest exige).

### App web (raiz do repo)

```bash
npm install
npm run dev      # servidor local em http://localhost:5173
npm run build    # build de produção em dist/
npm run lint     # lint do app e do código da extensão
npm test         # testes da limpeza de PDF (Vitest), no app e na extensão
```

### Extensão do Chrome (`extension/`)

A extensão tem `package.json` e build próprios:

```bash
cd extension
npm install
npm run typecheck
npm run build    # gera a extensão em extension/dist/
```

Para carregar no Chrome:

1. Abra `chrome://extensions` e ative o **Modo do desenvolvedor**.
2. Clique em **Carregar sem compactação** e escolha a pasta `extension/dist/`.
3. Clique no ícone do DataDefender na barra de extensões para abrir o popup.

Depois de mudar o código, rode `npm run build` de novo e clique em recarregar no card da extensão em `chrome://extensions`.

## Privacidade

Tudo acontece no navegador: o arquivo é lido, analisado e limpo localmente. Não há back-end, nem o app nem a extensão fazem requisições de rede, e nenhum arquivo ou metadado sai do seu computador.

## Status

Em desenvolvimento. O app está publicado na Netlify; a extensão ainda não está na Chrome Web Store e é carregada a partir do build local.

A limpeza de PDFs não processa arquivos criptografados (o app mostra um erro) e não altera o EXIF de fotos embutidas dentro do PDF.
