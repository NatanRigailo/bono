# BONO 2.0

**Blame Others, Never Ourselves.**

An AI-powered race engineer for iRacing.

Named after Peter “Bono” Bonnington, Lewis Hamilton's longtime race engineer, BONO is a telemetry-driven engineering assistant designed to improve driver performance, vehicle setup and race consistency.

Built on the fundamental principles of motorsport:

- If you're slow, it's the setup.
- If you spin, it's the tyres.
- If you crash, it's the other driver.
- If the telemetry disagrees, we'll investigate further.

BONO reads `.ibt` telemetry files locally with Node.js 20 or later. It requires no npm packages, external APIs or background processes. This repository includes shared instructions for Codex and Claude Code, command-line tools and a method for interpreting the data carefully.

## Requirements

- Node.js 20 or later
- iRacing `.ibt` telemetry files
- Optional for coaching: a coding assistant with local file and terminal access

## Getting started

Clone the repository and set your telemetry folder. In WSL, the path is usually under `/mnt/c/Users/...`.

```bash
git clone https://github.com/NatanRigailo/bono.git
cd bono
export BONO_TELEMETRY="/mnt/c/Users/SEU_USUARIO/Documents/iRacing/telemetry"
node scripts/bono.js list
node scripts/bono.js latest brief
node scripts/bono.js latest history
```

Replace `latest` with the path to an `.ibt` file to select a specific recording. `brief` summarizes complete laps that pass the filters for confirmed lap times, incidents, pit lane, reverse gear and data continuity. This selection is an analysis tool and does not establish official iRacing validity.

## Commands

The commands below are arguments to `node scripts/bono.js`.

| Command | Result |
| --- | --- |
| `list` | Lists recordings in the configured folder |
| `latest brief` | Summarizes selected laps |
| `latest history` | Shows the session lap history |
| `latest compare "reference.ibt"` | Compares against the best selected lap from another session with the same driver, car and track |
| `latest detail session.json` | Saves session details as JSON |
| `latest setup` | Shows setup values recorded by the simulator |
| `latest csv lap.csv 19` | Exports samples from the specified lap |
| `latest panel panel.html 19` | Generates a panel for the specified lap |

The lap number is optional for `csv` and `panel`. Use output filenames that do not already exist. CSV and panel load the session into memory, so `brief` and `detail` are better suited to long sessions.

## Using an assistant

The CLI runs independently. For coaching, start your assistant in the repository root from the shell where you set `BONO_TELEMETRY`. In WSL, use the mounted Windows directory shown above. The assistant uses its own account and usage limits. BONO makes no model API calls.

- **Claude Code** — Run `claude`, then enter `/bono analise meu último treino`. The project command under `.claude/skills/bono/` loads the root instructions on demand. `CLAUDE.md` imports the short project guide.
- **Codex** — Open this repository and say “BONO, vamos treinar”. The project guide in `AGENTS.md` directs the assistant to the same instructions.
- **Other assistants** — Ask the assistant to read the root `SKILL.md` and follow it from this folder. It needs permission to run Node and read the selected telemetry.

### Optional Codex installation outside this repository

`SKILL.md` contains BONO's shared instructions. To install it manually, make this folder available as `~/.codex/skills/bono` in the environment where Codex runs. Separate WSL and Windows installations do not sync automatically.

## Local data and privacy

The clone works without personal files. A compatible local data set enables the overhead panel for the Ferrari 296 GT3 at Road America Full. If you already have a personal BONO installation on Windows, import the required files into this clone:

```bash
node scripts/import-local.js "/mnt/c/Users/SEU_USUARIO/.codex/skills/bono"
```

The importer copies references, three laps and an image from USGS NAIP. The image does not determine track limits. Imported data sets, profiles, reports and recordings are excluded from Git. Review staged files before committing, and do not force-add private data.

## Method

See [`references/metodo.md`](references/metodo.md) for the analysis criteria and limitations. BONO helps investigate driving using the available data, but lap selection does not establish official validity.

## Tests

```bash
npm test
```

The test generates a temporary synthetic IBT and checks lap count, moving average and theoretical best lap time. It does not require iRacing or personal files.

## Replay fantasma

Use `node scripts/ghost.js config.json replay.html` para comparar CSVs de voltas completas no mesmo traçado. Caminhos relativos partem da pasta do JSON. Exemplo com tempos ilustrativos em segundos:

~~~json
{
  "title": "Paul Ricard GP",
  "length": 5741,
  "files": [
    {"label":"Piloto","path":"piloto.csv","seconds":124.961},
    {"label":"Referência","path":"referencia.csv","seconds":122.613,"hz":60}
  ],
  "turns":[["T1",0,680],["T2",680,1080]]
}
~~~

O penúltimo arquivo é o piloto, o último é a referência. Aceita uma terceira volta opcional antes dos dois. Use a distância arredondada em metros e trechos opcionais. Para exportações sem SessionTime informe a frequência confirmada em Hz. Os canais esperados são LapDistPct, Speed, Brake, Throttle, Gear, SteeringWheelAngle, VelocityY, VelocityX, Lat e Lon nos formatos do iRacing. Confira se os arquivos correspondem ao mesmo layout.

Por distância, os carros ocupam a mesma fração da volta. Por tempo, os marcadores seguem relógios sincronizados. O interruptor Fantasma vem ligado e sincroniza a largada no início de cada trecho, mantendo a velocidade de entrada original de cada carro. Desligue para alinhar por distância. A diferença em metros usa progresso na pista. O delta em segundos compara passagens pelo mesmo ponto. A ortofoto só é incluída na geração pelo comando panel com a base privada de Road America.
