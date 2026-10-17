# Simulador de Injetora Industrial

App Android (APK) de treinamento que simula uma injetora de plástico de 150 t, com a máquina em 3D (Three.js).

## Recursos
- Máquina em 3D: girar, aproximar e mover com toque; vistas Geral, Molde e Injeção; vista em corte do canhão e do molde
- Animação 3D: placa móvel, unidade de injeção, rosca girando, massa fundida, resistências que brilham com a temperatura, peça sendo extraída, purga, porta de segurança deslizante e torre de sinalização
- Ciclo completo: fechar, avanço, injeção, recalque, resfriamento com dosagem, abrir e extração
- Modos manual, semiautomático e automático; emergência e bloqueio de partida a frio
- 5 materiais (PP, PEAD, ABS, PA6, PC) com janelas de processo, secagem e purga
- 5 moldes, cada um com peça 3D e física própria (espessura, cavidades, área projetada, dificuldade de fluxo):
  - Copo: 1 cavidade, 2,5 mm
  - Tampa de rosca: 4 cavidades com canal em cruz, 1,2 mm, injeção rápida
  - Caixa organizadora: 1 cavidade grande, 3,0 mm, exige força de fechamento alta
  - Engrenagem: 2 cavidades, 4,0 mm, tolerância apertada e risco de rechupe
  - Cabide: 1 cavidade, 2,0 mm, caminho de fluxo longo
- Receita padrão calculada para cada combinação de material e molde (25 combinações)
- Diagnóstico de 11 defeitos com causa e correção: falha, rebarba, rechupe, queima, degradação, umidade, empenamento, linhas de fluxo, contaminação, dosagem irregular e funil vazio
- Sons da máquina sintetizados em tempo real (Web Audio, sem arquivos): bomba hidráulica que muda de tom com a pressão, chiado do fluxo hidráulico, motor da rosca acompanhando a rotação, estalos dos grânulos, travamento do molde, encosto do bico, extração pneumática, queda da peça, purga, contatores das resistências, ventilador do secador e alarmes
- Curva de pressão, peso por ciclo, taxa de refugo e capacidade em peças por hora
- Modo desafio: o processo é desajustado e o aluno precisa produzir 5 peças boas seguidas

## Estrutura
- `web/index.html`: interface e modelo do processo (funciona offline)
- `web/sound.js`: motor de áudio
- `src3d/scene.js`: cena 3D; gere `web/scene3d.js` com `npx esbuild src3d/scene.js --bundle --minify --format=iife --outfile=web/scene3d.js` (requer `npm i three esbuild`)
- `android/`: projeto Android nativo com WebView
- `build.sh`: compila o APK com o Android SDK (build-tools 34), sem Gradle

O modelo físico é simplificado e serve para ensino, não para definir parâmetros reais de produção.
