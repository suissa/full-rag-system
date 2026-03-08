import { EmbeddingProvider, LLMProvider, EmbeddingVector } from "../types/core";
import { OpenAI } from "openai";

export class OpenAIProvider implements EmbeddingProvider, LLMProvider {
  private readonly client: OpenAI;

  constructor(apiKey: string) {
    if (!apiKey) throw new Error("OpenAI API Key is required");
    this.client = new OpenAI({ apiKey });
  }

  public async embed(text: string): Promise<EmbeddingVector> {
    const response = await this.client.embeddings.create({
      model: "text-embedding-3-small",
      input: text,
    });
    return response.data[0].embedding as EmbeddingVector;
  }

  public async complete(prompt: string): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
    });
    return response.choices[0].message.content || "";
  }
}
