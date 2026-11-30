import { Phone, ArrowUpRight } from "lucide-react";

// The amber bar fixed to the bottom of every public page. On a phone, tapping it starts the call.
export function CallBar({ phone }) {
    const href = phone ? `tel:${phone.replace(/\s+/g, "")}` : undefined;
    return (
        <div className="fixed inset-x-0 bottom-0 z-40 bg-accent text-ink">
            <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
                <a href={href} className="flex items-center gap-3 font-bold">
                    <span className="grid size-10 place-items-center rounded-full bg-white/50">
                        <Phone size={18} />
                    </span>
                    Call to book{phone ? `: ${phone}` : ""}
                </a>
                <a href={href} className="hidden items-center gap-2 text-sm font-bold sm:flex">
                    Speak with the hotel <ArrowUpRight size={18} />
                </a>
            </div>
        </div>
    );
}