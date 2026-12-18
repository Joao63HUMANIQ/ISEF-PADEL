# Dashboard ISEF Padel (HUMAN.IQ Padel Experiences)

Abre `index.html` num browser (Chrome, Edge, Firefox ou Safari). Funciona sem internet: os dados e as bibliotecas estão dentro da pasta. Mantém a estrutura de pastas tal como está.

## O que tem
- Filtros à esquerda (torneios, ano, estação, tipo de competição, lateralidade, composição da dupla, mínimo de partidas, jogadores). Aplicam-se a todos os separadores.
- Separadores: Visão geral, Jogadores, Duplas, Torneios, Resultados, Explorador (monta os teus gráficos), Partidas (detalhe de todos os jogos), Simulador, Notas (definições).
- Resultados: os resultados de cada ronda no formato da folha da ronda (duplas, jogos, pontos, campo, horas, quem descansa). Pesquisa por ano, mês, dia, estação, torneio, ronda ou jogador. Os filtros da barra lateral não se aplicam aqui. Cada ronda exporta para Excel e há um Excel com tudo o que está filtrado.
- `ranking.html`: página autónoma com o ranking depois de cada ronda, torneio a torneio. Mostra lugar, variação face à ronda anterior, saldo, pontos de partida, pontos de liga e os pontos de cada ronda (a pior ronda aparece riscada). Exporta a ronda escolhida ou todas as rondas para Excel e o gráfico de evolução para PNG. O endereço guarda a escolha (ex.: `ranking.html#2611-6`).

## Como o ranking é calculado
Pontos de liga = soma dos pontos de liga ponderados de cada ronda (peso 1 ou 1,5), contando só as melhores N-1 rondas, em que N é o número de rondas previstas do torneio. Lugar = ordem pelos pontos de liga; empates partilham o lugar. Saldo e pontos de partida são somas simples. Confirmado contra a folha "Players & Classification" nos 10 torneios, sem diferenças na classificação final.
- Em cada gráfico: **Configurar** muda o tipo de gráfico (27 tipos), métricas, eixo, séries, ordenação e limites. **Valores** liga/desliga os rótulos (colocados sem sobreposição). **PNG**/**SVG** exportam a imagem e **Excel** exporta os dados, com uma folha que regista os filtros usados.

## Atualizar com um torneio novo
1. Junta o Excel novo à pasta dos ficheiros (`ISEF_Padel-AAMM<MESES>.xlsx`).
2. Corre `python3 scripts/extract.py raw.json` (lê os Excel da pasta indicada no script) e depois `SITE_DIR=<esta pasta> python3 scripts/build.py`.
3. Ou pede ao Claude no projeto para atualizar.

## Licenças
Usa d3 (ISC) e SheetJS Community Edition (Apache 2.0). Ver `js/lib/`.
