import Link from "next/link";
import { Waves } from "lucide-react";

export function PublicFooter({ phone }) {
    return (
        <footer className="bg-brand-dark text-white">
            <div className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-12 sm:flex-row sm:justify-between">
                <div className="max-w-md">
                    <div className="flex items-center gap-3">
                        <span className="grid size-10 place-items-center rounded-full border border-white/70">
                            <Waves size={20} />
                        </span>
                        <span className="text-lg font-bold">River Front Heaven</span>
                    </div>
                    <p className="mt-4 text-white/80">
                        A private riverside cabana and safari retreat in Sri Lanka, made for slow mornings and close-to-nature stays.
                    </p>
                </div>

                <div className="flex gap-16 text-sm">
                    <div>
                        <div className="mb-3 font-semibold">Explore</div>
                        <ul className="space-y-2 text-white/80">
                            <li><Link href="/" className="hover:text-white">The River Cabana</Link></li>
                            <li><Link href="/activities" className="hover:text-white">Safaris &amp; activities</Link></li>
                        </ul>
                    </div>
                    <div>
                        <div className="mb-3 font-semibold">Contact</div>
                        <ul className="space-y-2 text-white/80">
                            <li>{phone ?? "--"}</li>
                            <li>Sri Lanka</li>
                        </ul>
                    </div>
                </div>
            </div>
        </footer>
    );
}