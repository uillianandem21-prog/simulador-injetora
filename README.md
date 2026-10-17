# Simulador de Injetora Industrial

App Android (APK) de treinamento que simula uma injetora de plástico de 150 t.

## Recursos
- Animação da máquina: fechamento, unidade de injeção, rosca, resistências, funil e porta de segurança
- Ciclo completo: fechar, avanço, injeção, recalque, resfriamento com dosagem, abrir e extração
- Modos manual, semiautomático e automático; emergência e bloqueio de partida a frio
- 5 materiais (PP, PEAD, ABS, PA6, PC) com janelas de processo, secagem e purga
- Diagnóstico de 11 defeitos com causa e correção: falha, rebarba, rechupe, queima, degradação, umidade, empenamento, linhas de fluxo, contaminação, dosagem irregular e funil vazio
- Curva de pressão, peso por ciclo, taxa de refugo e capacidade em peças por hora
- Modo desafio: o processo é desajustado e o aluno precisa produzir 5 peças boas seguidas

## Estrutura
- `web/index.html`: simulador completo (HTML, CSS e JS, funciona offline)
- `android/`: projeto Android nativo com WebView
- `build.sh`: compila o APK com o Android SDK (build-tools 34), sem Gradle

O modelo físico é simplificado e serve para ensino, não para definir parâmetros reais de produção.
