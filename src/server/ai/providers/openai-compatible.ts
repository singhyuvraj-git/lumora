import "server-only";
import { OpenAIProvider } from "./openai";

export class OpenAICompatibleProvider extends OpenAIProvider {
  constructor() {
    super({
      id: "openai-compatible",
      apiKey: process.env.OPENAI_COMPATIBLE_API_KEY?.trim() || "",
      model: process.env.OPENAI_COMPATIBLE_MODEL?.trim() || "",
      baseUrl: process.env.OPENAI_COMPATIBLE_BASE_URL?.trim() || "",
    });
  }
}
