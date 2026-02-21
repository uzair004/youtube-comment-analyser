'use client';

import { useState, FormEvent } from 'react';

interface EmailCaptureProps {
  variant?: 'default' | 'gradient';
}

export default function EmailCapture({ variant = 'default' }: EmailCaptureProps) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!email) {
      setStatus('error');
      setMessage('Please enter your email address.');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setStatus('error');
      setMessage('Please enter a valid email address.');
      return;
    }

    setStatus('loading');

    try {
      // Placeholder for actual API call
      console.log('Subscribing email:', email);

      // Simulate API delay
      await new Promise((resolve) => setTimeout(resolve, 1000));

      setStatus('success');
      setMessage('Thanks for subscribing! Check your inbox for confirmation.');
      setEmail('');
    } catch {
      setStatus('error');
      setMessage('Something went wrong. Please try again.');
    }
  };

  const isGradient = variant === 'gradient';

  return (
    <section
      className={`py-16 px-4 overflow-hidden ${
        isGradient
          ? 'bg-gradient-to-r from-purple-600 via-purple-700 to-indigo-800'
          : 'bg-muted'
      }`}
    >
      <div className="mx-auto max-w-2xl text-center">
        <h2
          className={`text-3xl font-bold mb-4 ${
            isGradient ? 'text-white' : 'text-foreground'
          }`}
        >
          Get the Weekly Drama Report
        </h2>
        <p
          className={`text-lg mb-8 ${
            isGradient ? 'text-purple-100' : 'text-muted-foreground'
          }`}
        >
          Every week, we analyze the most controversial videos and deliver insights
          straight to your inbox. Discover trending topics, sentiment shifts, and
          what audiences really think.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 justify-center">
          <div className="flex-1 max-w-md">
            <label htmlFor="email-subscribe" className="sr-only">
              Email address
            </label>
            <input
              id="email-subscribe"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              aria-describedby={status !== 'idle' && status !== 'loading' ? 'email-status' : undefined}
              className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 ${
                isGradient
                  ? 'bg-white/10 border-white/20 text-white placeholder-white/60 focus:ring-offset-purple-700'
                  : 'bg-card border-border text-foreground placeholder-muted-foreground focus:ring-offset-background'
              }`}
              disabled={status === 'loading'}
            />
          </div>
          <button
            type="submit"
            disabled={status === 'loading'}
            className={`px-6 py-3 rounded-lg font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 ${
              isGradient
                ? 'bg-white text-purple-700 hover:bg-purple-50 focus:ring-offset-purple-700'
                : 'bg-purple-600 text-white hover:bg-purple-700 focus:ring-offset-background'
            }`}
          >
            {status === 'loading' ? (
              <span className="flex items-center justify-center gap-2">
                <svg
                  className="animate-spin h-5 w-5"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                Subscribing...
              </span>
            ) : (
              'Subscribe'
            )}
          </button>
        </form>

        {/* Status Message - aria-live for screen readers */}
        <div
          id="email-status"
          role="status"
          aria-live="polite"
          className="min-h-[1.5rem] mt-4"
        >
          {status !== 'idle' && status !== 'loading' && (
            <p
              className={`text-sm ${
                status === 'success'
                  ? isGradient
                    ? 'text-green-300'
                    : 'text-green-400'
                  : isGradient
                  ? 'text-red-300'
                  : 'text-red-400'
              }`}
            >
              {message}
            </p>
          )}
        </div>

        <p
          className={`mt-4 text-xs ${
            isGradient ? 'text-purple-200' : 'text-muted-foreground'
          }`}
        >
          No spam, unsubscribe anytime. We respect your privacy.
        </p>
      </div>
    </section>
  );
}
