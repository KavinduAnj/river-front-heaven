
import Link from "next/link";
import {
    Globe,
    ExternalLink,
    Eye,
    Info,
} from "lucide-react";

export function PublicPreview() {
    return (
        <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                <div className="flex items-start gap-4">

                    <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-surface text-brand">
                        <Globe size={25} />
                    </div>

                    <div>
                        <h2 className="text-lg font-bold text-ink">
                            Public Website Preview
                        </h2>

                        <p className="mt-1 text-sm text-muted">
                            View your cabana details, photos and
                            stay packages as guests see them.
                        </p>
                    </div>

                </div>

                <Link
                    href="/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
                >
                    <Eye size={17} />

                    View Public Website

                    <ExternalLink size={15} />
                </Link>

            </div>

            <div className="mt-4 flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-sm text-blue-800">

                <Info
                    size={17}
                    className="mt-0.5 shrink-0"
                />

                <p>
                    Save your changes before opening the public
                    website. Only successfully saved information
                    will be visible to guests.
                </p>

            </div>
        </section>
    );
}
