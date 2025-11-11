import React, { useState, useRef, useEffect } from 'react';

export default function App() {
  const [partial, setPartial] = useState('');
  const [finalText, setFinalText] = useState('');
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);
  const audioCtxRef = useRef(null);
  const processorRef = useRef(null);

  useEffect(() => {
    return () => stopRecording();
  }, []);

  const startRecording = async () => {
    wsRef.current = new WebSocket('ws://localhost:8080');
    wsRef.current.binaryType = 'arraybuffer';

    wsRef.current.onopen = async () => {
      setConnected(true);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioCtxRef.current = new AudioContext();
      const source = audioCtxRef.current.createMediaStreamSource(stream);
      const processor = audioCtxRef.current.createScriptProcessor(4096, 1, 1);
      processor.onaudioprocess = (e) => {
        const input = e.inputBuffer.getChannelData(0);
        const downsampled = downsample(input, audioCtxRef.current.sampleRate, 16000);
        const pcm16 = floatTo16BitPCM(downsampled);
        wsRef.current.send(pcm16.buffer);
      };
      source.connect(processor);
      processor.connect(audioCtxRef.current.destination);
      processorRef.current = processor;
    };

    wsRef.current.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      if (data.type === 'partial') setPartial(data.text);
      if (data.type === 'final') {
        setFinalText((prev) => prev + ' ' + data.text);
        setPartial('');
      }
    };
  };

  const stopRecording = () => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
    }
    if (audioCtxRef.current) audioCtxRef.current.close();
    if (wsRef.current) {
      wsRef.current.send(JSON.stringify({ event: 'close' }));
      wsRef.current.close();
    }
    setConnected(false);
  };

  const downsample = (buffer, srcRate, dstRate) => {
    if (srcRate === dstRate) return buffer;
    const ratio = srcRate / dstRate;
    const newLen = Math.round(buffer.length / ratio);
    const result = new Float32Array(newLen);
    for (let i = 0; i < newLen; i++) {
      const start = Math.round(i * ratio);
      result[i] = buffer[start];
    }
    return result;
  };

  const floatTo16BitPCM = (input) => {
    const buffer = new ArrayBuffer(input.length * 2);
    const view = new DataView(buffer);
    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i]));
      view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return new Int16Array(buffer);
  };

  return (
    <div style={{ padding: 20, fontFamily: 'Arial' }}>
      <h1>Realtime Multilingual Speech-to-Text</h1>
      <button onClick={startRecording} disabled={connected} style={{ marginRight: 10 }}>Start</button>
      <button onClick={stopRecording} disabled={!connected}>Stop</button>

      <div style={{ marginTop: 20 }}>
        <h3>Partial</h3>
        <div style={{ background: '#f2f2f2', padding: 10 }}>{partial}</div>

        <h3>Final Transcript</h3>
        <div style={{ background: '#dff0ff', padding: 10, minHeight: 50 }}>{finalText}</div>
      </div>
    </div>
  );
}
