# Dashboard ISEF Padel

Abre `index.html` num browser (Chrome, Edge, Firefox ou Safari). Funciona sem internet: os dados e as bibliotecas estão dentro da pasta. Mantém a estrutura de pastas tal como está.

## O que tem
- Filtros à esquerda (torneios, ano, estação, tipo de competição, lateralidade, composição da dupla, mínimo de partidas, jogadores). Aplicam-se a todos os separadores.
- Separadores: Visão geral, Jogadores, Duplas, Torneios, Explorador (monta os teus gráficos), Partidas (detalhe de todos os jogos), Simulador, Notas (definições).
- Em cada gráfico: **Configurar** muda o tipo de gráfico (27 tipos), métricas, eixo, séries, ordenação e limites. **Valores** liga/desliga os rótulos (colocados sem sobreposição). **PNG**/**SVG** exportam a imagem e **Excel** exporta os dados, com uma folha que regista os filtros usados.

## Atualizar com um torneio novo
1. Junta o Excel novo à pasta dos ficheiros (`ISEF_Padel-AAMM<MESES>.xlsx`).
2. Corre `python3 scripts/extract.py raw.json` (lê os Excel da pasta indicada no script) e depois `SITE_DIR=<esta pasta> python3 scripts/build.py`.
3. Ou pede ao Claude no projeto para atualizar.

## Licenças
Usa d3 (ISC) e SheetJS Community Edition (Apache 2.0). Ver `js/lib/`.
