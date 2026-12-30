import { Phone, MessageCircle } from "lucide-react";

export function CallBar({ phone, whatsapp }) {
    const phoneHref = phone
        ? `tel:${phone.replace(/\s+/g, "")}`
        : undefined;

    let whatsappNumber = whatsapp?.replace(/\D/g, "");

    if (whatsappNumber?.startsWith("0")) {
        whatsappNumber = `94${whatsappNumber.slice(1)}`;
    }

    const whatsappHref = whatsappNumber
        ? `https://wa.me/${whatsappNumber}`
        : undefined;

    return (
        <div className="fixed inset-x-0 bottom-0 z-40 bg-accent text-ink shadow-lg">
            <div className="mx-auto flex min-h-16 max-w-[1180px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6">

                {/* Call Button */}
                <a
                    href={phoneHref}
                    aria-disabled={!phoneHref}
                    className={`flex min-w-0 items-center gap-2.5 font-bold ${
                        !phoneHref
                            ? "cursor-not-allowed opacity-70"
                            : "hover:opacity-80"
                    }`}
                >
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/50">
                        <Phone size={18} />
                    </span>

                    <span className="flex min-w-0 flex-col leading-tight sm:flex-row sm:items-baseline sm:gap-1.5">
                        <span className="text-sm sm:text-base">
                            {phone ? "Call to book:" : "Call to book"}
                        </span>
                        {phone && (
                            <span className="truncate text-xs font-semibold sm:text-base sm:font-bold">
                                {phone}
                            </span>
                        )}
                    </span>
                </a>

                {/* WhatsApp Button */}
                <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-disabled={!whatsappHref}
                    className={`flex shrink-0 items-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white transition ${
                        !whatsappHref
                            ? "cursor-not-allowed opacity-70"
                            : "hover:bg-green-800"
                    }`}
                >
                    <MessageCircle size={18} />
                    <span>WhatsApp</span>
                </a>

            </div>
        </div>
    );
}