import { useState, useEffect } from 'react';
import { Copy, Check, Download, FileCode2 } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import type { FlaskFileEntry } from '../../shared/types.ts';

export function FlaskCodeView() {
  const [files, setFiles] = useState<FlaskFileEntry[]>([]);
  const [selectedPath, setSelectedPath] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ files: FlaskFileEntry[] }>('/api/flask-files')
      .then((res) => {
        setFiles(res.files);
        if (res.files.length > 0) {
          setSelectedPath(res.files[0].path);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load Flask files.'));
  }, []);

  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.path.split('/').pop() || 'file.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <p className="text-xs font-medium text-[#4F46E5] mb-2">
          Companion Python Stack · MacBook &amp; Google Colab Ready
        </p>
        <h1 className="text-3xl font-bold text-[#0F1F4B] tracking-tight mb-2">
          Python Flask + Bootstrap 5 + Scikit-learn Codebase
        </h1>
        <p className="text-sm text-slate-600 max-w-[72ch] leading-relaxed">
          This interactive web portal now runs on <strong>Next.js (App Router)</strong> with a mathematically matching TF-IDF &amp; Cosine Similarity backend. Below is your exact, modular <strong>Python + Flask + Aiven PostgreSQL + Scikit-learn</strong> project saved under <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">career_guidance_portal/</span> — ready to run locally with zero hardcoded credentials.
        </p>
      </div>

      {/* Honest Stage & Architecture Summary */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-[#0F1F4B]">
            Implementation Distinction: Live Preview vs. Flask Starter Files
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#F6F8FC] border-b border-slate-200 text-slate-600">
                <th className="px-6 py-3 font-semibold">Layer</th>
                <th className="px-6 py-3 font-semibold">Interactive Preview Here</th>
                <th className="px-6 py-3 font-semibold">Your MacBook Flask Project</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              <tr>
                <td className="px-6 py-3 font-medium text-[#0F1F4B]">ML Recommender</td>
                <td className="px-6 py-3">Live server-side TF-IDF + Cosine Similarity (exact smooth IDF formula)</td>
                <td className="px-6 py-3">Scikit-learn <span className="font-mono">TfidfVectorizer</span> + <span className="font-mono">cosine_similarity</span> in <span className="font-mono">ml/recommendation.py</span></td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-medium text-[#0F1F4B]">Database</td>
                <td className="px-6 py-3">Reads your Aiven PostgreSQL when <span className="font-mono">DATABASE_URL</span> is set in Secrets; otherwise labeled sample data</td>
                <td className="px-6 py-3">Parameterized <span className="font-mono">psycopg2</span> helper (<span className="font-mono">db.py</span>) preserving your existing 9 tables</td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-medium text-[#0F1F4B]">Auth &amp; Security</td>
                <td className="px-6 py-3">scrypt password hashing, in-memory Bearer sessions, role-protected Admin console</td>
                <td className="px-6 py-3">Werkzeug hashing, HttpOnly Flask sessions, <span className="font-mono">.env</span> secret loading</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {error && (
        <div className="p-4 text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl">
          {error}
        </div>
      )}

      {/* Code Browser */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 min-w-0 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 text-xs font-semibold text-[#0F1F4B]">
            Project Files ({files.length})
          </div>
          <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
            {files.map((file) => {
              const active = activeFile?.path === file.path;
              const shortName = file.path.replace('career_guidance_portal/', '');
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => {
                    setSelectedPath(file.path);
                    setCopied(false);
                  }}
                  className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                    active ? 'bg-[#F6F8FC] text-[#4F46E5]' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-75" />
                    <span className="font-mono text-xs font-medium truncate">{shortName}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 pl-5">{file.stage}</p>
                </button>
              );
            })}
          </div>
        </aside>

        <div className="lg:col-span-8 min-w-0 bg-[#091330] text-slate-100 rounded-xl overflow-hidden border border-[#172B66]">
          {activeFile ? (
            <>
              <div className="px-4 py-3 bg-[#0F1F4B] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-white truncate">
                    {activeFile.path}
                  </p>
                  <p className="text-[11px] text-indigo-200 mt-0.5">{activeFile.summary}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-white/10 hover:bg-white/20 rounded-md cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F1F4B] bg-white hover:bg-indigo-50 rounded-md cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </button>
                </div>
              </div>
              <pre className="p-5 overflow-x-auto max-h-[520px] overflow-y-auto font-mono text-xs leading-relaxed text-slate-200">
                <code>{activeFile.content}</code>
              </pre>
            </>
          ) : (
            <div className="p-8 text-sm text-slate-300">Loading companion Flask project files...</div>
          )}
        </div>
      </div>
    </div>
  );
}
