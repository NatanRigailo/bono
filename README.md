# BONO 2.0

**Blame Others, Never Ourselves.**

An AI-powered race engineer for iRacing.

Named after Peter “Bono” Bonnington, Lewis Hamilton's longtime race engineer, BONO is a telemetry-driven engineering assistant designed to improve driver performance, vehicle setup and race consistency.

Built on the fundamental principles of motorsport:

- If you're slow, it's the setup.
- If you spin, it's the tyres.
- If you crash, it's the other driver.
- If the telemetry disagrees, we'll investigate further.

BONO reads `.ibt` telemetry files locally with Node.js 20 or later. It requires no npm packages, external APIs or background processes. This repository includes the Codex skill, command-line tools and a method for interpreting the data carefully.

## Requisitos

- Node.js 20 ou superior
- Gravações de telemetria `.ibt` do iRacing
- Codex, caso queira usar as instruções da skill

## Começar

Clone o repositório e defina a pasta de telemetria. No WSL, o caminho costuma ficar sob `/mnt/c/Users/...`.

```bash
git clone https://github.com/NatanRigailo/bono.git
cd bono
export BONO_TELEMETRY="/mnt/c/Users/SEU_USUARIO/Documents/iRacing/telemetry"
node scripts/bono.js list
node scripts/bono.js latest brief
node scripts/bono.js latest history
```

Substitua `latest` pelo caminho de um arquivo `.ibt` para selecionar uma gravação específica. `brief` resume voltas completas que atendem aos filtros de tempo confirmado, incidentes, boxes, ré e continuidade dos dados. A seleção é uma ferramenta de análise, não uma validação oficial do iRacing.

## Comandos

Os comandos abaixo são usados depois de `node scripts/bono.js`.

| Comando | Resultado |
| --- | --- |
| `list` | Lista gravações disponíveis na pasta configurada |
| `latest brief` | Resumo das voltas selecionadas |
| `latest history` | Histórico de voltas da sessão |
| `latest compare "referencia.ibt"` | Compara com a melhor volta selecionada de outra sessão do mesmo piloto, carro e circuito |
| `latest detail treino.json` | Salva detalhes da sessão em JSON |
| `latest setup` | Mostra ajustes registrados pelo simulador |
| `latest csv volta.csv 19` | Exporta amostras da volta indicada |
| `latest panel painel.html 19` | Gera um painel da volta indicada |

O número da volta é opcional nos comandos `csv` e `panel`. Use nomes de saída que ainda não existam. CSV e painel carregam a sessão em memória, então prefira `brief` e `detail` para sessões longas.

## Skill do Codex

O arquivo `SKILL.md` contém as instruções do BONO para uso com o Codex. Para instalar manualmente, disponibilize esta pasta como `~/.codex/skills/bono` no ambiente onde o Codex executa. Instalações separadas no WSL e no Windows não se sincronizam automaticamente.

## Dados locais e privacidade

O clone funciona sem arquivos pessoais. Uma base local compatível habilita o painel aéreo da Ferrari 296 GT3 em Road America Full. Se você já tem uma instalação pessoal do BONO no Windows, importe os arquivos necessários para este clone:

```bash
node scripts/import-local.js "/mnt/c/Users/SEU_USUARIO/.codex/skills/bono"
```

O importador recupera referências, três voltas e uma imagem do USGS NAIP. A imagem não determina limites de pista. Bases importadas, perfis, relatórios e gravações ficam fora do Git. Revise o que será publicado antes de criar commits e não force a inclusão de dados privados.

## Método

Consulte [`references/metodo.md`](references/metodo.md) para os critérios e limites de interpretação. BONO ajuda a investigar a pilotagem com os dados disponíveis, mas a seleção de voltas não comprova validade oficial.

## Teste

```bash
npm test
```

O teste gera um IBT sintético temporário e verifica contagem, média móvel e tempo ideal. Não requer iRacing nem arquivos pessoais.
