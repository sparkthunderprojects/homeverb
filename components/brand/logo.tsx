export function HomeverbLogo({ className }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className || ''}`}>
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M3 12L12 4L21 12V20C21 20.5523 20.5523 21 20 21H15V14H9V21H4C3.44772 21 3 20.5523 3 20V12Z"
            fill="white"
          />
        </svg>
      </div>
      <span className="text-xl font-bold tracking-tight text-slate-900">
        Homeverb
      </span>
    </div>
  );
}
