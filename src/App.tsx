/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Camera, BookOpen, Clock, Settings, Printer, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import RecognitionPage from './components/RecognitionPage';
import HistoryPage from './components/HistoryPage';

type Tab = 'recognition' | 'history';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('recognition');

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-4 py-3 sticky top-0 z-10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-emerald-600" />
          <h1 className="text-lg font-bold text-slate-800">错题举一反三打印机</h1>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-auto pb-20">
        <AnimatePresence mode="wait">
          {activeTab === 'recognition' ? (
            <motion.div
              key="recognition"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <RecognitionPage />
            </motion.div>
          ) : (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <HistoryPage />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex justify-around items-center h-16 px-4 z-10">
        <button
          onClick={() => setActiveTab('recognition')}
          className={`flex flex-col items-center gap-1 transition-colors ${
            activeTab === 'recognition' ? 'text-emerald-600' : 'text-slate-400'
          }`}
        >
          <Camera className="w-6 h-6" />
          <span className="text-xs font-medium">错题识别</span>
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`flex flex-col items-center gap-1 transition-colors ${
            activeTab === 'history' ? 'text-emerald-600' : 'text-slate-400'
          }`}
        >
          <Clock className="w-6 h-6" />
          <span className="text-xs font-medium">错题本</span>
        </button>
      </nav>
    </div>
  );
}

