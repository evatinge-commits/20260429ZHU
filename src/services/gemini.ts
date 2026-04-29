import { GoogleGenAI, Type } from "@google/genai";
import { Subject, Question } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface RecognitionResult {
  content: string;
  options?: string[];
  answer: string;
  knowledgePoint: string;
  subject: Subject;
}

export async function recognizeQuestion(base64Image: string): Promise<RecognitionResult> {
  const prompt = `你是一个专业的全科错题分析专家。请分析这张图片中的错题，提取出以下信息并以 JSON 格式返回：
1. content: 题目正文（不包含选项和答案）。
2. options: 如果是选择题，提取选项列表；如果不是，返回空列表。
3. answer: 标准答案。
4. knowledgePoint: 核心知识点（如“一元二次方程根的判别式”）。
5. subject: 学科（从以下选项中选择：数学, 语文, 英语, 物理, 化学, 生物, 历史, 地理, 政治, 其他）。

请务必保证 JSON 格式正确。`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        parts: [
          { inlineData: { data: base64Image, mimeType: "image/jpeg" } },
          { text: prompt },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          content: { type: Type.STRING },
          options: { type: Type.ARRAY, items: { type: Type.STRING } },
          answer: { type: Type.STRING },
          knowledgePoint: { type: Type.STRING },
          subject: { type: Type.STRING },
        },
        required: ["content", "answer", "knowledgePoint", "subject"],
      },
    },
  });

  return JSON.parse(response.text);
}

export async function generateVariations(
  knowledgePoint: string,
  subject: Subject,
  originalContent: string
): Promise<Question[]> {
  const prompt = `基于知识点“${knowledgePoint}”和学科“${subject}”，并参考原题“${originalContent}”，生成 3 道“举一反三”的相似题目。
要求：
1. 覆盖同一知识点的不同角度或变式。
2. 难度与原题相当或略有梯度。
3. 每道题包含：题目内容(content)、选项(options, 如果适用)、正确答案(answer)、侧重易错点的详细解析(analysis)。
4. 解析中应包含“易错点提示”或“常见错误分析”。`;

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview", // Use Pro for higher quality variations
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            content: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            answer: { type: Type.STRING },
            analysis: { type: Type.STRING },
          },
          required: ["content", "answer", "analysis"],
        },
      },
    },
  });

  return JSON.parse(response.text);
}
