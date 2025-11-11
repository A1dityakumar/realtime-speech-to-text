const fs = require('fs');
const { WebSocketServer } = require('ws');
const vosk = require('vosk');

const MODEL_PATH =  'vosk-model-small-en-us-0.15';
const SAMPLE_RATE = 16000;

if (!fs.existsSync(MODEL_PATH)) {
  console.error(`Model not found in ${MODEL_PATH}. Download a Vosk model and place it there.`);
  process.exit(1);
}

vosk.setLogLevel(0);
const model = new vosk.Model(MODEL_PATH);
const wss = new WebSocketServer({ port: 8080 });
console.log('Server running on ws://localhost:8080');

wss.on('connection', (ws) => {
  console.log('Client connected');
  const recognizer = new vosk.Recognizer({ model, sampleRate: SAMPLE_RATE });
  recognizer.setWords(true);

  ws.on('message', (message) => {
    if (typeof message === 'string') {
      try {
        const msg = JSON.parse(message);
        if (msg.event === 'close') {
          ws.send(JSON.stringify({ type: 'final', text: recognizer.finalResult().text }));
          recognizer.free();
        }
      } catch {}
      return;
    }

    const buffer = Buffer.from(message);
    const hasResult = recognizer.acceptWaveform(buffer);
    if (hasResult) {
      ws.send(JSON.stringify({ type: 'final', text: recognizer.result().text }));
    } else {
      ws.send(JSON.stringify({ type: 'partial', text: recognizer.partialResult().partial }));
    }
  });

  ws.on('close', () => {
    recognizer.free();
    console.log('Client disconnected');
  });
});
