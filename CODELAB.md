# Codelab: Build an offline AI assistant for QNX developers

**Time:** about 30 minutes  **Level:** beginner to intermediate  **You'll need:** Node.js 18+, [Ollama](https://ollama.com), and a code editor

QNX Neutrino is a real-time operating system used where reliability matters, and it has a learning curve. Developers working on safety-critical or confidential projects often can't paste their code or logs into a cloud chatbot. In this codelab you will run and customize **NeutrinoPilot**, an assistant that explains QNX build errors and tool output and generates starter code, using a model that runs on your own machine.

## What you'll learn

- How a tiny web app can talk to a local language model through Ollama
- How a system prompt can focus a general model on a specialized domain
- How to check AI-generated QNX code before you trust it

## Before you start

1. Install Node.js 18 or newer (`node --version` to check).
2. Install Ollama, then download a model: `ollama pull llama3.1`
3. Optional but recommended: a QNX 8.0 environment for the last step. QNX offers free non-commercial licenses through its QNX Everywhere program; see the QNX website for setup.

## Step 1: Get the project and start it

Clone the repository, open its folder, then:

```
ollama serve        # skip if Ollama is already running
npm start
```

Open http://localhost:3000. The badge in the header should read "Local model (offline)" followed by the model name.

**Checkpoint:** you see three starter cases on the left and an empty chat on the right.

## Step 2: Understand the three pieces

The project has no dependencies, so the whole app is easy to read:

| File | Job |
|---|---|
| `public/index.html` | The chat page: sends your messages and shows the replies |
| `server.js` | Serves the page and forwards your conversation to the model |
| The `SYSTEM` prompt inside `server.js` | Tells the model it is a QNX 8.0 assistant and how to behave |

When you send a message, the page posts the conversation to `/api/chat`. The server adds the system prompt and calls Ollama at `localhost:11434`. Nothing leaves your machine unless you set an `ANTHROPIC_API_KEY`, in which case the badge changes to "Cloud model" so you always know.

## Step 3: Try the three starter cases

Click each case and read the answer critically.

1. **Fix a build error.** The `sys/neutrino.h` error usually means the code was compiled with a host compiler instead of QNX's `qcc` toolchain, or the SDP environment wasn't set up in that terminal.
2. **Read a blocked process.** The assistant should explain what it means when a process is waiting in a message-passing state and suggest where to look next.
3. **Generate starter code.** You should get a server using `name_attach`, a client using `name_open` and `MsgSend`, and build steps.

**Checkpoint:** each answer explains the problem in plain English and ends with a reminder to verify on a QNX target. If an answer names a function or flag you don't recognize, look it up in the QNX documentation before using it.

## Step 4: Shape the assistant with the system prompt

Open `server.js` and find the `SYSTEM` constant. Each line there is a rule the model follows. Try one change at a time and re-run the same question:

- Add a rule such as "Always show the full compile command" and rerun the build-error case.
- Tell it to keep answers under 150 words and see how the style changes.
- Try a larger model: `OLLAMA_MODEL=llama3.1:70b npm start` (needs much more memory).

The rule "if you are not sure, say so and point to the documentation" matters most: a confident wrong answer is worse than an honest "I'm not sure" in embedded work.

## Step 5: Verify generated code on QNX

Never trust generated code just because it reads well.

1. Source your QNX SDP environment script in a new terminal (its location depends on where you installed the SDP).
2. Compile the generated server and client with `qcc`, choosing the target variant that matches your system, for example `-Vgcc_ntox86_64` or `-Vgcc_ntoaarch64le`.
3. Copy the binaries to your QNX 8.0 target or VM, start the server, then run the client.

**Checkpoint:** the client receives the server's reply. If compilation fails, paste the error back into NeutrinoPilot and see whether it can fix its own mistake. Compare against the QNX documentation when it can't.

## Troubleshooting

| Problem | Fix |
|---|---|
| "Cannot reach Ollama" | Run `ollama serve` and confirm the model is downloaded with `ollama list` |
| Slow or timing-out answers | Use a smaller model, or close other heavy programs |
| Wrong or invented QNX details | Check against the official docs, tighten the system prompt, or try a larger model |

## What you built and where to go next

You now have a private, local assistant that explains QNX problems and drafts starter code, and you know how to steer a general model toward a specialized domain and how to verify its output. Ideas for extending it:

- Feed the official QNX documentation to the model so answers cite real pages.
- Stream replies as they are generated instead of waiting for the full answer.
- Add a button that sends compiler output straight from your terminal.
