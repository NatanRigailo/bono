# BONO 2.0

Engenheiro de pista para iRacing. A skill orienta o Codex e os scripts processam telemetria localmente com Node.js 20 ou superior. Não há dependências npm, chamadas de API ou monitoramento em segundo plano.

## Começar no WSL

Na raiz do repositório, ajuste o caminho para a pasta do iRacing no Windows.

~~~bash
export BONO_TELEMETRY="/mnt/c/Users/SEU_USUARIO/Documents/iRacing/telemetry"
node scripts/bono.js list
node scripts/bono.js latest brief
node scripts/bono.js latest history
~~~

Substitua latest pelo caminho de uma gravação .ibt para escolher a sessão. O comando brief usa leitura incremental e seleciona voltas completas com tempo confirmado, sem incidentes novos, boxes, ré ou lacunas detectadas. Isso não comprova validade oficial. Consulte [o método](references/metodo.md) para interpretar os resultados.

| Comando após node scripts/bono.js | Resultado |
|---|---|
| latest compare "referencia.ibt" | Delta contra a melhor volta selecionada de outra sessão do mesmo piloto, carro e circuito |
| latest detail treino.json | Dados detalhados da sessão |
| latest setup | Ajustes registrados pelo simulador |
| latest csv volta.csv 19 | Amostras da volta 19 |
| latest panel painel.html 19 | Painel de Road America com base local opcional |

O número da volta é opcional. Use arquivos de destino novos. Para sessões longas prefira brief e detail. O painel e o CSV carregam a sessão em memória.

## Skill no Codex

A raiz contém SKILL.md. Para uma instalação nova, disponibilize a pasta como ~/.codex/skills/bono no ambiente em que o Codex executa. O clone no WSL e uma instalação separada no Windows não sincronizam automaticamente.

## Dados locais

O clone funciona sem o perfil pessoal. O painel aéreo da Ferrari 296 GT3 em Road America Full requer uma base compatível. Se já tiver a instalação pessoal do BONO no Windows, importe os dados locais uma vez no clone novo.

~~~bash
node scripts/import-local.js "/mnt/c/Users/SEU_USUARIO/.codex/skills/bono"
~~~

O comando recupera as referências, as três voltas e a foto da instalação existente. A foto é do [USGS NAIP](https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer). O mapa não determina limites de 1x. A base gerada, o perfil, os relatórios e as gravações ficam fora do Git. Revise os arquivos em stage antes de publicar. Não use git add -f para dados privados.

## Teste

~~~bash
node tests/stint.js
~~~

O teste cria um IBT sintético temporário com três horas a 60 Hz e valida contagem, média móvel e tempo ideal. Não precisa do simulador nem dos arquivos pessoais.
