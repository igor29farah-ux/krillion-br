# Krillion BR

Jogo diário de perguntas: 7 perguntas, 25 segundos cada, e quanto mais rara a resposta, mais pontos.
O site é estático (só HTML, CSS e JavaScript), então pode ser hospedado de graça.

## Estrutura

```
index.html            página do jogo
css/style.css         visual (tema "Bateia no rio", com modo escuro automático)
fonts/                fontes Baloo 2 e Nunito (licença OFL, livre para uso)
js/match.js           validação das respostas (apelidos, plural, feminino, erros de digitação)
js/app.js             lógica do jogo (desafio do dia, modo livre, timer, resultado)
data/perguntas.json   base de perguntas usada pelo jogo
ferramentas/          scripts Python que geram a base e calculam a raridade
```

## Testar no seu computador

Abrir o `index.html` direto não funciona, porque o navegador bloqueia a leitura do arquivo de perguntas.
Rode um servidor simples dentro da pasta do projeto:

```
python3 -m http.server 8000
```

Depois abra http://localhost:8000.

## Publicar de graça

### Opção A — GitHub Pages (recomendado)
1. Crie uma conta em https://github.com, se ainda não tiver.
2. Clique em **New repository**, dê o nome `krillion-br` e deixe como **Public**.
3. Na página do repositório, use **Add file → Upload files** e arraste **o conteúdo** desta pasta
   (index.html, css, js, data…). Clique em **Commit changes**.
4. Vá em **Settings → Pages** e, em "Branch", escolha `main` e a pasta `/ (root)`. Salve.
5. Em 1 ou 2 minutos o site fica no ar em `https://SEU-USUARIO.github.io/krillion-br/`.

### Opção B — Netlify Drop (mais rápido, sem GitHub)
1. Acesse https://app.netlify.com/drop.
2. Arraste esta pasta inteira para a página.
3. O site sai na hora com um endereço `algo.netlify.app`. Crie uma conta grátis para ele não expirar
   e para poder trocar o nome.

### Domínio próprio (depois)
Os dois serviços aceitam um domínio comprado (por exemplo, `krillion.com.br` no Registro.br)
em **Settings → Custom domain**.

## Configurações rápidas (em `js/app.js`)
- `LANCAMENTO`: data do desafio nº 1 (horário de Brasília). Troque para a data de lançamento real.
- `TEMPO`: segundos por pergunta (25).
- `N_GLOBAIS` / `N_BR`: composição de cada rodada (5 + 2).

## Como funciona o desafio do dia
- Todo mundo recebe as mesmas 7 perguntas no mesmo dia, sem servidor: a escolha é feita com um
  sorteio que usa sempre a mesma "semente".
- A base é dividida em ciclos de 13 dias. Dentro de um ciclo nenhuma pergunta se repete.
  Depois disso, um novo ciclo começa com outra ordem. Cada pergunta nova na base aumenta o ciclo.
- O resultado e a sequência de dias ficam guardados no navegador do jogador.

## Como a raridade é calculada (v2)
1. **Estimativa inicial:** a IA estima quantos jogadores dariam cada resposta e, nas perguntas sobre
   pessoas, países e cidades, ajusta pelas visualizações da Wikipédia em português.
2. **Simulação:** agentes de IA fizeram o papel de 24 jogadores brasileiros bem diferentes entre si
   (idade, região, escolaridade, interesses). Cada um listou o que lembraria em 25 segundos e escolheu
   a resposta que mandaria para tentar pontuar mais. Os dados ficam em `ferramentas/simulacao/`.
3. **Familiaridade** = parcela de jogadores que lembrariam a resposta. Uma resposta que a estimativa
   inicial já considerava famosa nunca fica rara só porque ninguém a citou na simulação.
4. **Faixas:** 25% ou mais = Cascalho (10) · 10–25% = Prata (30) · 3,5–10% = Ouro (60) · menos de 3,5% = Esmeralda (85).
   Ouro de Tolo (15): a resposta "rara" que 3 ou mais jogadores escolheram e que 15%+ conhecem.
   Diamante Bruto (100): uma resposta rara que pelo menos um jogador simulado lembrou.
5. **Perguntas com dados oficiais (lote 4):** a estimativa inicial vem direto dos dados, e a simulação corrige
   o que eles não captam (nomes da moda, cidades turísticas). Nenhuma pergunta usa a Wikipédia como fonte única.
   - Cidades: lista oficial dos 5.570 municípios e população do Censo 2022 (IBGE/SIDRA, tabela 4709).
     Familiaridade ≈ 30% × (população / 1 milhão)^0,57, com piso para capitais e cidades turísticas.
   - (Perguntas de nomes próprios foram retiradas: a lista de nomes válidos nunca fica completa.)
   - Palavras: dicionário pt-BR do LibreOffice (VERO) conferido com hunspell, ordenado pela frequência de uso
     (biblioteca wordfreq). Nessas perguntas só vale a forma exata da palavra (sem correção de digitação).
   - Simulação: 24 personas por pergunta; nas perguntas com dados oficiais, os próximos lotes usam 12.

## Listas de respostas ampliadas (lote 7)
- Agentes de IA listaram, pergunta por pergunta, todas as respostas válidas que faltavam (com popularidade 1–5).
- Nas perguntas sobre pessoas, filmes, séries, clubes, rios etc., o Wikidata (dados públicos) completou as listas,
  com a fama medida pelo número de páginas em outras línguas. Ex.: "jogador estrangeiro" tem ~3.000 nomes.
- Nas perguntas sobre pessoas, o sobrenome sozinho também vale quando não é ambíguo ("Benzema", "Haaland").
- Respostas novas recebem raridade conservadora: só as muito populares saem como Prata (30).

## Variedade (lote 8)
- 17 categorias, incluindo Casa & Objetos, Mitos & Fantasia, Games & Internet, Livros & Quadrinhos, Moda & Estilo,
  Transporte & Veículos e Aleatório ("Cite algo amarelo", "Cite algo que voa"…).
- Famílias de perguntas parecidas (ex.: Pixar, Disney, Ghibli e desenhos = "animação"): nunca duas na mesma rodada e,
  no desafio do dia, evitadas em dias seguidos. O ciclo do desafio do dia agora dura ~50 dias sem repetir pergunta.
- Modo livre: o aparelho lembra as perguntas já vistas e não as repete até ver boa parte da base.

## Atualizar as perguntas
1. Edite os arquivos `ferramentas/lote*.py` (uma linha por resposta: `Nome|apelidos|peso|título Wikipédia`)
   e `ferramentas/ajustes_sim.py` (respostas novas, apelidos e diamantes fixos).
2. Dentro de `ferramentas/`, rode `python3 pontuar_v2.py` e depois `python3 build_data.py`
   (precisa de Python 3 e Node.js instalados).
3. Suba o novo `data/perguntas.json`.

## Limitações conhecidas (versão de testes)
- As respostas ficam no arquivo `data/perguntas.json`, e quem souber abrir o código pode vê-las.
- Uma resposta certa que não está na lista é recusada.
- Cidades e palavras têm listas grandes, por isso `data/perguntas.json` tem cerca de 1,2 MB (bem menos com a compressão dos servidores).
- Como o resultado é salvo no navegador, limpar os dados ou trocar de aparelho permite jogar o dia de novo.

## Jogar com amigos (multiplayer)
Salas de 2 a 6 jogadores, cada uma com um código de 4 números. Quem cria a sala é o host e decide quando a partida começa; todos recebem as mesmas 7 perguntas, com as mesmas regras e pontuação, e no fim aparece o ranking.
Dentro do Claude, o multiplayer usa a capacidade `room` dos artifacts. Fora dele (GitHub Pages etc.), usa PeerJS (`js/sala-p2p.js` + `js/peerjs.min.js`): os navegadores se conectam direto (WebRTC) e o servidor público gratuito do PeerJS só ajuda a se encontrarem. Não precisa de cadastro. O navegador de quem criou a sala funciona como central; se ele sair, o próximo jogador assume. Em redes muito restritas a conexão pode falhar.
