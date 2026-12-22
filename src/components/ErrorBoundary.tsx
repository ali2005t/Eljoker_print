import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'حدث خطأ غير متوقع أثناء عرض الصفحة.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('App ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#0B0B0D] text-white flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full rounded-2xl bg-[#141417] border border-white/10 p-6 sm:p-8 text-center">
            <h2 className="text-2xl font-extrabold text-[#FF6A13]">
              حدث خطأ في التحميل
            </h2>
            <p className="mt-3 text-sm text-white/75 leading-relaxed">
              يرجى إعادة تحميل الصفحة أو التواصل معنا إذا استمرت المشكلة.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 min-h-[44px] px-6 py-2.5 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white font-bold text-sm transition-colors"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
