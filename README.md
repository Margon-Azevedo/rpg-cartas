# RPG Cartas v2 — Baralho RPG

Gerenciador de baralho para a mecânica de cartas do RPG, refeito para funcionar bem no celular e no desktop, com suporte a **1 a 4 jogadores**, mãos separadas, monte compartilhado e estado salvo automaticamente no navegador.

O projeto é 100% estático: **HTML + CSS + JavaScript modular**, sem build, sem Node.js e sem dependências externas. Pode ser publicado gratuitamente no GitHub Pages.

---

## Sumário

- [Funcionalidades](#funcionalidades)
- [Como rodar localmente](#como-rodar-localmente)
- [Como usar](#como-usar)
- [Efeitos especiais das cartas](#efeitos-especiais-das-cartas)
- [Como editar cartas e classes](#como-editar-cartas-e-classes)
- [Estado e persistência](#estado-e-persistência)
- [Testes](#testes)
- [Publicar no GitHub Pages](#publicar-no-github-pages)
- [Atualizações futuras](#atualizações-futuras)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Solução de problemas](#solução-de-problemas)
- [Limitações conhecidas](#limitações-conhecidas)

---

## Funcionalidades

- **1 a 4 jogadores**, cada um com nome, classe e mão própria.
- **Monte compartilhado** com as 30 cartas do jogo.
- **Puxar 1, 2 ou 3**: inicia a rodada do jogador, mantém as cartas marcadas como "Manter" e devolve as demais ao monte.
- **+1 carta**: compra uma carta sem encerrar a rodada.
- **Usar / Manter / Descartar** por carta. A marcação "Manter" permanece até você desmarcar ou descartar a carta.
- **Cópias temporárias** de Sincronia e Joker, identificadas por cor e origem; somem no fim da rodada e não podem ser mantidas.
- **Efeitos especiais corrigidos** (Compre 2, Sincronia, Joker, Ruth, Irime, dados).
- **Salvamento automático** no navegador com `localStorage`.
- **Tema escuro** responsivo, acessível por teclado e com avisos (toasts).
- **Testes automatizados** de lógica e de interface.

---

## Como rodar localmente

Como o projeto usa **ES Modules**, abrir o `index.html` direto pelo `file://` não funciona na maioria dos navegadores. Use um servidor HTTP simples:

```bash
cd "/home/margonl/Área de trabalho/RPG Cartas v2"
python3 -m http.server 8000
```

Depois abra no navegador:

```text
http://localhost:8000
```

Para parar o servidor, pressione `Ctrl+C`.

> Se a porta 8000 estiver ocupada, use outra, por exemplo `python3 -m http.server 8080`.

---

## Como usar

1. Escolha a **quantidade de jogadores** em "Jogadores".
2. Ajuste **nome** e **classe** de cada jogador. A passiva da classe aparece logo abaixo.
3. No painel de cada jogador, use **Puxar 1**, **Puxar 2** ou **Puxar 3** para começar a rodada.
4. Marque com **Manter** as cartas que devem continuar nas próximas rodadas. A marcação só sai quando você clicar em **Mantida** de novo ou descartar a carta.
5. Use **Usar** para aplicar o efeito da carta ou **Descartar** para devolvê-la ao monte.
6. Use **+1** para comprar uma carta extra sem encerrar a rodada.
7. O botão **Reiniciar** esvazia as mãos e reembaralha o monte, mantendo nomes e classes.

### Regras implementadas

- Carta usada ou descartada **volta direto ao monte** (comportamento original).
- Carta marcada como **Mantida** continua na mão e destacada por quantas rodadas forem necessárias; a marcação só é removida quando você desmarca ou descarta a carta.
- **Cópias** de Sincronia/Joker não voltam ao monte, são removidas no início da próxima rodada e **não podem ser marcadas como Mantidas**.
- **Ruth** só pode ser usada como a **primeira carta usada pelo jogador na rodada**. Usar qualquer outra carta bloqueia Ruth até a próxima rodada; comprar com **+1**, manter ou descartar não contam como uso.
- O contador **Monte X/30** mostra apenas as cartas disponíveis no monte.
- **Mãos** conta todas as cartas em mãos, incluindo cópias; **Cópias** mostra quantas são temporárias.

---

## Efeitos especiais das cartas

| Carta | Efeito implementado |
| --- | --- |
| **#3 Bloquear** | Rola `2d8` e mostra o resultado. |
| **#11 Compre 2** | Compra 2 cartas automaticamente. |
| **#12 Sincronia** | Abre um seletor com as mãos dos outros jogadores e cria uma cópia temporária. Com 1 jogador ou sem cartas nas outras mãos, usa o catálogo com aviso. |
| **#18 Cura rápida** | Rola `3d6` e mostra o resultado. |
| **#19 Joker** | Abre o catálogo completo e cria uma cópia temporária. |
| **#21 Irime** | Conta usos por rodada; no 3º uso avisa que a criatura perde uma habilidade permanentemente. O contador reseta ao iniciar a próxima rodada. |
| **#23 Raziel** | Rola `2d8` e mostra o resultado. |
| **#26 Ruth** | Só pode ser usada como a primeira carta usada na rodada. Pede confirmação e descarta todas as cartas da mão do jogador. |
| **#27 Sarafiel** | Rola `1d4` e mostra se o resultado é par ou ímpar. |
| Demais cartas | Mostram um aviso para aplicar o efeito na mesa. |

As **passivas de classe** são informativas nesta versão; o sistema não controla PE, vida ou pontos de ação da criatura.

---

## Como editar cartas e classes

### Cartas

Edite `src/data/cards.js`. Cada carta tem o formato:

```js
{
  id: 11,
  name: "Compre 2",
  character: "Lorenzo",
  type: "Ação", // "Ação", "Reação" ou "Ação / Reação"
  description: "Compre 2 cartas imediatamente.",
  effect: "draw2", // opcional
  dice: "2d8",     // opcional, usado com effect: "dice"
  diceOutcome: "evenOdd", // opcional, para par/ímpar
}
```

Valores de `effect` reconhecidos hoje:

- `draw2` — compra 2 cartas.
- `sincronia` — cópia da mão de outro jogador.
- `joker` — cópia do catálogo.
- `irime` — contador de 3 usos por rodada.
- `ruth` — descarta a mão inteira.
- `dice` — rola a notação em `dice` (`XdY`).
- Sem `effect` — apenas aviso para aplicar na mesa.

Se você adicionar um efeito novo, implemente o comportamento em `src/core/effects.js`.

### Classes

Edite `src/data/classes.js`:

```js
{
  id: "portador",
  name: "Portador",
  passive: "Texto da passiva...",
}
```

O `id` é usado no estado salvo; se trocar um `id` existente, o estado antigo daquele jogador pode ser considerado inválido e a partida será reiniciada.

---

## Estado e persistência

- O estado é salvo automaticamente na chave `rpg-cartas:v2` do `localStorage`.
- Cada navegador/dispositivo tem seu **próprio estado**. Não há sincronização entre jogadores em tempo real.
- O estado guarda: jogadores, nomes, classes, mãos, monte, cópias temporárias, contador de Irime e cartas usadas na rodada (para a regra de Ruth).
- Ao abrir, o estado é validado. Se estiver corrompido ou de uma versão incompatível, uma partida nova é iniciada.
- Para limpar tudo, use o botão **Reiniciar** ou limpe os dados do site no navegador.

> Como o estado fica no navegador, trocar de celular/PC não leva a partida junto. Para uma mesa sincronizada em tempo real seria necessário um backend (Firebase, Supabase etc.).

---

## Testes

O projeto inclui testes de lógica e um smoke test da interface. É necessário ter Python 3 e Chromium instalados.

```bash
cd "/home/margonl/Área de trabalho/RPG Cartas v2"
./tests/run.sh
```

O script:

1. Sobe um servidor local temporário.
2. Roda os testes unitários em `tests/test.html`.
3. Roda o smoke test da interface em `tests/smoke.html`, carregando o app real e simulando cliques.
4. Fecha o servidor e mostra `PASS` ou `FAIL`.

Se o Chromium estiver em outro caminho:

```bash
CHROME_BIN=/caminho/do/chromium ./tests/run.sh
```

### O que é testado

- Monte inicial com 30 cartas únicas.
- Compra, uso e descarte.
- Manter cartas por várias rodadas, desmarcar e devolver ao monte.
- Cópias temporárias, bloqueio de "Manter" em cópias e devolução de cartas ao monte.
- Ruth liberada como primeira carta e bloqueada depois de outro uso.
- Compre 2, Sincronia, Joker, Irime e dados.
- Mudança de quantidade de jogadores.
- Validação do estado salvo.
- Salvamento/carregamento no `localStorage`.
- Reinício preservando nomes e classes.
- 250 operações aleatórias mantendo o invariante de 30 cartas.

---

## Publicar no GitHub Pages

Você ainda não tem conta no GitHub; siga o passo a passo abaixo.

### 1. Criar a conta

1. Acesse <https://github.com> e crie uma conta gratuita.
2. Confirme o e-mail.

### 2. Criar o repositório

1. No GitHub, clique em **New repository**.
2. Nome sugerido: `rpg-cartas`.
3. Visibilidade: **Public** (o GitHub Pages gratuito exige repositório público).
4. **Não** marque "Add a README file", "Add .gitignore" nem "Choose a license" (para evitar conflito no primeiro push).
5. Clique em **Create repository**.

### 3. Configurar o Git no seu Linux

```bash
git config --global user.name "Seu Nome"
git config --global user.email "seu-email@exemplo.com"
```

Use o mesmo e-mail da conta do GitHub.

### 4. Criar um token de acesso pessoal

O GitHub não aceita mais senha normal no `git push` por HTTPS. Crie um token:

1. GitHub → **Settings** → **Developer settings** → **Personal access tokens** → **Tokens (classic)**.
2. **Generate new token (classic)**.
3. Nome: `rpg-cartas`.
4. Marque o escopo **repo**.
5. Gere e **copie o token** (ele aparece uma única vez).

> Guarde o token em local seguro. Nunca coloque o token dentro de arquivos do projeto nem faça commit dele.

### 5. Enviar o projeto

Dentro da pasta do projeto:

```bash
cd "/home/margonl/Área de trabalho/RPG Cartas v2"
git init -b main   # se avisar que já existe, pode continuar
git add .
git commit -m "feat: versão refatorada do baralho RPG"
git remote add origin https://github.com/SEU_USUARIO/rpg-cartas.git
git push -u origin main
```

> O repositório local já foi inicializado nesta pasta, mas ainda não tem commit. Depois de configurar `user.name` e `user.email`, os comandos acima criam o primeiro commit e enviam para o GitHub.

Quando o Git pedir **Username**, digite seu usuário do GitHub. Quando pedir **Password**, cole o **token** (não a senha da conta).

### 6. Ativar o GitHub Pages

1. No repositório, vá em **Settings** → **Pages**.
2. Em **Build and deployment** → **Source**, escolha **Deploy from a branch**.
3. Em **Branch**, escolha `main` e a pasta `/ (root)`.
4. Clique em **Save**.
5. Aguarde de 1 a 2 minutos.

A URL ficará assim:

```text
https://SEU_USUARIO.github.io/rpg-cartas/
```

Compartilhe essa URL com os jogadores. Cada um abrirá no próprio navegador e terá seu estado salvo localmente.

### Alternativa: enviar pela interface web

Se o Git der problema, você pode:

1. Abrir o repositório no GitHub.
2. Clicar em **Add file** → **Upload files**.
3. Arrastar o conteúdo da pasta do projeto (não a pasta em si, mas `index.html`, `assets/`, `src/`, etc.).
4. Fazer o commit.
5. Ativar o Pages como no passo 6.

Para atualizações futuras, repita o upload ou use o Git.

---

## Atualizações futuras

Depois de alterar o projeto:

```bash
cd "/home/margonl/Área de trabalho/RPG Cartas v2"
git add .
git commit -m "descreva a mudança"
git push
```

O GitHub Pages atualiza sozinho em alguns minutos.

---

## Estrutura do projeto

```text
RPG Cartas v2/
├── index.html                  # estrutura da página
├── .nojekyll                   # evita processamento Jekyll no GitHub Pages
├── README.md
├── .gitignore
├── assets/
│   ├── css/styles.css          # tema escuro, layout e responsividade
│   └── favicon.svg
├── src/
│   ├── data/
│   │   ├── cards.js            # as 30 cartas
│   │   └── classes.js          # classes e passivas
│   ├── core/
│   │   ├── deck.js             # monte, mão, rodadas, cópias
│   │   ├── effects.js          # efeitos especiais e dados
│   │   ├── state.js            # validação do estado
│   │   └── storage.js          # localStorage
│   ├── ui/
│   │   ├── dom.js              # helpers de DOM
│   │   ├── render.js           # renderização da interface
│   │   ├── modal.js            # seletor de cartas e confirmações
│   │   └── toast.js            # avisos
│   └── main.js                 # inicialização e eventos
└── tests/
    ├── test.html               # runner dos testes unitários
    ├── tests.js                # testes de lógica
    ├── smoke.html              # smoke test da interface
    └── run.sh                  # executa tudo no Chromium headless
```

---

## Solução de problemas

### A página abre em branco

Você provavelmente abriu o `index.html` com `file://`. Use um servidor local:

```bash
python3 -m http.server 8000
```

E acesse `http://localhost:8000`.

### O monte está vazio

Todas as cartas podem estar nas mãos. Use ou descarte cartas para devolvê-las ao monte. Cópias temporárias também ocupam espaço na mão até o fim da rodada.

### O GitHub Pages mostra 404

- Confirme que o repositório é **público**.
- Confirme que o Pages está configurado em **main / (root)**.
- Aguarde alguns minutos e recarregue.
- Verifique se o arquivo `index.html` está na raiz do repositório.
- Confira a aba **Actions** do repositório para ver o deploy.

### O push foi rejeitado

Se o repositório foi criado com README, faça:

```bash
git pull --rebase origin main
git push -u origin main
```

### O estado não salva

Alguns navegadores em modo privado bloqueiam `localStorage`. Use uma janela normal. O app avisa quando não consegue salvar.

### Quero recomeçar do zero

Clique em **Reiniciar** ou limpe os dados do site nas configurações do navegador. A chave usada é `rpg-cartas:v2`.

---

## Limitações conhecidas

- As classes são **informativas**; PE, vida e pontos de ação da criatura não são controlados.
- Não há **mesa sincronizada em tempo real**; cada navegador tem seu próprio estado.
- Não há **exportar/importar** estado (pode ser adicionado depois).
- O app não envia dados para nenhum servidor; tudo fica no navegador.

---

Feito para facilitar a mesa de RPG. Bom jogo!
