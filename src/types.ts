/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum Subject {
  MATH = "数学",
  CHINESE = "语文",
  ENGLISH = "英语",
  PHYSICS = "物理",
  CHEMISTRY = "化学",
  BIOLOGY = "生物",
  HISTORY = "历史",
  GEOGRAPHY = "地理",
  POLITICS = "政治",
  OTHER = "其他",
}

export interface Question {
  content: string;
  options?: string[];
  answer: string;
  analysis: string; // Analysis focusing on common mistakes
}

export interface StudyRecord {
  id: string;
  userId: string;
  subject: Subject;
  knowledgePoint: string;
  originalQuestion: Question;
  variations: Question[];
  createdAt: number;
  imageUrls?: string[]; // Store original images if any
}
