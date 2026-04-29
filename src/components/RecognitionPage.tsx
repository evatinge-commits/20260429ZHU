/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { Camera, Upload, RotateCw, Sparkles, Check, ChevronRight, Edit3, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { recognizeQuestion, generateVariations, RecognitionResult } from '../services/gemini';
import { Subject, Question, StudyRecord } from '../types';
import { cn } from '../lib/utils';
import { saveStudyRecord } from '../services/firebase';

export default function RecognitionPage() {
  const [image, setImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [step, setStep] = useState<'upload' | 'recognize' | 'generate'>('upload');
  const [ocrResult, setOcrResult] = useState<RecognitionResult | null>(null);
  const [variations, setVariations] = useState<Question[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        setStep('recognize');
        handleStartRecognition(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStartRecognition = async (base64: string) => {
    setIsProcessing(true);
    try {
      const base64Data = base64.split(',')[1];
      const result = await recognizeQuestion(base64Data);
      setOcrResult(result);
    } catch (error) {
      console.error('Recognition error:', error);
      alert('识别失败，请重试');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleStartGeneration = async () => {
    if (!ocrResult) return;
    setIsGenerating(true);
    try {
      const vars = await generateVariations(ocrResult.knowledgePoint, ocrResult.subject, ocrResult.content);
      setVariations(vars);
      setStep('generate');
    } catch (error) {
      console.error('Generation error:', error);
      alert('生成举一反三失败，请重试');
    } finally {
      setIsGenerating(false);
    }
  };

  const saveRecord = async () => {
    if (!ocrResult || variations.length === 0) return;
    
    setIsProcessing(true);
    try {
      const record: Omit<StudyRecord, 'id'> = {
        userId: 'temp', // Handled by service if authenticated
        subject: ocrResult.subject,
        knowledgePoint: ocrResult.knowledgePoint,
        originalQuestion: {
          content: ocrResult.content,
          options: ocrResult.options,
          answer: ocrResult.answer,
          analysis: '原题解析',
        },
        variations: variations,
        createdAt: Date.now(),
      };

      await saveStudyRecord(record);
      
      alert('已保存到错题本');
      setStep('upload');
      setImage(null);
      setOcrResult(null);
      setVariations([]);
    } catch (error) {
      console.error('Save error:', error);
      alert('保存失败');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="p-4 flex flex-col gap-6">
      {/* Upload Section */}
      {step === 'upload' && (
        <motion.div
           initial={{ opacity: 0 }}
           animate={{ opacity: 1 }}
           className="flex flex-col items-center justify-center p-10 bg-white border-2 border-dashed border-slate-300 rounded-2xl gap-4 cursor-pointer hover:border-emerald-500 hover:bg-emerald-50 transition-all"
           onClick={() => fileInputRef.current?.click()}
        >
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
            <Camera className="w-8 h-8" />
          </div>
          <div className="text-center">
            <h3 className="font-bold text-slate-800">拍照或上传错题</h3>
            <p className="text-sm text-slate-500 mt-1">支持全科识别，精准提取知识点</p>
          </div>
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*" 
            onChange={handleImageUpload} 
          />
        </motion.div>
      )}

      {/* Processing State */}
      {isProcessing && (
        <div className="flex flex-col items-center justify-center p-12 gap-4">
          <RotateCw className="w-10 h-10 text-emerald-600 animate-spin" />
          <p className="text-slate-600 font-medium tracking-wide">AI 正在识别题目中...</p>
        </div>
      )}

      {/* Recognition Results */}
      {step === 'recognize' && !isProcessing && ocrResult && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
          {image && (
            <div className="rounded-xl overflow-hidden border border-slate-200 shadow-sm relative group">
              <img src={image} alt="Original" className="w-full max-h-48 object-cover" />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                <button onClick={() => setStep('upload')} className="bg-white/90 px-3 py-1.5 rounded-full text-xs font-bold text-slate-800 flex items-center gap-1">
                  <RotateCw className="w-3 h-3" /> 重选
                </button>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-xs font-bold rounded">
                  {ocrResult.subject}
                </div>
                <h4 className="font-bold text-slate-800">识别结果</h4>
              </div>
              <Edit3 className="w-4 h-4 text-slate-400 cursor-pointer" />
            </div>

            <div className="space-y-3">
              <div className="text-slate-700 text-sm leading-relaxed whitespace-pre-wrap">
                {ocrResult.content}
              </div>
              
              {ocrResult.options && ocrResult.options.length > 0 && (
                <div className="grid grid-cols-1 gap-2">
                  {ocrResult.options.map((opt, i) => (
                    <div key={i} className="text-sm text-slate-600 bg-slate-50 p-2 rounded border border-slate-100">
                      {opt}
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-4 border-t border-slate-50">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">标准答案</div>
                <div className="text-emerald-700 font-bold">{ocrResult.answer}</div>
              </div>

              <div className="pt-2">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">考察知识点</div>
                <div className="inline-block px-3 py-1 bg-amber-50 text-amber-700 text-sm font-medium rounded-full border border-amber-100">
                  {ocrResult.knowledgePoint}
                </div>
              </div>
            </div>

            <button
              onClick={handleStartGeneration}
              disabled={isGenerating}
              className="w-full bg-emerald-600 text-white rounded-xl py-3.5 font-bold flex items-center justify-center gap-2 hover:bg-emerald-700 active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {isGenerating ? (
                <RotateCw className="w-5 h-5 animate-spin" />
              ) : (
                <Sparkles className="w-5 h-5" />
              )}
              生成举一反三题目
            </button>
          </div>
        </motion.div>
      )}

      {/* Variations Results */}
      {step === 'generate' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <div className="flex items-center justify-between px-1">
             <h3 className="font-bold text-slate-800 flex items-center gap-2">
               <Sparkles className="w-5 h-5 text-amber-500" />
               举一反三推荐
             </h3>
             <button 
               onClick={handleStartGeneration}
               className="text-xs font-bold text-emerald-600 flex items-center gap-1 bg-emerald-50 px-3 py-1 rounded-full"
             >
               <RotateCw className="w-3 h-3" /> 重新生成
             </button>
          </div>

          <div className="space-y-4">
            {variations.map((q, i) => (
              <div key={i} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-500">
                    {i + 1}
                  </div>
                  <span className="text-sm font-bold text-slate-400">相似题</span>
                </div>
                <p className="text-slate-800 text-sm whitespace-pre-wrap">{q.content}</p>
                
                {q.options && (
                   <div className="grid grid-cols-1 gap-2">
                    {q.options.map((opt, oi) => (
                      <div key={oi} className="text-xs text-slate-600 bg-slate-50 p-2 rounded">
                        {opt}
                      </div>
                    ))}
                   </div>
                )}

                <div className="mt-4 p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                   <div className="text-xs font-bold text-emerald-800 mb-1">答案 & 解析</div>
                   <div className="text-sm text-emerald-900 font-medium mb-2">答案: {q.answer}</div>
                   <p className="text-xs text-emerald-700 leading-relaxed italic">
                     <span className="font-bold mr-1">易错点分析:</span>
                     {q.analysis}
                   </p>
                </div>
              </div>
            ))}
          </div>

          <div className="fixed bottom-20 left-4 right-4 grid grid-cols-2 gap-3 transition-transform">
            <button
              onClick={() => setStep('recognize')}
              className="bg-slate-200 text-slate-700 rounded-xl py-3 font-bold hover:bg-slate-300 transition-colors"
            >
              返回修改
            </button>
            <button
              onClick={saveRecord}
              className="bg-emerald-600 text-white rounded-xl py-3 font-bold flex items-center justify-center gap-2 hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200"
            >
              <Check className="w-5 h-5" />
              保存错题本
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
