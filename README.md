# ECHOS

> Onde o som desenha o espaço.

ECHOS é a adaptação digital de um esporte coletivo inclusivo criado para atletas cegos ou com baixa visão. O jogo utiliza som e vibrações como ferramentas de orientação e estratégia — a visão é opcional, nunca obrigatória.

Duas equipes de 3 jogadores disputam em uma arena octogonal, tentando acertar o Totem de Ressonância adversário com a Esfera Pulso.

## Regras principais

- **3 jogadores por equipe**, 2 tempos de 6 minutos
- O jogador pode conduzir a bola por **até 3 passos** antes de passar ou lançar
- Lançamentos acima da altura dos joelhos não são permitidos
- **Pulso Direto**: 1 ponto (bola atinge o totem diretamente)
- **Onda Dupla**: 2 pontos (bola toca uma lateral antes de atingir o totem)
- Estratégias especiais: **Passo Fantasma** (movimento silencioso) e **Batida Sísmica** (vibração para confundir adversários)

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Frontend | TypeScript, Vite, HTML5 Canvas 2D, Web Audio API |
| Backend (multiplayer) | Node.js, WebSocket (ws) |
| Testes | Vitest |
| Container | Docker Compose |

## Como rodar

### Com Docker (recomendado)

```bash
docker compose up --build -d
```

- Frontend: http://localhost:5173
- Servidor WebSocket: porta 3001

### Sem Docker

**Frontend:**

```bash
npm install
npm run dev
```

**Servidor (multiplayer):**

```bash
cd server
npm install
npm run dev
```

### Testes

```bash
npm test
```

## Modos de jogo

### Single Player

Jogue contra um bot controlado por IA. O bot possui 3 jogadores com papéis dinâmicos (perseguidor, atacante e defensor).

### Against (multiplayer online)

1. Um jogador cria uma sala e recebe um código de 6 caracteres
2. O oponente entra com o código
3. A partida inicia automaticamente quando os dois conectam

O servidor roda a simulação e envia o estado para ambos os clientes via WebSocket.

## Controles

| Tecla | Ação |
|-------|------|
| WASD / Setas | Movimentar jogador |
| Tab | Trocar jogador controlado |
| Espaço | Passe |
| Enter | Lançamento |
| Esc | Pausar |

## Estrutura do projeto

```
echos/
├── src/
│   ├── app/          # game loop, estado do jogo
│   ├── game/         # arena, jogadores, bola, regras, pontuação
│   ├── physics/      # vetores, colisão, movimento
│   ├── audio/        # Web Audio API, cues espaciais, reverb
│   ├── rendering/    # Canvas 2D (arena, jogadores, efeitos)
│   ├── input/        # teclado, mapeamento de controles
│   ├── ai/           # controlador do bot
│   ├── net/          # cliente WebSocket, loop de rede
│   └── ui/           # HUD, menus
├── server/           # backend Node.js + WebSocket
├── tests/            # testes unitários (física, regras, pontuação)
├── CLAUDE.md         # especificação completa do jogo
└── docker-compose.yml
```

## Licença

Projeto em desenvolvimento.
