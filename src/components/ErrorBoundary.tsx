import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let message = 'একটি অপ্রত্যাশিত সমস্যা হয়েছে। অনুগ্রহ করে পাতাটি পুনরায় লোড করুন।';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error?.toLowerCase().includes('quota')) {
        message = 'আজকের ডেটাবেস কোটা পূর্ণ হয়েছে। আগামীকাল পুনরায় চেষ্টা করুন।';
      } else if (parsed?.error?.toLowerCase().includes('permission')) {
        message = 'এই কাজটি করার অনুমতি নেই। অনুগ্রহ করে সঠিক অ্যাকাউন্টে লগইন করুন।';
      }
    } catch {
      // Keep default Bengali error copy
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] text-[var(--ink)] px-6">
          <div className="max-w-md w-full bg-[var(--surface)] border border-[var(--line)] border-t-4 border-t-[var(--gold)] p-8 text-center">
            <h1 className="font-display text-2xl mb-3">বর্ণবীজ প্রকাশনী</h1>
            <p className="text-[var(--muted)] mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] transition-colors cursor-pointer"
            >
              পুনরায় লোড করুন
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
