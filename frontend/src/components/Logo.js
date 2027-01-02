export function Logo({ className = "size-10 rounded-full border border-white/70" }) {
    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src="/logo.jpeg"
            alt="River Front Heaven logo"
            className={`shrink-0 bg-white object-cover ${className}`}
        />
    );
}

