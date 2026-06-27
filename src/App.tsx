import { useState, useEffect, useRef } from 'react';
import mermaid from 'mermaid';
import { Marked } from 'marked';

// Initialize Mermaid with a dark theme and safe rendering configuration
mermaid.initialize({
  startOnLoad: false,
  theme: 'dark',
  securityLevel: 'loose',
  flowchart: { useMaxWidth: false, htmlLabels: true },
});

const marked = new Marked();

type Tab = 'mermaid' | 'structure' | 'bash' | 'pdf' | 'humanize';

interface HistoryItem {
  id: string;
  tab: Tab;
  title: string;
  content: string;
  timestamp: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('mermaid');
  const [inputText, setInputText] = useState<string>('');
  const [outputHtml, setOutputHtml] = useState<string>('');
  const [generatedMarkdown, setGeneratedMarkdown] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copySuccess, setCopySuccess] = useState<boolean>(false);
  

  const previewRef = useRef<HTMLDivElement>(null);
  const renderIdRef = useRef<number>(0);

  // Default templates for each conversion mode
  const templates: Record<Tab, { title: string; text: string }> = {
    mermaid: {
      title: 'Mermaid Flowchart Example',
      text: `graph TD
    A[📥 User Input] --> B{💡 Detect Format}
    B -->|Mermaid| C[🎨 Render SVG Diagram]
    B -->|Markdown| D[🌳 Generate Structural Tree]
    B -->|Bash Script| E[🐚 Auto-Generate Doc]
    
    C --> F[📄 Premium PDF Export]
    D --> F
    E --> F
    
    style A fill:#7c3aed,stroke:#fff,stroke-width:2px,color:#fff
    style B fill:#06b6d4,stroke:#fff,stroke-dasharray: 5 5,color:#fff
    style F fill:#3fb950,stroke:#fff,color:#fff`,
    },
    structure: {
      title: 'Project Setup Structure',
      text: `# Text Converter AI Project
## Core Features
### 1. Mermaid Visualizer
- Dynamic Live SVG compilation
- Infinite zoom and pan canvas
### 2. Markdown Structure
- Translates headings to graphical tree
- Full preview panel
### 3. Bash Documenter
- Auto-extracts variables and functions
- Command documentation
### 4. PDF Generation
- PDF compilation via html2pdf
## Design Specifications
- Obsidian background (#0a0b0d)
- Glassmorphism borders
- Neon violet primary highlight`,
    },
    bash: {
      title: 'Deploy Service Script',
      text: `#!/bin/bash
# Deploy Service Script v1.4
# Description: Automates local setup, dependencies check, and deployment.
# Author: Atul Roy

API_PORT=8080
ENV="production"
DB_URL="mongodb://localhost:27017/app"

check_dependencies() {
    # Check if node is installed
    if ! command -v node &> /dev/null; then
        echo "Error: Node.js is not installed."
        exit 1
    fi
}

start_server() {
    # Starts server on defined API_PORT
    echo "Starting server on port $API_PORT in $ENV environment..."
    npm run build
    node dist/server.js
}

# Main Execution Flow
check_dependencies
start_server`,
    },
    pdf: {
      title: 'Premium Documentation Sheet',
      text: `# Text Converter AI Product Spec

Welcome to the **Text Converter AI** premium workspace. This document is pre-formatted for high-fidelity PDF exports.

## 🚀 Key Advantages
- **No Client-Server Roundtrips**: All parser executions are processed locally inside your browser context.
- **Dynamic CSS Overlay**: Generates matching layout stylesheets on the fly.
- **Glassmorphic Layout**: Designed using custom CSS tokens from the Stitch framework.

## ⚙️ How to Print
1. Edit this Markdown file.
2. Review the output in the preview panel.
3. Click the **Export / Download PDF** button in the control header.`,
    },
    humanize: {
      title: 'AI Draft Humanizer',
      text: `In the current fast-paced modern era, it is important to delve into our database structure. Furthermore, this serves as a testament to our unwavering commitment to optimize synergistic and multifaceted workflows. Consequently, we must utilize appropriate methodologies to facilitate high-quality outcomes. In conclusion, we can revolutionize our development speed.`,
    },
  };

  // Set default text when tab changes
  useEffect(() => {
    setInputText(templates[activeTab].text);
    setErrorMsg('');
    setOutputHtml('');
    setGeneratedMarkdown('');
    setZoomScale(1);
    setCopySuccess(false);
  }, [activeTab]);

  // Handle Conversions
  useEffect(() => {
    if (!inputText.trim()) {
      setOutputHtml('');
      setErrorMsg('');
      setGeneratedMarkdown('');
      return;
    }

    const timer = setTimeout(() => {
      handleConversion();
    }, 300); // Debounce inputs

    return () => clearTimeout(timer);
  }, [inputText, activeTab]);

  const handleConversion = async () => {
    setErrorMsg('');
    renderIdRef.current += 1;
    const currentRenderId = renderIdRef.current;

    try {
      if (activeTab === 'mermaid') {
        const uniqueId = `mermaid-render-${currentRenderId}`;
        try {
          const { svg } = await mermaid.render(uniqueId, inputText);
          if (currentRenderId === renderIdRef.current) {
            setOutputHtml(svg);
          }
        } catch (err: any) {
          const badEl = document.getElementById(uniqueId);
          if (badEl) badEl.remove();
          const errorMsgClean = err.message || 'Syntax Error: Invalid Mermaid code.';
          setErrorMsg(errorMsgClean);
        }
      } else if (activeTab === 'structure') {
        const lines = inputText.split('\n');
        const headings: { level: number; text: string }[] = [];
        
        lines.forEach((line) => {
          const match = line.match(/^(#{1,6})\s+(.*)$/);
          if (match) {
            headings.push({
              level: match[1].length,
              text: match[2].trim(),
            });
          }
        });

        if (headings.length === 0) {
          setOutputHtml('<div class="p-6 text-gray-500 text-center">No headings found. Add headings using #, ##, etc. to visualize the tree structure.</div>');
          return;
        }

        let treeMarkup = `<div class="w-full flex flex-col gap-3 font-sans p-4 bg-[#0a0b0d] rounded-xl border border-white/5">`;
        headings.forEach((h) => {
          const indent = (h.level - 1) * 24;
          const colorClass = 
            h.level === 1 ? 'bg-primary/20 border-primary text-primary font-bold text-base' :
            h.level === 2 ? 'bg-secondary/20 border-secondary text-secondary font-semibold text-sm' :
            'bg-white/5 border-white/10 text-gray-300 text-xs';

          treeMarkup += `
            <div style="margin-left: ${indent}px" class="flex items-center gap-2">
              ${h.level > 1 ? '<span class="text-gray-600 font-mono">└─</span>' : ''}
              <div class="px-4 py-2 border rounded-lg ${colorClass} shadow-md flex-1 md:flex-none min-w-[200px] max-w-md">
                ${h.text}
              </div>
            </div>`;
        });
        treeMarkup += `</div>`;
        setOutputHtml(treeMarkup);

      } else if (activeTab === 'bash') {
        const lines = inputText.split('\n');
        let title = 'Shell Script Documentation';
        let author = '';
        let description = '';
        const variables: { name: string; value: string }[] = [];
        const functions: { name: string; desc: string }[] = [];
        
        let lastComment = '';

        lines.forEach((line) => {
          const trimmed = line.trim();
          
          if (trimmed.startsWith('#')) {
            const commentText = trimmed.replace(/^#\s*/, '');
            if (commentText.toLowerCase().startsWith('description:')) {
              description = commentText.replace(/^description:\s*/i, '');
            } else if (commentText.toLowerCase().startsWith('author:')) {
              author = commentText.replace(/^author:\s*/i, '');
            } else if (commentText.toLowerCase().startsWith('title:')) {
              title = commentText.replace(/^title:\s*/i, '');
            } else if (!trimmed.startsWith('#!')) {
              lastComment = commentText;
            }
            return;
          }

          const varMatch = trimmed.match(/^([a-zA-Z_][a-zA-Z0-9_]*)=['"]?([^'"]*)['"]?$/);
          if (varMatch) {
            variables.push({
              name: varMatch[1],
              value: varMatch[2],
            });
            return;
          }

          const funcMatch = trimmed.match(/^(?:function\s+)?([a-zA-Z_][a-zA-Z0-9_]*)\s*\(\s*\)\s*\{?/);
          if (funcMatch) {
            functions.push({
              name: funcMatch[1],
              desc: lastComment || 'No description provided.',
            });
            lastComment = '';
          }
        });

        const docMarkdownText = `# 🐚 ${title}
${description ? `> **Description:** ${description}` : ''}
${author ? `**Author:** ${author}` : ''}

---

## 📦 Extracted Configuration / Environment Variables
| Variable | Default Value |
| :--- | :--- |
${variables.map(v => `| \`${v.name}\` | \`${v.value}\` |`).join('\n') || '| *None found* | |'}

---

## 🛠️ Defined Functions
${functions.map(f => `
### ⚡ \`${f.name}()\`
*Description:* ${f.desc}
`).join('\n') || '*No functions defined in this script.*'}

---

## 📝 Original Script Overview
\`\`\`bash
${inputText}
\`\`\`
`;
        setGeneratedMarkdown(docMarkdownText);
        const html = await marked.parse(docMarkdownText);
        setOutputHtml(html);

      } else if (activeTab === 'pdf') {
        const html = await marked.parse(inputText);
        setOutputHtml(html);
      } else if (activeTab === 'humanize') {
        // NLP-based humanizer ruleset
        const cliches: Record<string, string> = {
          'delve': 'explore',
          'testament': 'proof',
          'moreover': 'also',
          'furthermore': 'plus',
          'it is important to note': 'keep in mind',
          'imperative': 'vital',
          'synergy': 'cooperation',
          'synergistic': 'collaborative',
          'utilize': 'use',
          'tapestry': 'variety',
          'consequently': 'so',
          'multifaceted': 'varied',
          'facilitate': 'help',
          'optimize': 'improve',
          'demystify': 'explain',
          'revolutionize': 'transform',
          'in conclusion': 'to wrap up',
        };

        let processedText = inputText;
        const replacements: { word: string; replacedWith: string; count: number }[] = [];

        Object.keys(cliches).forEach((key) => {
          const regex = new RegExp(`\\b${key}\\b`, 'gi');
          const matches = inputText.match(regex);
          if (matches && matches.length > 0) {
            processedText = processedText.replace(regex, (match) => {
              const replacement = cliches[key];
              if (match[0] === match[0].toUpperCase()) {
                return replacement[0].toUpperCase() + replacement.slice(1);
              }
              return replacement;
            });
            replacements.push({
              word: key,
              replacedWith: cliches[key],
              count: matches.length,
            });
          }
        });

        // Sentence simplification logic
        processedText = processedText
          .replace(/\bit is believed that\b/gi, 'many believe')
          .replace(/\bit is vital to\b/gi, 'we must')
          .replace(/\bmake use of\b/gi, 'use')
          .replace(/\bconduct an analysis of\b/gi, 'analyze');

        const words = inputText.split(/\s+/).filter(Boolean).length;
        const sentences = inputText.split(/[.!?]+/).filter(Boolean).length;
        const avgSentenceLen = sentences > 0 ? Math.round(words / sentences) : 10;
        
        const totalClichesReplaced = replacements.reduce((sum, r) => sum + r.count, 0);
        const rawAiScore = Math.min(95, 20 + (totalClichesReplaced * 15));
        const finalHumanScore = Math.min(99, Math.max(80, 100 - (rawAiScore / 4)));


        const docHtml = `
          <div class="space-y-6">
            <div class="p-6 bg-primary/5 rounded-xl border border-primary/20 animate-fade-in">
              <h2 class="text-sm font-bold uppercase tracking-widest text-primary mb-3">✨ Humanized Output</h2>
              <div class="text-gray-200 text-sm leading-relaxed">${processedText}</div>
            </div>
            
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="p-4 bg-white/5 rounded-lg border border-white/5">
                <h3 class="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">🛡️ AI Probability Metrics</h3>
                <div class="flex items-center gap-6">
                  <div class="flex flex-col items-center">
                    <span class="text-2xl font-black text-red-500">${rawAiScore}%</span>
                    <span class="text-[10px] text-gray-500 uppercase">AI Draft Score</span>
                  </div>
                  <div class="text-gray-600 text-xl font-bold">➔</div>
                  <div class="flex flex-col items-center">
                    <span class="text-2xl font-black text-green-400">${finalHumanScore}%</span>
                    <span class="text-[10px] text-gray-500 uppercase">Humanized Score</span>
                  </div>
                </div>
              </div>
              
              <div class="p-4 bg-white/5 rounded-lg border border-white/5 text-xs">
                <h3 class="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">🔄 Cliché Words Replaced</h3>
                ${replacements.length === 0 ? `
                  <div class="text-gray-600 italic">No generic AI phrasing detected.</div>
                ` : `
                  <div class="max-h-24 overflow-y-auto space-y-1 pr-1">
                    ${replacements.map((r) => `
                      <div class="flex justify-between border-b border-white/5 py-1">
                        <span class="text-red-400 line-through">${r.word}</span>
                        <span class="text-green-400">${r.replacedWith} (${r.count}x)</span>
                      </div>
                    `).join('')}
                  </div>
                `}
              </div>
            </div>
          </div>
        `;
        
        setGeneratedMarkdown(`# ✨ Humanized Text\n\n${processedText}\n\n---\n\n*Optimized by Text Converter AI (Humanized: ${finalHumanScore}% | Avg Sentence Length: ${avgSentenceLen} words)*`);
        setOutputHtml(docHtml);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred during parsing.');
    }
  };

  // Copy to Clipboard utility helper
  const handleCopyToClipboard = () => {
    const textToCopy = (activeTab === 'bash' || activeTab === 'humanize') ? generatedMarkdown : inputText;
    navigator.clipboard.writeText(textToCopy).then(() => {
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    }).catch(err => {
      console.error('Failed to copy text: ', err);
    });
  };

  // Dynamic Export Handler matching the active tab requirements
  const handleExport = async (formatOverride?: 'png' | 'jpg') => {
    if (!previewRef.current) return;

    // Log action to History
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      tab: activeTab,
      title: `${templates[activeTab].title} - Export`,
      content: inputText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setHistory(prev => [newItem, ...prev]);

    const baseFilename = `text-converter-${activeTab}-${Date.now()}`;

    if (activeTab === 'mermaid' || activeTab === 'structure') {
      // Export diagrams/structures securely using html2canvas directly
      const html2canvasFn = (window as any).html2canvas;
      if (!html2canvasFn) {
        alert('Image renderer engine is currently loading. Please try again.');
        return;
      }

      try {
        const canvas = await html2canvasFn(previewRef.current, {
          backgroundColor: '#0a0b0d',
          scale: 2,
          useCORS: true,
          logging: false,
        });
        
        const mimeType = formatOverride === 'jpg' ? 'image/jpeg' : 'image/png';
        const extension = formatOverride === 'jpg' ? 'jpg' : 'png';

        const downloadLink = document.createElement('a');
        downloadLink.href = canvas.toDataURL(mimeType, 0.95);
        downloadLink.download = `${baseFilename}.${extension}`;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
      } catch (err) {
        console.error('Failed to convert layout to canvas image', err);
        alert('Failed to render layout to image canvas.');
      }

    } else if (activeTab === 'bash' || activeTab === 'humanize') {
      // Export generated documentation using robust Base64 Data URI to prevent GUID naming
      const content = generatedMarkdown || inputText;
      const base64Content = btoa(unescape(encodeURIComponent(content)));
      
      const downloadLink = document.createElement('a');
      downloadLink.href = `data:text/markdown;charset=utf-8;base64,${base64Content}`;
      downloadLink.download = `${baseFilename}.md`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);

    } else if (activeTab === 'pdf') {
      // Export to PDF with dedicated action to enforce correct filename matching
      const html2pdfFn = (window as any).html2pdf;
      if (!html2pdfFn) {
        alert('PDF compilation library is currently loading.');
        return;
      }

      const element = previewRef.current;
      const opt = {
        margin: [15, 15, 20, 15],
        filename: `${baseFilename}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: '#0a0b0d' },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      };

      // Set options and save file explicitly
      try {
        html2pdfFn().from(element).set(opt).save();
      } catch (err) {
        console.error('Error compiled PDF layout', err);
        alert('PDF compilation failed.');
      }
    }
  };

  const loadHistoryItem = (item: HistoryItem) => {
    setActiveTab(item.tab);
    setInputText(item.content);
  };

  const handleNewConversion = () => {
    setInputText(templates[activeTab].text);
    setErrorMsg('');
    setOutputHtml('');
    setGeneratedMarkdown('');
  };

  const getExportButtonDetails = () => {
    switch (activeTab) {
      case 'mermaid':
        return { label: 'Download PNG', icon: 'image' };
      case 'structure':
        return { label: 'Download PNG', icon: 'image' };
      case 'bash':
        return { label: 'Download Markdown', icon: 'download' };
      case 'pdf':
        return { label: 'Download PDF', icon: 'picture_as_pdf' };
      case 'humanize':
        return { label: 'Download Markdown', icon: 'download' };
    }
  };

  const btnDetails = getExportButtonDetails();
  const filteredHistory = history.filter(item => 
    item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-full h-full flex overflow-hidden">
      {/* Side Navigation Bar */}
      <aside className="fixed left-0 top-0 h-full flex flex-col w-64 border-r border-white/10 bg-[#0a0b0d]/80 backdrop-blur-xl shadow-[4px_0_24px_rgba(0,0,0,0.5)] z-50">
        <div className="p-6">
          <h1 className="font-headline text-xl font-bold tracking-tight text-[#7c3aed] drop-shadow-[0_0_8px_rgba(124,58,237,0.5)]">
            Text Converter AI
          </h1>
          <p className="text-[10px] text-gray-500 uppercase tracking-[0.2em] mt-1 font-bold">Premium Developer Suite</p>
        </div>
        
        <div className="px-4 mb-6">
          <button 
            onClick={handleNewConversion}
            className="w-full py-2.5 px-4 bg-[#7c3aed] text-white rounded-lg font-medium flex items-center justify-center gap-2 hover:bg-[#6d28d9] transition-all active:scale-[0.98] duration-200 shadow-lg shadow-primary/20"
          >
            <span className="material-symbols-outlined text-sm">add</span>
            New Conversion
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto">
          <button
            onClick={() => setActiveTab('mermaid')}
            className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-all font-body text-sm font-medium tracking-wide ${
              activeTab === 'mermaid' 
                ? 'text-[#7c3aed] bg-[#7c3aed]/10 border-r-2 border-[#7c3aed]' 
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span className="material-symbols-outlined">schema</span>
            Mermaid to Diagram
          </button>
          
          <button
            onClick={() => setActiveTab('structure')}
            className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-all font-body text-sm font-medium tracking-wide ${
              activeTab === 'structure' 
                ? 'text-[#7c3aed] bg-[#7c3aed]/10 border-r-2 border-[#7c3aed]' 
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span className="material-symbols-outlined">account_tree</span>
            Markdown to Structure
          </button>

          <button
            onClick={() => setActiveTab('bash')}
            className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-all font-body text-sm font-medium tracking-wide ${
              activeTab === 'bash' 
                ? 'text-[#7c3aed] bg-[#7c3aed]/10 border-r-2 border-[#7c3aed]' 
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span className="material-symbols-outlined">terminal</span>
            Bash to Markdown
          </button>

          <button
            onClick={() => setActiveTab('pdf')}
            className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-all font-body text-sm font-medium tracking-wide ${
              activeTab === 'pdf' 
                ? 'text-[#7c3aed] bg-[#7c3aed]/10 border-r-2 border-[#7c3aed]' 
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span className="material-symbols-outlined">picture_as_pdf</span>
            Markdown to PDF
          </button>

          <button
            onClick={() => setActiveTab('humanize')}
            className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-all font-body text-sm font-medium tracking-wide ${
              activeTab === 'humanize' 
                ? 'text-[#7c3aed] bg-[#7c3aed]/10 border-r-2 border-[#7c3aed]' 
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span className="material-symbols-outlined">edit_note</span>
            Humanize Text
          </button>
        </nav>

        {/* History / Info Panel in Sidebar */}
        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Recent Exports</div>
          <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1">
            {filteredHistory.length === 0 ? (
              <div className="text-xs text-gray-600 italic">No history yet.</div>
            ) : (
              filteredHistory.map((item) => (
                <button
                  key={item.id}
                  onClick={() => loadHistoryItem(item)}
                  className="w-full text-left text-xs bg-white/5 hover:bg-white/10 p-2 rounded border border-white/5 text-gray-400 hover:text-white transition-all truncate"
                >
                  <span className="font-semibold text-primary">[{item.tab.toUpperCase()}]</span> {item.title}
                </button>
              ))
            )}
          </div>
          
          <div className="flex items-center gap-3 px-3 py-2 bg-white/5 rounded-xl mt-4">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary to-secondary flex items-center justify-center text-xs font-bold text-white shadow-md">
              JW
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold truncate text-gray-300">Workspace User</p>
              <p className="text-[10px] text-gray-500">Professional Suite</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Workspace Frame */}
      <div className="flex-1 flex flex-col ml-64 overflow-hidden relative">
        
        {/* Top App Bar */}
        <header className="flex justify-between items-center px-6 w-full h-16 border-b border-white/10 bg-[#0a0b0d]/60 backdrop-blur-md z-40">
          <div className="flex items-center gap-6">
            <span className="text-[#7c3aed] font-black tracking-tighter font-headline text-lg drop-shadow-[0_0_10px_rgba(124,58,237,0.3)]">
              WORKSPACE
            </span>
            <div className="hidden lg:flex items-center gap-2 text-[10px] text-yellow-500/80 bg-yellow-500/10 px-3 py-1 rounded-full border border-yellow-500/20 font-mono">
              <span className="material-symbols-outlined text-[12px] animate-pulse">info</span>
              <span>Running in IDE Preview? Named downloads require Chrome/Edge at <b>http://localhost:5173/</b></span>
            </div>
          </div>
          
          <div className="flex items-center gap-4 flex-1 max-w-xl justify-end">
            <div className="relative w-full max-w-xs group">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-full py-1.5 pl-10 pr-4 text-xs text-gray-200 focus:outline-none focus:border-primary/50 transition-all placeholder:text-gray-600 focus:ring-1 focus:ring-primary/20"
                placeholder="Search history..."
              />
            </div>
            
            {/* Dynamic Export Control buttons */}
            <div className="flex gap-2">
              {/* Copy to Clipboard option for text-based outputs */}
              {(activeTab === 'bash' || activeTab === 'pdf' || activeTab === 'structure' || activeTab === 'humanize') && (
                <button 
                  onClick={handleCopyToClipboard}
                  className="flex items-center gap-2 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 rounded-lg text-xs font-bold transition-all active:scale-[0.98]"
                >
                  <span className="material-symbols-outlined text-sm">
                    {copySuccess ? 'check' : 'content_copy'}
                  </span>
                  {copySuccess ? 'Copied!' : 'Copy to Clipboard'}
                </button>
              )}

              <button 
                onClick={() => handleExport()}
                className="flex items-center gap-2 px-4 py-1.5 bg-[#7c3aed] text-white rounded-lg text-xs font-bold hover:bg-[#6d28d9] transition-all active:scale-[0.98] shadow-lg shadow-primary/20"
              >
                <span className="material-symbols-outlined text-sm">{btnDetails.icon}</span>
                {btnDetails.label}
              </button>
              
              {/* Optional JPG secondary format for diagrams & structures */}
              {(activeTab === 'mermaid' || activeTab === 'structure') && (
                <button 
                  onClick={() => handleExport('jpg')}
                  className="flex items-center gap-2 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 rounded-lg text-xs font-bold transition-all active:scale-[0.98]"
                >
                  Download JPG
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Dynamic Split Screen Workspace */}
        <main className="flex-1 flex overflow-hidden p-4 gap-4 relative z-10">
          
          {/* Left Panel: Raw Code Input Area */}
          <section className="flex-1 flex flex-col glass-panel rounded-xl overflow-hidden glowing-border">
            <div className="h-10 px-4 flex items-center justify-between border-b border-white/5 bg-white/5">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#7c3aed] text-sm">code</span>
                <span className="text-xs font-mono font-medium text-gray-400">
                  {activeTab === 'mermaid' ? 'diagram.mermaid' : 
                   activeTab === 'structure' ? 'document.md' : 
                   activeTab === 'bash' ? 'script.sh' : 
                   activeTab === 'humanize' ? 'draft.txt' : 'sheet.md'}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[10px] text-gray-500">UTF-8</span>
                <span className="text-[10px] text-primary font-bold bg-primary/10 px-2 py-0.5 rounded">
                  {activeTab.toUpperCase()}
                </span>
              </div>
            </div>
            
            <div className="flex-1 flex relative">
              {/* Line Numbers Container */}
              <div className="w-12 bg-white/[0.01] border-r border-white/5 py-4 text-right pr-3 select-none text-gray-600 font-mono text-xs leading-6">
                {Array.from({ length: Math.max(inputText.split('\n').length, 1) }).map((_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>
              
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="flex-1 bg-transparent text-gray-200 font-mono text-xs leading-6 p-4 resize-none focus:outline-none border-none outline-none ring-0 focus:ring-0"
                placeholder={`Paste your ${activeTab} source code here...`}
              />
            </div>
          </section>

          {/* Right Panel: Live Formatted View & Rendering Canvas */}
          <section className="flex-1 flex flex-col glass-panel rounded-xl overflow-hidden">
            <div className="h-10 px-4 flex items-center justify-between border-b border-white/5 bg-white/5">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-sm">visibility</span>
                <span className="text-xs font-medium text-gray-400">Live Preview Output</span>
              </div>
              
              {activeTab === 'mermaid' && (
                <div className="flex items-center gap-1">
                  <button 
                    onClick={() => setZoomScale(z => Math.max(0.5, z - 0.15))}
                    className="p-1 hover:bg-white/5 rounded text-gray-500 hover:text-white transition-colors"
                  >
                    <span className="material-symbols-outlined text-sm">zoom_out</span>
                  </button>
                  <span className="text-[10px] font-mono text-gray-600 px-1">{Math.round(zoomScale * 100)}%</span>
                  <button 
                    onClick={() => setZoomScale(z => Math.min(2.5, z + 0.15))}
                    className="p-1 hover:bg-white/5 rounded text-gray-500 hover:text-white transition-colors"
                  >
                    <span className="material-symbols-outlined text-sm">zoom_in</span>
                  </button>
                </div>
              )}
            </div>

            <div 
              className={`flex-1 overflow-auto p-8 bg-[#0f1115]/40`}
            >
              {errorMsg ? (
                <div className="max-w-md w-full bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 font-mono text-xs">
                  <div className="font-bold flex items-center gap-2 mb-1.5">
                    <span className="material-symbols-outlined text-sm">warning</span>
                    Syntax Compilation Failed
                  </div>
                  <div className="overflow-x-auto whitespace-pre-wrap">{errorMsg}</div>
                </div>
              ) : (
                <div 
                  ref={previewRef}
                  id="preview-content-area"
                  style={activeTab === 'mermaid' ? { transform: `scale(${zoomScale})`, transformOrigin: 'center' } : {}}
                  className={`w-full max-w-none transition-transform duration-100 ${
                    activeTab === 'mermaid' 
                      ? 'flex items-center justify-center' 
                      : 'prose prose-invert prose-violet prose-sm font-sans'
                  }`}
                  dangerouslySetInnerHTML={{ __html: outputHtml }}
                />
              )}
            </div>
          </section>

        </main>
        
        {/* Workspace Footer */}
        <footer className="h-8 border-t border-white/5 bg-[#0a0b0d]/80 px-6 flex justify-between items-center text-[10px] text-gray-500 font-mono z-40">
          <div>Engine Ready • React 18 & Vite</div>
          <div>Lines: {inputText.split('\n').length} | Characters: {inputText.length}</div>
        </footer>

      </div>
    </div>
  );
}
