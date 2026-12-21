import { Users, Check } from "lucide-react";

export function PackageCard({ pkg }) {
    return (
        <article className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:shadow-lg">
            <div className="bg-brand p-5 text-white">
                <h3 className="text-2xl font-bold">
                    {pkg.name}
                </h3>

                <p className="mt-2 text-3xl font-bold">
                    LKR {Number(pkg.pricePerNight).toLocaleString()}
                </p>

                <p className="text-sm text-white/80">
                    per night
                </p>
            </div>

            <div className="space-y-4 p-6">
                <p className="text-gray-600">
                    {pkg.description}
                </p>

                <div className="flex items-center gap-2 text-gray-700">
                    <Users size={18} />
                    <span>
                        {pkg.maxAdults} Adults, {pkg.maxChildren} Children
                    </span>
                </div>

                <div className="border-t pt-4">
                    <h4 className="mb-3 font-semibold">
                        Package Inclusions
                    </h4>

                    <ul className="space-y-2">
                        {pkg.inclusions?.map((item, index) => (
                            <li
                                key={index}
                                className="flex items-center gap-2 text-gray-600"
                            >
                                <Check
                                    size={17}
                                    className="text-green-600"
                                />
                                {item}
                            </li>
                        ))}
                    </ul>
                </div>

                <a
                    href="#availability"
                    className="block rounded-xl bg-brand px-4 py-3 text-center font-semibold text-white hover:opacity-90"
                >
                    Check Availability
                </a>
            </div>
        </article>
    );
}