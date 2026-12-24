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
        <div className="fixed inset-x-0 bottom-0 z-40 bg-accent text-ink">
            <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">

                {/* Call Button */}
                <a
                    href={phoneHref}
                    aria-disabled={!phoneHref}
                    className={`flex items-center gap-2 font-bold ${
                        !phoneHref
                            ? "cursor-not-allowed opacity-70"
                            : "hover:opacity-80"
                    }`}
                >
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/50">
                        <Phone size={18} />
                    </span>

                    <span>Call to book</span>
                </a>

                {/* WhatsApp Button */}
                <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-disabled={!whatsappHref}
                    className={`flex items-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 font-semibold text-white ${
                        !whatsappHref
                            ? "cursor-not-allowed opacity-70"
                            : "hover:bg-green-800"
                    }`}
                >
                    <MessageCircle size={20} />
                    WhatsApp
                </a>

            </div>
        </div>
    );
}