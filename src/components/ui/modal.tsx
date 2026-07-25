import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useCallback,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/* ------------------------------------------------------------------ */
/*  Utility: ترکیب امن کلاس‌های Tailwind                                */
/* ------------------------------------------------------------------ */
//
// clsx: کلاس‌های شرطی/آرایه‌ای رو به یه رشته تبدیل می‌کنه
// twMerge: کلاس‌های Tailwind متضاد رو resolve می‌کنه (آخری برنده‌ست)
//
// بدون این تابع، اگه دیفالت "rounded-xl" داشته باشیم و کاربر
// "rounded-none" بده، هر دو کلاس تو DOM می‌مونن و نتیجه غیرقابل پیش‌بینیه.
// با twMerge، همیشه کلاس آخر (یعنی prop کاربر) برنده می‌شه.
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/* ------------------------------------------------------------------ */
/*  Types                                                             */
/* ------------------------------------------------------------------ */

interface ModalContextValue {
  onClose: () => void;
}

const ModalContext = createContext<ModalContextValue | null>(null);

function useModalContext() {
  const ctx = useContext(ModalContext);
  if (!ctx) {
    throw new Error("Modal.* components must be used inside <Modal>");
  }
  return ctx;
}

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  /** اندازه مودال */
  size?: "sm" | "md" | "lg";
  /** اگه false باشه، کلیک روی overlay مودال رو نمی‌بنده */
  closeOnOverlayClick?: boolean;
  className?: string;
}

/* ------------------------------------------------------------------ */
/*  Root Component                                                    */
/* ------------------------------------------------------------------ */

const sizeMap = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-2xl",
};

export function Modal({
  isOpen,
  onClose,
  children,
  size = "md",
  closeOnOverlayClick = true,
  className = "",
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerElementRef = useRef<Element | null>(null);

  // بستن با کلید Escape
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose]
  );

  useEffect(() => {
    if (!isOpen) return;

    // ذخیره المنتی که فوکوس روش بوده تا بعد از بسته شدن برگردونیم
    triggerElementRef.current = document.activeElement;

    // قفل کردن اسکرول پشت مودال
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // فوکوس روی خود دیالوگ
    dialogRef.current?.focus();

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      // برگردوندن فوکوس به جایی که قبلاً بوده
      if (triggerElementRef.current instanceof HTMLElement) {
        triggerElementRef.current.focus();
      }
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      aria-hidden={!isOpen}
    >
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/50 transition-opacity duration-200"
        onClick={closeOnOverlayClick ? onClose : undefined}
      />

      {/* Dialog */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        className={cn(
          // --- استایل پیش‌فرض؛ اگه کاربر چیزی برای این ویژگی نده همین می‌مونه ---
          "relative w-full rounded-xl border border-gray-200 bg-white shadow-xl",
          "transition-all duration-200 ease-out",
          "animate-in fade-in zoom-in-95",
          "focus:outline-none",
          sizeMap[size],
          // --- اگه کاربر className بده و همپوشانی داشته باشه، این برنده می‌شه ---
          className
        )}
      >
        <ModalContext.Provider value={{ onClose }}>
          {children}
        </ModalContext.Provider>
      </div>
    </div>,
    document.body
  );
}

/* ------------------------------------------------------------------ */
/*  Compound Components                                                */
/* ------------------------------------------------------------------ */

function Header({ children }: { children: ReactNode }) {
  const { onClose } = useModalContext();
  return (
    <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
      <h2 className="text-lg font-semibold text-gray-900">{children}</h2>
      <button
        onClick={onClose}
        aria-label="بستن"
        className="rounded-md p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
    </div>
  );
}

function Body({ children }: { children: ReactNode }) {
  return <div className="px-6 py-4 text-sm text-gray-600">{children}</div>;
}

function Footer({ children }: { children: ReactNode }) {
  return (
    <div className="flex justify-end gap-2 border-t border-gray-100 px-6 py-4">
      {children}
    </div>
  );
}

Modal.Header = Header;
Modal.Body = Body;
Modal.Footer = Footer;

/* ------------------------------------------------------------------ */
/*  Example Usage                                                      */
/* ------------------------------------------------------------------ */
//
// function Example() {
//   const [isOpen, setIsOpen] = useState(false);
//
//   return (
//     <>
//       <button onClick={() => setIsOpen(true)}>باز کردن مودال</button>
//
//       <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} size="md">
//         <Modal.Header>تایید حذف</Modal.Header>
//         <Modal.Body>
//           آیا مطمئنی می‌خوای این آیتم رو حذف کنی؟ این عملیات قابل بازگشت نیست.
//         </Modal.Body>
//         <Modal.Footer>
//           <button onClick={() => setIsOpen(false)}>انصراف</button>
//           <button onClick={() => setIsOpen(false)}>حذف</button>
//         </Modal.Footer>
//       </Modal>
//     </>
//   );
// }