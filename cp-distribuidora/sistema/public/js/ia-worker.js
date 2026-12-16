// Roda o modelo de IA da prévia fora da tela, para o sistema não travar enquanto ela pensa.
import { WebWorkerMLCEngineHandler } from '/vendor/web-llm/index.js';

const motor = new WebWorkerMLCEngineHandler();
self.onmessage = (m) => motor.onmessage(m);
