/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Search, Printer, FileText, ChevronRight, CheckCircle2, ChevronDown, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { StudyRecord, Subject } from '../types';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

import { getStudyRecords, removeStudyRecord } from '../services/firebase';

export default function HistoryPage() {
  const [records, setRecords] = useState<StudyRecord[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchRecords();
  }, []);

  const fetchRecords = async () => {
    setIsLoading(true);
    try {
      const data = await getStudyRecords();
      setRecords(data);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const toggleAll = () => {
    if (selectedIds.size === filteredRecords.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredRecords.map(r => r.id)));
    }
  };

  const deleteRecord = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('确定要删除这条记录吗？')) {
      try {
        await removeStudyRecord(id);
        setRecords(records.filter(r => r.id !== id));
        const newSelected = new Set(selectedIds);
        newSelected.delete(id);
        setSelectedIds(newSelected);
      } catch (err) {
        alert('删除失败');
      }
    }
  };

  const exportSelection = async () => {
    if (selectedIds.size === 0) return;
    setIsExporting(true);
    
    // Create a temporary container for rendering PDF content
    const exportContainer = document.createElement('div');
    exportContainer.style.position = 'absolute';
    exportContainer.style.left = '-9999px';
    exportContainer.style.top = '0';
    exportContainer.style.width = '210mm'; // A4 width
    exportContainer.className = "bg-white p-10 font-sans";
    document.body.appendChild(exportContainer);

    const selectedRecords = records.filter(r => selectedIds.has(r.id));
    
    exportContainer.innerHTML = `
      <h1 style="font-size: 24px; font-weight: bold; margin-bottom: 30px; text-align: center; color: #10b981;">错题复习打印件</h1>
      ${selectedRecords.map((record, index) => `
        <div style="margin-bottom: 40px; page-break-inside: avoid; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px;">
          <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 15px;">
            <span style="background: #ecfdf5; color: #059669; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: bold;">${record.subject}</span>
            <span style="background: #fffbeb; color: #d97706; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: bold;">${record.knowledgePoint}</span>
          </div>
          
          <div style="margin-bottom: 20px;">
            <h3 style="font-size: 14px; font-weight: bold; color: #64748b; margin-bottom: 8px;">【原错题】</h3>
            <p style="font-size: 14px; line-height: 1.6; color: #1e293b;">${record.originalQuestion.content}</p>
            ${record.originalQuestion.options ? `<div style="margin-top: 10px; display: grid; gap: 5px;">${record.originalQuestion.options.map(opt => `<div style="font-size: 13px; color: #475569;">${opt}</div>`).join('')}</div>` : ''}
            <div style="margin-top: 10px; font-weight: bold; color: #059669; font-size: 13px;">答案：${record.originalQuestion.answer}</div>
          </div>

          <h3 style="font-size: 14px; font-weight: bold; color: #d97706; margin-bottom: 15px; border-top: 1px dashed #e2e8f0; pt-15">【举一反三练习】</h3>
          ${record.variations.map((v, vi) => `
            <div style="margin-bottom: 20px;">
              <div style="font-weight: bold; font-size: 13px; margin-bottom: 5px;">练习题 ${vi + 1}</div>
              <p style="font-size: 14px; line-height: 1.6; color: #1e293b; margin-bottom: 5px;">${v.content}</p>
              ${v.options ? `<div style="margin-bottom: 10px; display: grid; gap: 5px;">${v.options.map(opt => `<div style="font-size: 13px; color: #475569;">${opt}</div>`).join('')}</div>` : ''}
              <div style="margin-bottom: 5px; font-weight: bold; font-size: 12px; color: #059669;">参考答案：${v.answer}</div>
              <div style="background: #f8fafc; padding: 10px; border-radius: 8px; border-left: 3px solid #10b981;">
                <div style="font-size: 11px; font-weight: bold; color: #64748b; margin-bottom: 3px;">易错点/解析：</div>
                <p style="font-size: 12px; color: #475569; line-height: 1.5;">${v.analysis}</p>
              </div>
            </div>
          `).join('')}
        </div>
      `).join('')}
    `;

    try {
      const canvas = await html2canvas(exportContainer, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`错题本复习_${new Date().toLocaleDateString()}.pdf`);
    } catch (err) {
      console.error(err);
      alert('生成 PDF 失败');
    } finally {
      document.body.removeChild(exportContainer);
      setIsExporting(false);
    }
  };

  const filteredRecords = records.filter(r => 
    r.knowledgePoint.includes(searchTerm) || 
    r.subject.includes(searchTerm) ||
    r.originalQuestion.content.includes(searchTerm)
  );

  return (
    <div className="flex flex-col h-full bg-slate-50">
      {/* Action Bar */}
      <div className="bg-white border-b border-slate-100 p-4 sticky top-12 z-20 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="搜索学科、知识点或内容..."
            className="w-full bg-slate-100 border-none rounded-xl pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 transition-all font-medium"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-between">
          <button 
            onClick={toggleAll}
            className="text-sm font-bold text-slate-500 flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-slate-50"
          >
            <div className={cn(
              "w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors",
              selectedIds.size === filteredRecords.length && filteredRecords.length > 0 
                ? "bg-emerald-600 border-emerald-600 outline-none" 
                : "border-slate-300 bg-white"
            )}>
              {selectedIds.size === filteredRecords.length && filteredRecords.length > 0 && (
                <CheckCircle2 className="w-4 h-4 text-white" />
              )}
            </div>
            {selectedIds.size === filteredRecords.length && filteredRecords.length > 0 ? "取消全选" : "全选"}
          </button>

          <button
            onClick={exportSelection}
            disabled={selectedIds.size === 0 || isExporting}
            className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 shadow-lg shadow-emerald-100 disabled:opacity-50 disabled:shadow-none hover:bg-emerald-700 active:scale-95 transition-all"
          >
            {isExporting ? <RotateCw className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4" />}
            导出 PDF (${selectedIds.size})
          </button>
        </div>
      </div>

      {/* Records List */}
      <div className="p-4 space-y-3">
        {filteredRecords.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-2">
            <FileText className="w-12 h-12 opacity-20" />
            <p className="text-sm">暂无错题记录</p>
          </div>
        ) : (
          filteredRecords.map((record) => (
            <motion.div
              layout
              key={record.id}
              onClick={() => toggleSelect(record.id)}
              className={cn(
                "bg-white rounded-2xl p-4 shadow-sm border transition-all cursor-pointer",
                selectedIds.has(record.id) ? "border-emerald-500 ring-1 ring-emerald-500" : "border-slate-100"
              )}
            >
              <div className="flex gap-4">
                <div className="flex flex-col pt-1">
                  <div className={cn(
                    "w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors",
                    selectedIds.has(record.id) ? "bg-emerald-600 border-emerald-600" : "border-slate-200 bg-slate-50"
                  )}>
                    {selectedIds.has(record.id) && <CheckCircle2 className="w-4 h-4 text-white" />}
                  </div>
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-black rounded uppercase">
                      {record.subject}
                    </span>
                    <span className="text-xs font-bold text-slate-400">
                      {new Date(record.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  
                  <div className="space-y-1">
                    <h4 className="font-bold text-slate-800 text-sm truncate">{record.knowledgePoint}</h4>
                    <p className="text-slate-500 text-xs line-clamp-2 leading-relaxed">
                      {record.originalQuestion.content}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center gap-3">
                      <div className="flex -space-x-1">
                        {[1, 2, 3].map(i => (
                          <div key={i} className="w-5 h-5 rounded-full bg-amber-100 border-2 border-white flex items-center justify-center text-[8px] font-bold text-amber-600">
                            {i}
                          </div>
                        ))}
                      </div>
                      <span className="text-[10px] font-bold text-slate-400">3 道举一反三题目</span>
                    </div>
                    <button 
                      onClick={(e) => deleteRecord(record.id, e)}
                      className="p-2 text-slate-300 hover:text-rose-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>
      
      {/* Loading overlay for PDF generation */}
      <AnimatePresence>
        {isExporting && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-white/80 backdrop-blur-sm z-[100] flex flex-col items-center justify-center gap-4"
          >
            <div className="w-16 h-16 relative">
              <div className="absolute inset-0 border-4 border-emerald-100 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-t-emerald-600 rounded-full animate-spin"></div>
            </div>
            <div className="text-center">
              <p className="text-emerald-700 font-bold">正在整理 PDF 排版...</p>
              <p className="text-slate-400 text-xs mt-1">这可能需要几秒钟，请稍候</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function RotateCw(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
    </svg>
  );
}
