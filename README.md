# NeutrinoPilot

An AI assistant for QNX Neutrino 8.0 developers. Paste a build error or tool output and get a plain-English explanation and a fix, or ask for starter code such as a message-passing client and server.

By default it runs against a **local model through Ollama**, so no code leaves your machine. A cloud model is used only if you set `ANTHROPIC_API_KEY`; the header badge always shows which one is active.

## Run it

Requires Node 18+ and [Ollama](https://ollama.com).

```
ollama pull llama3.1
ollama serve          # if not already running
npm start             # then open http://localhost:3000
```

Options (environment variables): `OLLAMA_MODEL`, `OLLAMA_URL`, `PORT`, or `ANTHROPIC_API_KEY` (+ `ANTHROPIC_MODEL`) to use a cloud model instead.

## Demo scenarios

Three one-click examples: a build error (`sys/neutrino.h` not found), a blocked process in `pidin`, and generating a name_attach / MsgSend client and server.

## Limits

General-purpose models can get QNX details wrong. The assistant is told to say when it is unsure, but always check generated code and flags against the QNX documentation and test on a QNX 8.0 target.
